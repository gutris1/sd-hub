from fastapi import FastAPI, responses, Request, WebSocket
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timedelta
from urllib.parse import quote, unquote
from send2trash import send2trash
from pathlib import Path
from io import BytesIO
from PIL import Image
import gradio as gr
import mimetypes
import threading
import tempfile
import asyncio
import zipfile
import json
import sys
import re
import os

try:
    import piexif
    import piexif.helper
except Exception:
    piexif = None

from modules.ui_components import FormRow, FormColumn
from modules import infotext_utils as tempe
from modules.cache import cache as Cache
from modules.shared import opts

from sdhub.config import config, LoadConfig, GalleryDefault
from sdhub.imgChest import imgChest

imgChestColumn, imgChestApp, imgChestUpl = imgChest()

BASE = '/sdhub-gallery'
imgEXT = ['.png', '.jpg', '.jpeg', '.webp', '.avif']

fav = Cache('sd-hub')
fap = '__sdhub-gallery__'

ws = set()
imgList = []
imgList_List = threading.Event()
Thumbnails = {}
ThumbMtimes = {}
PromptCache = {}
PromptCacheLock = threading.Lock()
RefreshLock = threading.Lock()
_initial_served = False

def _rawpath(path):
    return path.absolute().as_posix() if sys.platform == 'win32' else str(path.absolute())

def _path(path):
    return quote(_rawpath(path))

def _thumb_key(path: Path) -> str:
    return f"{_path(path)}.jpeg"

def _outpath():
    dates = re.compile(r'\d{2}-\d{2}-\d{4}')

    sample = [opts.outdir_txt2img_samples, opts.outdir_img2img_samples, opts.outdir_extras_samples]
    grid = [opts.outdir_txt2img_grids, opts.outdir_img2img_grids]
    etc = [opts.outdir_save, opts.outdir_init_images]

    outdir_samples = ([p for p in Path(opts.outdir_samples).iterdir() if dates.fullmatch(p.name)] if opts.outdir_samples else [])
    outdir_grids = ([p for p in Path(opts.outdir_grids).iterdir() if dates.fullmatch(p.name)] if opts.outdir_grids else [])
    outdir_extras = [Path(opts.outdir_samples)] if opts.outdir_samples else []

    outpath = (outdir_samples + outdir_grids + outdir_extras + [Path(d) for d in sample + grid + etc if d])

    return outdir_samples, outdir_grids, outdir_extras, outpath

def _scan_images():
    with RefreshLock:
        _, _, outdir_extras, outpath = _outpath()
        dirs = [d for d in outpath if d.exists() and d.is_dir()]
        seen = set()
        f = []

        for d in dirs:
            it = d.glob('*') if d in outdir_extras else d.rglob('*')
            for p in it:
                if p.suffix.lower() not in imgEXT:
                    continue
                rp = _rawpath(p)
                if rp not in seen and p.is_file():
                    seen.add(rp)
                    f.append(p)

        def _safe_mtime(p):
            try:
                return p.stat().st_mtime_ns
            except OSError:
                return 0

        f.sort(key=_safe_mtime)
        _thumb(f)

        valid_thumbs = {_thumb_key(p) for p in f}
        for k in list(Thumbnails.keys()):
            if k not in valid_thumbs:
                Thumbnails.pop(k, None)
                ThumbMtimes.pop(k, None)

        with PromptCacheLock:
            for k in list(PromptCache.keys()):
                if k not in seen:
                    PromptCache.pop(k, None)

        r = []
        for fp in f:
            if not fp.is_file():
                continue
            src = str(fp.parent)
            if src == opts.outdir_save: query = '?save'
            elif src == opts.outdir_init_images: query = '?init'
            elif fp.parent in outdir_extras: query = '?extras'
            else: query = ''

            if fav.get(_rawpath(fp)): query += '&favorite' if query else '?favorite'

            r.append(_entry(fp, query))

        global imgList
        imgList_List.clear()
        imgList.clear()
        imgList.extend(r)
        imgList_List.set()
        return len(r)

def _img():
    threading.Thread(target=_scan_images, daemon=True).start()

def _thumb(fp, size=512):
    def resize(path):
        try:
            if not path.exists(): return None

            k = _thumb_key(path)
            st = path.stat()
            sig = (st.st_mtime_ns, st.st_size)
            if k in Thumbnails and ThumbMtimes.get(k) == sig:
                return Thumbnails[k]

            with Image.open(path) as src:
                if src.format == 'JPEG': src.draft('RGB', (size, size))
                img = src.convert('RGB') if src.mode != 'RGB' else src

                img.thumbnail((size, size), Image.BILINEAR)
                out = BytesIO()
                img.save(out, format='JPEG', quality=70)
                thumb = out.getvalue()
            Thumbnails[k] = thumb
            ThumbMtimes[k] = sig
            return thumb

        except Exception as e:
            print(f'Thumb Error {path}: {e}')
            return None

    if isinstance(fp, list):
        with ThreadPoolExecutor(max_workers=8) as exe: list(exe.map(resize, fp))
        return None
    else: return resize(fp)

def _entry(fp, query=''):
    try:
        st = fp.stat()
        ver = f'?v={st.st_mtime_ns}_{st.st_size}'
    except OSError:
        ver = ''
    return {
        'path': f'{BASE}-image={_path(fp)}{query}',
        'thumb': f'{BASE}-thumb={_thumb_key(fp)}{ver}',
        'name': fp.name,
    }

def _entry_rawpath(entry):
    return _rawpath(Path(unquote(entry['path'].split('-image=', 1)[-1].split('?')[0])))

def _decode_user_comment(data):
    if not data:
        return ''
    if isinstance(data, str):
        return data
    if isinstance(data, bytes):
        if piexif is not None:
            try:
                return piexif.helper.UserComment.load(data)
            except Exception:
                pass
        if data.startswith(b'UNICODE\x00'):
            body = data[8:]
            if len(body) >= 2 and body[0] == 0 and body[1] != 0:
                return body.decode('utf-16-be', errors='ignore').strip('\x00')
            if len(body) >= 2 and body[1] == 0 and body[0] != 0:
                return body.decode('utf-16-le', errors='ignore').strip('\x00')
            try:
                return body.decode('utf-16', errors='ignore').strip('\x00')
            except Exception:
                return body.decode('utf-8', errors='ignore').strip('\x00')
        if data.startswith(b'ASCII\x00\x00\x00'):
            return data[8:].decode('utf-8', errors='ignore').strip('\x00')
        return data.decode('utf-8', errors='ignore').strip('\x00')
    return ''

def _decode_exif_comment(exif_data):
    if not exif_data:
        return ''
    if piexif is not None:
        try:
            exif = piexif.load(exif_data)
            raw = (exif or {}).get('Exif', {}).get(piexif.ExifIFD.UserComment, b'')
            if raw:
                return _decode_user_comment(raw)
        except Exception:
            pass
    return ''

def _parse_geninfo_parts(raw):
    if not raw or not isinstance(raw, str):
        return '', '', ''
    text = raw.strip()
    if not text:
        return '', '', ''

    if 'sui_image_params' in text:
        try:
            cleaned = re.sub(r'[\x00-\x1f\x7f]', '', text)
            parsed = json.loads(cleaned)
            sui = parsed.get('sui_image_params') if isinstance(parsed, dict) else None
            if isinstance(sui, dict):
                pos = str(sui.get('prompt', '') or '').strip()
                neg = str(sui.get('negativeprompt', '') or '').strip()
                extra = parsed.get('sui_extra_data') or {}
                full = f'{pos}\nNegative prompt: {neg}\n{json.dumps(sui, ensure_ascii=False)} {json.dumps(extra, ensure_ascii=False)}'
                return pos.lower(), neg.lower(), full.lower()
        except Exception:
            pass

    if text.startswith('Postprocess upscale'):
        return '', '', text.lower()

    neg_label = 'Negative prompt:'
    neg_idx = -1
    neg_content_start = -1
    if text.startswith(neg_label):
        neg_idx = 0
        neg_content_start = len(neg_label)
    else:
        m = re.search(r'\r?\nNegative prompt:', text)
        if m:
            neg_idx = m.start()
            neg_content_start = m.end()
        else:
            idx = text.find(neg_label)
            if idx != -1:
                neg_idx = idx
                neg_content_start = idx + len(neg_label)

    steps_search_from = neg_content_start if neg_content_start != -1 else 0
    steps_idx = -1
    if text[steps_search_from:].startswith('Steps:'):
        steps_idx = steps_search_from
    else:
        m = re.search(r'\r?\nSteps:', text[steps_search_from:])
        if m:
            steps_idx = steps_search_from + m.start()
        else:
            idx = text.find('Steps:', steps_search_from)
            if idx != -1:
                steps_idx = idx

    cut_points = [idx for idx in (neg_idx, steps_idx) if idx != -1]
    pos = text[:min(cut_points)].strip() if cut_points else text

    neg = ''
    if neg_content_start != -1:
        neg_end = steps_idx if steps_idx != -1 and steps_idx >= neg_content_start else len(text)
        neg = text[neg_content_start:neg_end].strip()

    return pos.lower(), neg.lower(), text.lower()

def _extract_comfyui_prompt(prompt_str):
    if not prompt_str or not isinstance(prompt_str, str):
        return '', '', ''
    try:
        data = json.loads(prompt_str)
    except Exception:
        return '', '', prompt_str.lower()

    pos_texts = []
    neg_texts = []
    pos_keys = {'text_positive', 'positive'}
    neg_keys = {'text_negative', 'negative'}
    generic_keys = {'text', 'text_g', 'text_l', 'prompt', 'clip_l', 't5xxl'}

    if isinstance(data, dict):
        neg_node_ids = set()
        for node in data.values():
            if not isinstance(node, dict):
                continue
            inputs = node.get('inputs')
            if isinstance(inputs, dict):
                neg_link = inputs.get('negative')
                if isinstance(neg_link, list) and neg_link:
                    neg_node_ids.add(str(neg_link[0]))

        for node_id, node in data.items():
            if not isinstance(node, dict):
                continue
            inputs = node.get('inputs')
            if not isinstance(inputs, dict):
                continue
            is_neg_node = str(node_id) in neg_node_ids
            for k, v in inputs.items():
                if not isinstance(v, str) or not v.strip():
                    continue
                if k in neg_keys:
                    neg_texts.append(v.strip())
                elif k in pos_keys:
                    pos_texts.append(v.strip())
                elif k in generic_keys:
                    (neg_texts if is_neg_node else pos_texts).append(v.strip())

    return '\n'.join(pos_texts).lower(), '\n'.join(neg_texts).lower(), prompt_str.lower()

def _read_prompt_metadata(fp: Path):
    try:
        with Image.open(fp) as im:
            items = im.info or {}

            params = items.get('parameters')
            if isinstance(params, str) and params.strip():
                return _parse_geninfo_parts(params)

            if items.get('Software') == 'NovelAI':
                desc = str(items.get('Description', '') or '')
                comment_raw = items.get('Comment', '')
                pos = desc
                neg = ''
                if isinstance(comment_raw, str) and comment_raw.strip():
                    try:
                        nai = json.loads(comment_raw)
                        if isinstance(nai, dict):
                            pos = str(nai.get('prompt') or desc or '')
                            neg = str(nai.get('uc') or '')
                    except Exception:
                        pass
                full = f'{pos}\nNegative prompt: {neg}\n{desc}\n{comment_raw}'
                if pos.strip() or neg.strip() or full.strip():
                    return pos.strip().lower(), neg.strip().lower(), full.strip().lower()

            if 'exif' in items:
                comment = _decode_exif_comment(items['exif'])
                if comment and comment.strip():
                    return _parse_geninfo_parts(comment)

            try:
                exif_obj = im.getexif()
                if exif_obj:
                    exif_ifd = exif_obj.get_ifd(0x8769)
                    uc = exif_ifd.get(0x9286) if exif_ifd else None
                    comment = _decode_user_comment(uc)
                    if comment and comment.strip():
                        return _parse_geninfo_parts(comment)
                    img_desc = exif_obj.get(0x010e)
                    if isinstance(img_desc, str) and img_desc.strip():
                        return _parse_geninfo_parts(img_desc)
            except Exception:
                pass

            if 'comment' in items:
                comment = items['comment']
                if isinstance(comment, bytes):
                    comment = comment.decode('utf-8', errors='ignore')
                if isinstance(comment, str) and comment.strip():
                    return _parse_geninfo_parts(comment)

            if 'prompt' in items and isinstance(items['prompt'], str) and items['prompt'].strip():
                return _extract_comfyui_prompt(items['prompt'])

            if 'Description' in items and isinstance(items['Description'], str) and items['Description'].strip():
                return _parse_geninfo_parts(items['Description'])

    except Exception:
        pass

    try:
        txt_fp = fp.with_suffix('.txt')
        if txt_fp.is_file() and txt_fp.stat().st_size <= 512 * 1024:
            return _parse_geninfo_parts(txt_fp.read_text(encoding='utf-8', errors='ignore'))
    except Exception:
        pass

    return '', '', ''

def _get_prompt_cached(raw_path: str):
    try:
        mtime = os.stat(raw_path).st_mtime_ns
    except OSError:
        with PromptCacheLock:
            PromptCache.pop(raw_path, None)
        return '', '', '', True

    with PromptCacheLock:
        cached = PromptCache.get(raw_path)
        if cached is not None and len(cached) == 4 and cached[0] == mtime:
            return cached[1], cached[2], cached[3], True

    pos_l, neg_l, full_l = _read_prompt_metadata(Path(raw_path))
    with PromptCacheLock:
        PromptCache[raw_path] = (mtime, pos_l, neg_l, full_l)
    return pos_l, neg_l, full_l, False

def _split_unquoted(text: str, sep: str):
    parts = []
    buf = []
    in_quote = False
    for ch in text:
        if ch == '"':
            in_quote = not in_quote
            buf.append(ch)
        elif not in_quote and ch == sep:
            parts.append(''.join(buf))
            buf = []
        else:
            buf.append(ch)
    parts.append(''.join(buf))
    return parts

def _tokenize_space_unquoted(text: str):
    tokens = []
    buf = []
    in_quote = False
    for ch in text:
        if ch == '"':
            in_quote = not in_quote
            buf.append(ch)
        elif not in_quote and ch.isspace():
            if buf:
                tokens.append(''.join(buf))
                buf = []
        else:
            buf.append(ch)
    if buf:
        tokens.append(''.join(buf))
    return tokens

def _clean_term(term: str):
    t = term.strip()
    if not t:
        return None
    neg = False
    if t.startswith('-') and len(t) > 1:
        neg = True
        t = t[1:].strip()
    if len(t) >= 2 and t[0] == '"' and t[-1] == '"':
        t = t[1:-1]
    elif '"' in t:
        t = t.replace('"', '')
    t = t.strip().lower()
    if not t:
        return None
    return (neg, t)

def _parse_search_query(query: str):
    q = (query or '').strip()
    if not q:
        return []

    comma_parts = _split_unquoted(q, ',')
    has_comma = len(comma_parts) > 1

    if has_comma:
        and_clauses = []
        for raw_clause in comma_parts:
            alts = [_clean_term(a) for a in _split_unquoted(raw_clause, '|')]
            alts = [a for a in alts if a is not None]
            if alts:
                and_clauses.append(alts)
        return [and_clauses] if and_clauses else []

    raw_tokens = _tokenize_space_unquoted(q)
    branches_tokens = [[]]
    for tok in raw_tokens:
        if tok == '|':
            if branches_tokens[-1]:
                branches_tokens.append([])
        else:
            branches_tokens[-1].append(tok)

    branches = []
    for b_toks in branches_tokens:
        and_clauses = []
        for tok in b_toks:
            alts = [_clean_term(a) for a in _split_unquoted(tok, '|')]
            alts = [a for a in alts if a is not None]
            if alts:
                and_clauses.append(alts)
        if and_clauses:
            branches.append(and_clauses)
    return branches

def _matches_query(haystack: str, branches, has_metadata: bool = True) -> bool:
    if not branches or not has_metadata:
        return False
    h = haystack or ''
    for and_clauses in branches:
        branch_ok = True
        for alts in and_clauses:
            if not any((term not in h) if neg else (term in h) for neg, term in alts):
                branch_ok = False
                break
        if branch_ok:
            return True
    return False

def GalleryApp(_: gr.Blocks, app: FastAPI):
    global imgList
    _img()

    headers = {
        'Cache-Control': 'public, max-age=31536000, immutable',
        'Expires': (datetime.now() + timedelta(days=365)).strftime('%a, %d %b %Y %H:%M:%S GMT')
    }

    no_cache_headers = {'Cache-Control': 'no-store, no-cache, must-revalidate, max-age=0'}

    def _build_initial_payload():
        i, f = [], []
        fl = fav.get(fap, [])

        for img in list(imgList):
            r = _rawpath(Path(unquote(img['path'].split('=', 1)[-1].split('?')[0])))
            c = img.copy()
            fp = Path(r)

            if not fp.exists(): continue

            if r in fl:
                if '?favorite' not in c['path'] and '&favorite' not in c['path']: c['path'] += '&favorite' if '?' in c['path'] else '?favorite'
                f.append(c)

            else: c['path'] = re.sub(r'(\?|&)favorite', '', c['path'])

            i.append(c)

        pf = {_rawpath(Path(unquote(img['path'].split('=', 1)[-1].split('?')[0]))): img for img in f}
        f = [pf[p] for p in fl if p in pf]

        return {'images': i, 'favorites': f}

    @app.get(BASE + '-initial')
    async def _(req: Request):
        global _initial_served
        try:
            force_refresh = req.query_params.get('refresh') == '1'
            if (force_refresh or _initial_served) and imgList_List.is_set():
                await asyncio.to_thread(_scan_images)
            else:
                ready = await asyncio.to_thread(imgList_List.wait, 3)
                if not ready:
                    return responses.JSONResponse({'status': 'waiting'}, headers=no_cache_headers)
                _initial_served = True

            return responses.JSONResponse(_build_initial_payload(), headers=no_cache_headers)

        except Exception as e:
            return responses.JSONResponse(status_code=500, content={'error': 'Server error', 'detail': str(e)}, headers=no_cache_headers)

    @app.post(BASE + '-refresh')
    async def _():
        global _initial_served
        try:
            count = await asyncio.to_thread(_scan_images)
            _initial_served = True
            payload = _build_initial_payload()
            return responses.JSONResponse({'status': 'ok', 'count': count, **payload}, headers=no_cache_headers)
        except Exception as e:
            return responses.JSONResponse(status_code=500, content={'status': 'error', 'detail': str(e)}, headers=no_cache_headers)

    @app.get(BASE + '-thumb={img:path}')
    async def _(img: str, req: Request):
        raw_img = unquote(img)
        p = Path(raw_img)
        k = _path(p)
        data = Thumbnails.get(k)
        if data is None and raw_img.endswith('.jpeg'):
            orig = Path(raw_img[:-5])
            if orig.is_file():
                data = await asyncio.to_thread(_thumb, orig)
        if data is None:
            return responses.JSONResponse(status_code=404, content={'error': 'Thumbnail not found'}, headers=no_cache_headers)
        thumb_headers = headers if req.query_params.get('v') else {'Cache-Control': 'no-cache'}
        return responses.Response(content=data, headers=thumb_headers, media_type='image/jpeg')

    @app.get(BASE + '-image={img:path}')
    async def _(img: str):
        fp = Path(unquote(img))
        if not fp.is_file():
            return responses.JSONResponse(status_code=404, content={'error': 'Image not found'}, headers=no_cache_headers)
        media_type, _ = mimetypes.guess_type(fp)
        return responses.FileResponse(fp, headers={'Cache-Control': 'no-cache'}, media_type=media_type)

    @app.post(BASE + '-favorite')
    async def _(req: Request):
        d = await req.json()
        p = d.get('p')
        op = d.get('op')

        fl = fav.get(fap, [])

        if op == 'remove':
            fav.delete(p)
            if p in fl: fl.remove(p); fav.set(fap, fl)

        elif op == 'add':
            fav.set(p, True)
            if p in fl: fl.remove(p)
            fl.append(p)
            fav.set(fap, fl)

    def deleting(path: Path, thumb: Path, perm: bool):
        try:
            if path.exists(): path.unlink() if perm else send2trash(path)
            tk = _thumb_key(path)
            Thumbnails.pop(tk, None)
            ThumbMtimes.pop(tk, None)
            with PromptCacheLock:
                PromptCache.pop(_rawpath(path), None)
            imgList[:] = [img for img in imgList if unquote(img['path'].split('-image=')[-1].split('?')[0]) != path.as_posix()]
            if str(path) in fav: del fav[str(path)]
            return True

        except Exception as e:
            print(f'Error deleting {path}: {e}')
            return False

    @app.post(BASE + '-delete')
    async def _(req: Request):
        d = await req.json()
        path = Path(d.get('path'))
        thumb = Path(unquote(d.get('thumb', '')))
        perm = d.get('permanent', False)
        return {'status': 'deleted' if deleting(path, thumb, perm) else 'error'}

    @app.post(BASE + '-batch-delete')
    async def _(req: Request):
        d = await req.json()
        perm = d[0].get('permanent', False) if d else False
        for p in d:
            path = Path(p.get('path'))
            thumb = Path(unquote(p.get('thumb', '')))
            deleting(path, thumb, perm)
        return {'status': 'deleted'}

    @app.get(BASE + '-load-setting')
    async def _():
        d = LoadConfig()
        return {**GalleryDefault, **d.get('Gallery', {})}

    @app.post(BASE + '-save-setting')
    async def _(req: Request):
        c = await req.json()
        d = LoadConfig()
        d['Gallery'] = c
        config.write_text(json.dumps(d, indent=4), encoding='utf-8')
        return {'status': 'saved'}

    @app.post(BASE + '-search')
    async def _(req: Request):
        try:
            body = await req.json()
        except Exception:
            return responses.JSONResponse(status_code=400, content={'error': 'Invalid JSON'})

        positive = str(body.get('positive', '') or '').strip()
        negative = str(body.get('negative', '') or '').strip()
        legacy_query = str(body.get('query', '') or '').strip()
        if not positive and not negative and legacy_query:
            positive = legacy_query

        scope = 'tab' if body.get('scope') == 'tab' else 'all'
        req_paths = body.get('paths')

        parsed_pos = _parse_search_query(positive)
        parsed_neg = _parse_search_query(negative)
        if not parsed_pos and not parsed_neg:
            return responses.StreamingResponse(
                iter([json.dumps({'type': 'done', 'images': [], 'total_scanned': 0, 'newly_indexed': 0}) + '\n']),
                media_type='application/x-ndjson'
            )

        ready = await asyncio.to_thread(imgList_List.wait, 5)
        if not ready:
            return responses.StreamingResponse(
                iter([json.dumps({'type': 'waiting'}) + '\n']),
                media_type='application/x-ndjson'
            )

        snapshot = list(imgList)
        allowed = {}
        ordered_items = []
        for entry in snapshot:
            rp = _entry_rawpath(entry)
            if rp not in allowed:
                allowed[rp] = entry
                ordered_items.append((rp, entry))

        if scope == 'tab' and isinstance(req_paths, list):
            wanted = set()
            for p in req_paths:
                if isinstance(p, str) and p:
                    try:
                        wanted.add(_rawpath(Path(p)))
                    except Exception:
                        pass
            targets = [(rp, entry) for rp, entry in ordered_items if rp in wanted]
        else:
            targets = ordered_items

        async def stream():
            total = len(targets)
            if total == 0:
                yield json.dumps({'type': 'done', 'images': [], 'total_scanned': 0, 'newly_indexed': 0}) + '\n'
                return

            fl_set = set(fav.get(fap, []) or [])
            matched = []
            scanned = 0
            newly_indexed = 0
            batch_size = 64

            def check_one(item):
                rp, entry = item
                pos_l, neg_l, full_l, from_cache = _get_prompt_cached(rp)
                has_meta = bool(full_l)
                if not has_meta:
                    return rp, entry, False, from_cache
                pos_ok = _matches_query(pos_l, parsed_pos, True) if parsed_pos else True
                neg_ok = _matches_query(neg_l, parsed_neg, True) if parsed_neg else True
                return rp, entry, (pos_ok and neg_ok), from_cache

            with PromptCacheLock:
                all_cached = all(rp in PromptCache for rp, _ in targets)

            if all_cached:
                def run_cached():
                    res = []
                    new_cnt = 0
                    for item in targets:
                        rp, entry, hit, from_cache = check_one(item)
                        if not from_cache:
                            new_cnt += 1
                        if hit:
                            res.append((rp, entry))
                    return res, new_cnt

                hits, newly_indexed = await asyncio.to_thread(run_cached)
                scanned = total
                for rp, entry in hits:
                    c = entry.copy()
                    if rp in fl_set:
                        if '?favorite' not in c['path'] and '&favorite' not in c['path']:
                            c['path'] += '&favorite' if '?' in c['path'] else '?favorite'
                    else:
                        c['path'] = re.sub(r'(\?|&)favorite', '', c['path'])
                    matched.append(c)

                yield json.dumps({
                    'type': 'done',
                    'images': matched,
                    'total_scanned': scanned,
                    'newly_indexed': newly_indexed,
                    'cached_count': len(PromptCache)
                }) + '\n'
                return

            yield json.dumps({'type': 'progress', 'scanned': 0, 'total': total, 'matched': 0}) + '\n'

            with ThreadPoolExecutor(max_workers=8) as exe:
                for start in range(0, total, batch_size):
                    if await req.is_disconnected():
                        return

                    batch = targets[start:start + batch_size]
                    batch_res = await asyncio.to_thread(lambda b=batch: list(exe.map(check_one, b)))
                    scanned += len(batch_res)

                    for rp, entry, hit, from_cache in batch_res:
                        if not from_cache:
                            newly_indexed += 1
                        if hit:
                            c = entry.copy()
                            if rp in fl_set:
                                if '?favorite' not in c['path'] and '&favorite' not in c['path']:
                                    c['path'] += '&favorite' if '?' in c['path'] else '?favorite'
                            else:
                                c['path'] = re.sub(r'(\?|&)favorite', '', c['path'])
                            matched.append(c)

                    if scanned < total:
                        yield json.dumps({
                            'type': 'progress',
                            'scanned': scanned,
                            'total': total,
                            'matched': len(matched)
                        }) + '\n'

            yield json.dumps({
                'type': 'done',
                'images': matched,
                'total_scanned': scanned,
                'newly_indexed': newly_indexed,
                'cached_count': len(PromptCache)
            }) + '\n'

        return responses.StreamingResponse(
            stream(),
            media_type='application/x-ndjson',
            headers={'Cache-Control': 'no-cache', 'X-Accel-Buffering': 'no'}
        )

    @app.post(BASE + '-search-clear-cache')
    async def _():
        with PromptCacheLock:
            cleared = len(PromptCache)
            PromptCache.clear()
        return {'status': 'cleared', 'cleared': cleared}

    @app.websocket(BASE + '/w')
    async def _(w: WebSocket):
        await w.accept()
        ws.add(w)

        try:
            while True:
                msg = await w.receive_text()
                if msg == 'ping': await w.send_text('pong')

        except Exception: pass
        finally: ws.discard(w)

    if imgChestApp: app.get(BASE + '-imgChest')(imgChestApp)
    if imgChestUpl: app.post(BASE + '-imgChest-upload')(imgChestUpl)

def GalleryTab():
    if imgChestColumn: imgChestColumn()

    with gr.TabItem('Gallery', elem_id='SDHub-Gallery-Tab'):
        with FormRow(equal_height=False, elem_id='SDHub-ImgInfo-Row'):
            with FormColumn(variant='compact', scale=3, elem_id='SDHub-ImgInfo-Image-Column'):
                image = gr.Image(elem_id='SDHub-ImgInfo-img', type='pil', source='upload', show_label=False)
                image.change(fn=None, _js='() => SDHubGalleryParser()')

                with FormRow(variant='compact', elem_id='SDHub-ImgInfo-SendButton'):
                    buttons = tempe.create_buttons(['txt2img', 'img2img', 'inpaint', 'extras'])

            with FormColumn(variant='compact', scale=7, elem_id='SDHub-ImgInfo-Output-Panel'):
                geninfo = gr.Textbox(elem_id='SDHub-ImgInfo-Geninfo', visible=False)
                gr.HTML(elem_id='SDHub-ImgInfo-HTML')

        for tabname, button in buttons.items():
            tempe.register_paste_params_button(
                tempe.ParamBinding(paste_button=button, tabname=tabname, source_text_component=geninfo, source_image_component=image)
            )

        with FormColumn(elem_id='SDHub-Gallery-Batch-Column', visible=False):
            def zipping(j):
                try: p = json.loads(j)
                except Exception: return None, ''

                ts = datetime.now().strftime('-%S%f')[:-3]
                name = f"{p.get('name').strip()}{ts}"
                img = p.get('images', [])

                fp = [Path(i['path']) for i in img if Path(i['path']).exists()]
                if not fp: return None, ''

                temp = tempfile.mkdtemp()
                zp = Path(temp) / f'{name}.zip'

                with zipfile.ZipFile(zp, 'w') as z:
                    for f in fp: z.write(f, arcname=f.name)

                return str(zp), str(zp)

            def deleting(t):
                if not t: return
                temp = Path(t)
                if temp.exists(): temp.unlink()

            t = gr.Textbox()
            b = gr.Button(elem_id='SDHub-Gallery-Batch-Button')
            b.click(deleting, t)

            f = gr.File(file_count='single', interactive=False, elem_id='SDHub-Gallery-Batch-File')
            f.change(None, _js="() => SDHubGalleryBatchDownload('onchange')")

            p = gr.Textbox(elem_id='SDHub-Gallery-Batch-Path')
            p.change(zipping, p, [f, t])

class GalleryWS:
    def __init__(self):
        self.shelf = []

    async def send(self, j):
        dead = []
        for w in list(ws):
            try:
                await w.send_text(json.dumps(j))
            except Exception as e:
                print(f'Error WS send: {e}')
                dead.append(w)

        for d in dead: ws.discard(d)

    async def proc(self, p, t):
        if not ws: return

        try:
            fp = Path(p)
            await asyncio.to_thread(_thumb, fp)
            r = _entry(fp)
            rp = _rawpath(fp)
            with PromptCacheLock:
                PromptCache.pop(rp, None)
            imgList[:] = [item for item in imgList if _entry_rawpath(item) != rp]
            imgList.append(r)
            imgList_List.set()

        except Exception as e:
            print(f'Error WS proc: {e}'); return

        await self.send(r)
        self.shelf.append(r)

        if len(self.shelf) == t:
            await self.send({'batch': True, 'images': self.shelf})
            self.shelf.clear()

    def img(self, params):
        p = params.p
        q = p.p if hasattr(p, 'p') else p
        imgs = getattr(p, 'images', None)
        t = len(imgs) if imgs is not None else ((getattr(p, 'batch_size', None) or getattr(q, 'batch_size', 1)) * (getattr(p, 'n_iter', None) or getattr(q, 'n_iter', 1)))
        t += 1 if t > 1 else 0
        asyncio.run(self.proc(str(Path(params.filename).resolve()), t))