let SDHubGalleryTabList = [
  'txt2img-images',
  'txt2img-grids',
  'img2img-images',
  'img2img-grids',
  'init-images',
  'extras-images',
  'manual-save',
  'Favorites'
],

SDHubGalleryNewImgSrc = new Set(),
SDHubGalleryCMRightClick = false,
SDHubGalleryCMTouch = false,
SDHubGalleryPageLimit,
SDHubGalleryPageLocks = {},
SDHubGalleryImgSelected = 0;

function SDHubGalleryImageButtonEvents(imgBox) {
  const imgCon = imgBox.querySelector('.sdhub-gallery-img-container'),
  img = imgCon.querySelector('img'),
  checkbox = imgCon.querySelector('.sdhub-gallery-img-btn-checkbox'),
  viewerBtn = imgCon.querySelector('.sdhub-gallery-img-btn-imageviewer'),
  favBtn = imgCon.querySelector('.sdhub-gallery-img-btn-fav');

  img.onmousedown = (e) => {
    if (e.button === 1) {
      e.preventDefault();
      SDHubGalleryOpenViewerForMulti(img);
    }
  };

  img.onclick = (e) => e.shiftKey
    ? checkbox?.click()
    : SDHubGalleryImageInfo(img);

  favBtn.onclick = async function fav() {
    favBtn.onclick = null;
    try {
      await SDHubGalleryImageFav(imgBox, img);
      favBtn && SDHubGallerySetFav(imgBox, favBtn);
    } finally {
      favBtn.onclick = fav;
    }
  };

  checkbox.onclick = () => {
    const s = imgBox.classList.contains(SDHub.imgSel), n = !s;
    checkbox.classList.toggle(SDHub.imgSel, n);
    imgBox.classList.toggle(SDHub.imgSel, n);
    SDHubGalleryImgSelected += s ? -1 : 1;
    SDHubGalleryImgSelected = Math.max(0, SDHubGalleryImgSelected);
    SDHubGalleryToggleBatchBox(SDHubGalleryImgSelected > 0 ? 'flex' : '');
    checkbox.innerHTML = n ? SDHubSVG.imageUncheck() : SDHubSVG.imageCheck();
    SDHubGallerySetSelect(imgBox, checkbox);
  };

  viewerBtn.onclick = () => SDHubGalleryOpenViewerForMulti(img);
}

async function SDHubGalleryImageFav(imgBox, imgEL) {
  const box = '.sdhub-gallery-img-box', cb = '.sdhub-gallery-img-btn-checkbox',

  TabWrap = _('SDHub-Gallery-Tab-Wrapper'),
  TabFav = _('SDHub-Gallery-Favorites-Tab-Container'),
  TabBtn = _('SDHub-Gallery-Favorites-Tab-Button'),
  wrapper = TabFav?.querySelector(`.${SDHub.page}-wrapper`),
  img = imgEL.getAttribute('data-image'),
  p = decodeURIComponent(img).slice(`${SDHub.GalleryBase}-image=`.length),

  unselect = (b) => b?.classList.contains(SDHub.imgSel) && b.querySelector(cb)?.click(),

  op = imgBox.classList.contains(SDHub.imgFav) ? 'remove' : 'add';

  if (op === 'add') {
    TabWrap.querySelectorAll(`img[data-image='${img}']`).forEach(el => {
      const b = el.closest(box);
      if (b && !TabFav?.contains(b)) {
        b.classList.add(SDHub.imgFav);
        const fb = b.querySelector('.sdhub-gallery-img-btn-fav');
        fb && SDHubGallerySetFav(b, fb);
      }
    });

    const cloneBox = imgBox.cloneNode(true);
    cloneBox.classList.remove(SDHub.imgSel);
    cloneBox.querySelector('img')?.removeAttribute('loading');

    const checkbox = cloneBox.querySelector(cb);
    checkbox && (checkbox.classList.remove(SDHub.imgSel), checkbox.innerHTML = SDHubSVG.imageCheck());

    let page = TabFav.querySelector(`.${SDHub.page}s:last-child`);
    if (!page) {
      const totalPages = SDHubGalleryCreateImagePages(wrapper, [cloneBox]);
      SDHubGallerySwitchPage('Favorites', null, totalPages - 1);
      TabBtn.style.display = 'flex';
      page = TabFav.querySelector(`.${SDHub.page}s:last-child`);
    }

    SDHubGalleryImageButtonEvents(cloneBox);
    page.prepend(cloneBox);

  } else if (op === 'remove') {
    if (TabFav?.contains(imgBox)) {
      unselect(imgBox);
      imgBox.remove();
    } else {
      wrapper.querySelector(`img[data-image='${img}']`)?.closest(box)?.remove();
    }

    TabWrap.querySelectorAll(`img[data-image='${img}']`).forEach(el => {
      const b = el.closest(box);
      if (b && !TabFav?.contains(b)) {
        b.classList.remove(SDHub.imgFav);
        const fb = b.querySelector('.sdhub-gallery-img-btn-fav');
        fb && SDHubGallerySetFav(b, fb);
      }
    });

    const page = wrapper.querySelector(`.${SDHub.page}s`);
    if (page && page.querySelectorAll(box).length === 0) {
      page.remove();
      TabBtn.style.display = '';
      [...TabWrap.parentElement.querySelectorAll('.sdhub-gallery-tab-button')].find(b => b.style.display === 'flex')?.click();
    }
  }

  fetch(`${SDHub.GalleryBase}-favorite`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ p, op })
  }).catch(err => console.error('Failed to update favorite:', err));

  SDHubGalleryTabImageCounters('Favorites');
  typeof SDHubGallerySyncSearchScopes === 'function' && SDHubGallerySyncSearchScopes();
}

function SDHubGalleryContextMenuClose() {
  SDHubGalleryCMRightClick = SDHubGalleryCMTouch = false;
  const r = (e, c) => e?.forEach?.(l => l?.classList?.remove(c)),

  GalleryCM = _('SDHub-Gallery-ContextMenu'),
  ul = GalleryCM?.querySelector('ul'),
  subbtn = GalleryCM?.querySelector('.sdhub-gallery-cm-sendto'),
  submenu = GalleryCM?.querySelector('#SDHub-Gallery-ContextMenu-SubMenu-SendTo'),
  ulsub = submenu?.querySelector('ul'),
  s = SDHub.style;

  if (!subbtn || !submenu) return;

  requestAnimationFrame(() => {
    [subbtn, submenu].forEach(l => l.onmouseenter = l.onmouseleave = l.onclick = null);
    submenu.classList.contains(s)
      ? (r([submenu, ulsub], s), setTimeout(() => r([GalleryCM, ul], s), 50))
      : r([GalleryCM, ul], s);
  });
}

function SDHubGalleryContextMenu(e, img) {
  if (e.touches?.[0] || e.changedTouches?.[0]) {
    const touch = e.touches?.[0] || e.changedTouches?.[0];
    e.clientX = touch.clientX;
    e.clientY = touch.clientY;
  }

  const display = () => SDHubGalleryContextMenuDisplay(e, img),
  GalleryCM = _('SDHub-Gallery-ContextMenu'),
  ul = GalleryCM?.querySelector('ul');

  if (GalleryCM.classList.contains(SDHub.style)) {
    [GalleryCM, ul].forEach(l => l.classList.remove(SDHub.style));
    setTimeout(display, 100);
  } else {
    setTimeout(display, 50);
  }
}

function SDHubGalleryContextMenuDisplay(e, img) {
  SDHubGalleryImageViewerimgList(img);

  const set = (e, s) => e && Object.assign(e.style, s),
  GalleryCM = _('SDHub-Gallery-ContextMenu'),
  ul = GalleryCM.querySelector('ul'),

  select = _('SDHub-Gallery-Context-Select'),
  unselect = _('SDHub-Gallery-Context-Unselect'),
  selected = img?.closest(`.sdhub-gallery-img-box.${SDHub.imgSel}`);

  select.style.display = selected ? 'none' : '';
  unselect.style.display = selected ? '' : 'none';

  set(GalleryCM, { left: '', right: '', top: '', bottom: '' });

  let originY;

  const menuWidth = GalleryCM.offsetWidth,
  menuHeight = GalleryCM.offsetHeight,
  viewportWidth = window.innerWidth,
  viewportHeight = window.innerHeight,
  cursorX = e.clientX,
  cursorY = e.clientY,
  spaceRight = viewportWidth - cursorX,
  spaceBelow = viewportHeight - cursorY,
  posX = spaceRight >= menuWidth ? cursorX : viewportWidth - menuWidth - 5,
  posY = spaceBelow >= menuHeight ? (originY = 'top', cursorY) : (originY = 'bottom', cursorY - menuHeight);

  set(GalleryCM, { left: `${posX}px`, top: `${posY}px` });

  const bounds = GalleryCM.getBoundingClientRect();

  bounds.right > viewportWidth && (GalleryCM.style.left = `${viewportWidth - menuWidth - 5}px`);
  bounds.left < 0 && (GalleryCM.style.left = '5px');
  bounds.bottom > viewportHeight && (GalleryCM.style.top = `${viewportHeight - menuHeight - 5}px`);
  bounds.top < 0 && (GalleryCM.style.top = '5px');

  GalleryCM.style.transformOrigin = `${originY} left`;

  setTimeout(() => requestAnimationFrame(() => {
    [GalleryCM, ul].forEach(l => l.classList.add(SDHub.style));
    setTimeout(() => SDHubGalleryContextSubmenu(), 310);
  }), 10);
}

function SDHubGalleryContextSubmenu() {
  const GalleryCM = _('SDHub-Gallery-ContextMenu'),
  subbtn = GalleryCM.querySelector('.sdhub-gallery-cm-sendto'),
  submenu = _('SDHub-Gallery-ContextMenu-SubMenu-SendTo'),
  ul = submenu.querySelector('ul'),

  cm = GalleryCM.getBoundingClientRect(),
  btn = subbtn.getBoundingClientRect(),
  cmW = submenu.offsetWidth,
  cmH = submenu.offsetHeight,
  wW = window.innerWidth,
  wH = window.innerHeight,
  right = wW - btn.right,
  below = wH - btn.bottom;

  submenu.style.left = submenu.style.right = 'auto';
  ul.style.marginLeft = ul.style.marginRight = '0';

  let X = right >= cmW
    ? (submenu.style.left = '100%', ul.style.marginLeft = '10px', 'left')
    : (submenu.style.right = '100%', ul.style.marginRight = '10px', 'right');

  const btnTop = btn.top - cm.top, btnBottom = btn.bottom - cm.top;

  let Y = below < cmH
    ? (submenu.style.top = `${(btnBottom - cmH + 8).toFixed(2)}px`, 'bottom')
    : (submenu.style.top = `${(btnTop - 8).toFixed(2)}px`, 'top');

  submenu.style.transformOrigin = `${Y} ${X}`;

  let hover, show, anim = false;

  const display = (check = false) => {
    if (check && anim) return;

    clearTimeout(hover);
    clearTimeout(show);
    anim = true;

    show = setTimeout(() => {
      requestAnimationFrame(() => {
        [submenu, ul].forEach(l => l.classList.add(SDHub.style));
        setTimeout(() => anim = false, 310);
      });
    }, 150);
  };

  const hide = (check = false) => {
    if (check && anim) return;

    clearTimeout(show);
    anim = true;

    hover = setTimeout(() => {
      requestAnimationFrame(() => {
        [submenu, ul].forEach(l => l.classList.remove(SDHub.style));
        setTimeout(() => anim = false, 310);
      });
    }, 0);
  };

  if (SDHubGalleryCMTouch) {
    [subbtn, submenu].forEach(el => el.onmouseenter = el.onmouseleave = null);
    subbtn.onclick = () => {
      const forming = submenu.classList.contains(SDHub.style);
      forming ? hide(true) : display(true);
    };
  } else {
    subbtn.onclick = null;
    let hoverDelay;

    [subbtn, submenu].forEach(el => {
      el.onmouseenter = () => {
        clearTimeout(hoverDelay);
        hoverDelay = setTimeout(() => { if (subbtn.matches(':hover')) display(); }, 150);
      };

      el.onmouseleave = () => {
        clearTimeout(hoverDelay);
        hoverDelay = setTimeout(() => { if (!subbtn.matches(':hover') && !submenu.matches(':hover')) hide(); }, 150);
      };
    });
  }
}

function SDHubGaleryContextImage(v) {
  const path = window.SDHubImagePath,
  img = $(`.sdhub-gallery-tab-container.active img[data-image='${path}']`) || $(`img[data-image='${path}']`);
  if (v && img) {
    img.classList.add(SDHub.style);
    setTimeout(() => img.classList.remove(SDHub.style), 1000);
  }

  return { img, path };
}

async function SDHubGalleryContextMenuButton(v) {
  const c = ['copy', 'download', 'delete'],
  { img, path } = SDHubGaleryContextImage(c.includes(v));

  switch (v) {
    case 'open': window.open(typeof SDHubGalleryViewerSrc === 'function' ? SDHubGalleryViewerSrc(path) : path, '_blank'); break;

    case 'download':
      fetch(path, { cache: 'no-cache' })
        .then(r => r.blob())
        .then(b => {
          const url = URL.createObjectURL(b), link = document.createElement('a');
          link.href = url; link.download = img.title; document.body.appendChild(link);
          link.click(); document.body.removeChild(link); URL.revokeObjectURL(url);
        });
      break;

    case 'copy': {
      const file = await SDHubGalleryCreateImageFile(path);
      if (file) await navigator.clipboard.write([new ClipboardItem({ [file.type]: file })]);
      break;
    }

    case 'info': if (img) SDHubGalleryImageInfo(img); break;

    case 'viewer': SDHubGalleryDisplayImageViewer('m'); break;

    case 'select':
    case 'unselect':
      img.parentElement.querySelector('.sdhub-gallery-img-btn-checkbox').click();
      break;

    case 'delete': SDHubGalleryInfoPopUp('delete'); break;
  }
}

function SDHubGalleryFindImgInfoClearBtn() {
  return $(`#${SDHub.ImgInfo}-img button[aria-label="Remove Image"]`)
    || $(`#${SDHub.ImgInfo}-img button[aria-label="Clear"]`)
    || $(`#${SDHub.ImgInfo}-img > div > div > div > button:nth-child(2)`)
    || $(`.gradio-container-4-40-0 #${SDHub.ImgInfo}-img > div > div > button`)
    || $(`#${SDHub.ImgInfo}-img .icon-button-wrapper button`);
}

async function SDHubGalleryWaitForImgInput(timeoutMs = 1500) {
  const getInput = () => $(`#${SDHub.ImgInfo}-img input[type="file"]`) || $(`#${SDHub.ImgInfo}-img input`);
  let input = getInput();
  if (input) return input;

  SDHubGalleryFindImgInfoClearBtn()?.click();
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    await new Promise(r => setTimeout(r, 40));
    input = getInput();
    if (input) return input;
  }
  return null;
}

function SDHubGalleryResetInfoLoad(closeRow = true) {
  const imgInfoRow = _(`${SDHub.ImgInfo}-Row`),
  infoCon = _('SDHub-Gallery-Info-Container');
  if (infoCon) infoCon.style.display = '';
  if (closeRow && imgInfoRow) {
    imgInfoRow.classList.remove(SDHub.style);
    imgInfoRow.style.display = '';
    imgInfoRow.style.pointerEvents = '';
  }
  SDHubGalleryBlur('baygon');
}

async function SDHubGallerySendImage(v) {
  const { path } = SDHubGaleryContextImage(v);

  if (v === 'uploader') {
    const area = $('#SDHub-Uploader-Input textarea'),
    imgPath = decodeURIComponent(path.slice(`${SDHub.GalleryBase}-image=`.length));
    area.value += area.value ? `\n${imgPath}` : imgPath;
    updateInput(area);
    return;
  }

  const infoCon = _('SDHub-Gallery-Info-Container');

  infoCon.style.display = 'flex';
  SDHubGalleryBlur('spin');

  const imgInput = await SDHubGalleryWaitForImgInput();
  if (!imgInput) {
    console.error('SD-Hub Gallery: image input not found for send');
    return SDHubGalleryResetInfoLoad(false);
  }

  let finished = false;
  const safety = setTimeout(() => {
    if (!finished) {
      finished = true;
      console.error('SD-Hub Gallery: timed out waiting to send image');
      SDHubGalleryResetInfoLoad(false);
    }
  }, 15000);

  window.SDHubGallerySendImageInfo = () => {
    if (finished) return;
    finished = true;
    clearTimeout(safety);
    setTimeout(() => requestAnimationFrame(() => {
      $(`#${SDHub.ImgInfo}-SendButton > #${v}_tab`)?.click();
      infoCon.style.display = '';
      setTimeout(() => SDHubGalleryBlur('remove'), 200);
    }), 100);
  };

  setTimeout(async () => {
    window.SDHubGalleryDisplayImageInfo = null;
    const fetchPath = typeof SDHubGalleryViewerSrc === 'function' ? SDHubGalleryViewerSrc(path) : path;
    window.SDHubImg = fetchPath;
    const ok = await SDHubGalleryUpdateImageInput(imgInput, fetchPath);
    if (!ok && !finished) {
      finished = true;
      clearTimeout(safety);
      SDHubGalleryResetInfoLoad(false);
    }
  }, 100);
}

async function SDHubGalleryImageInfo(img, fromViewer = false) {
  const imgInfoRow = _(`${SDHub.ImgInfo}-Row`),
  infoCon = _('SDHub-Gallery-Info-Container');

  infoCon.style.display = imgInfoRow.style.display = 'flex';
  imgInfoRow.style.pointerEvents = 'none';
  imgInfoRow.focus();
  if (!fromViewer) SDHubGalleryBlur('spin');

  const imgInput = await SDHubGalleryWaitForImgInput();
  if (!imgInput) {
    console.error('SD-Hub Gallery: image input not found for image info');
    return SDHubGalleryResetInfoLoad(true);
  }

  let displayed = false;
  const safety = setTimeout(() => {
    if (!displayed) {
      displayed = true;
      console.error('SD-Hub Gallery: timed out loading image info');
      SDHubGalleryResetInfoLoad(true);
    }
  }, 15000);

  window.SDHubGalleryDisplayImageInfo = () => {
    if (displayed) return;
    displayed = true;
    clearTimeout(safety);
    requestAnimationFrame(() => requestAnimationFrame(() => {
      imgInfoRow.classList.add(SDHub.style);
      infoCon.style.display = '';

      fromViewer && setTimeout(() => window.SDHubGalleryImageViewerExit?.(), 150);
      setTimeout(() => SDHubGalleryBlur('remove'), 100);
      setTimeout(() => imgInfoRow.style.pointerEvents = '', 300);
      setTimeout(() => {
        imgInfoRow.onkeydown = (e) => {
          if (SDHubGalleryImageViewer) return;
          if (e.key === 'Escape') return (e.preventDefault(), e.stopPropagation(), window.SDHubGalleryCloseImageInfo());
          if (['ArrowUp', 'ArrowDown'].includes(e.key)) {
            const el = _(`${SDHub.ImgInfo}-Output-Panel`),
            s = e.key === 'ArrowUp' ? 0 : e.key === 'ArrowDown' ? el.scrollHeight : null;
            if (s !== null) (e.preventDefault(), el.scrollTo({ top: s, behavior: 'smooth' }));
          }
        };
      }, 400);
    }));
  };

  setTimeout(async () => {
    window.SDHubGallerySendImageInfo = null;
    const cleanPath = fromViewer ? (img.getAttribute('data-image') || img.src.split('?')[0]) : img.getAttribute('data-image');
    const fetchPath = fromViewer ? img.src : (typeof SDHubGalleryViewerSrc === 'function' ? SDHubGalleryViewerSrc(cleanPath) : cleanPath);
    window.SDHubImagePath = cleanPath;
    window.SDHubImg = fetchPath;
    const ok = await SDHubGalleryUpdateImageInput(imgInput, fetchPath);
    if (!ok && !displayed) {
      displayed = true;
      clearTimeout(safety);
      SDHubGalleryResetInfoLoad(true);
    }
  }, 100);
}

async function SDHubGalleryDeleteImage() {
  const b = '.sdhub-gallery-img-box',

  TabWrap = _('SDHub-Gallery-Tab-Wrapper'),
  img = TabWrap.querySelector(`.sdhub-gallery-tab-container.active img[data-image='${window.SDHubImagePath}']`) || TabWrap.querySelector(`img[data-image='${window.SDHubImagePath}']`),
  path = decodeURIComponent(img?.getAttribute('data-image')?.replace(`${SDHub.GalleryBase}-image=`, '')),
  thumb = decodeURIComponent((img?.getAttribute('src') || '').replace(`${SDHub.GalleryBase}-thumb=`, '').split('?')[0]),
  perma = window.SDHubGallerySettings?.['single-delete-permanent'] ?? false;

  try {
    const res = await fetch(`${SDHub.GalleryBase}-delete`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ path, thumb, ...(perma && { permanent: true }) }),
    });

    if (!res.ok) throw new Error(await res.text());

    const r = await res.json();

    if (r.status === 'deleted') {
      const affectedTabs = new Set();
      TabWrap.querySelectorAll(`img[data-image='${window.SDHubImagePath}']`).forEach(el => {
        const box = el.closest(b);
        if (!box) return;
        const tabCon = box.closest('.sdhub-gallery-tab-container');
        if (tabCon && !tabCon.classList.contains('active')) affectedTabs.add(tabCon);

        if (box.classList.contains(SDHub.imgSel)) {
          box.classList.remove(SDHub.imgSel);
          box.querySelector('.sdhub-gallery-img-btn-checkbox')?.classList.remove(SDHub.imgSel);
          SDHubGalleryImgSelected = Math.max(0, SDHubGalleryImgSelected - 1);
          SDHubGalleryToggleBatchBox(SDHubGalleryImgSelected > 0 ? 'flex' : '');
        }
        box.remove();
      });

      affectedTabs.forEach(tabCon => SDHubGalleryRePages(tabCon));

      const SearchTabCon = _('SDHub-Gallery-Search-Tab-Container'),
      SearchTabBtn = _('SDHub-Gallery-Search-Tab-Button');
      if (SearchTabCon && SearchTabBtn && SearchTabBtn.style.display === 'flex') {
        SearchTabBtn.textContent = `Search (${SearchTabCon.querySelectorAll(b).length})`;
      }

    } else {
      console.error('Deletion failed:', r);
    }

  } catch (err) {
    console.error('Error deleting image:', err);
  } finally {
    SDHubGalleryCloseInfoPopup();
  }
}

async function SDHubGalleryBatchDelete() {
  const b = '.sdhub-gallery-img-box',

  TabWrap = _('SDHub-Gallery-Tab-Wrapper'),
  TabCon = TabWrap.querySelector('.sdhub-gallery-tab-container.active'),
  imgBoxes = Array.from(TabCon.querySelectorAll(`${b}.${SDHub.imgSel}`)),
  perm = window.SDHubGallerySettings?.['batch-delete-permanent'] ?? false,

  images = imgBoxes.map(box => {
    const i = box.querySelector('.sdhub-gallery-img');
    return {
      path: i.getAttribute('data-image'),
      thumb: i.getAttribute('src'),
      fav: box.classList.contains(SDHub.imgFav),
      box
    };
  }).filter(Boolean);

  if (images.length === 0) return;

  try {
    const res = await fetch(`${SDHub.GalleryBase}-batch-delete`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(images.map(({ path, thumb }) => ({
        path: decodeURIComponent(path.replace(`${SDHub.GalleryBase}-image=`, '')),
        thumb,
        ...(perm && { permanent: true })
      }))),
    });

    if (!res.ok) return console.error('Failed to delete images:', res.statusText);

    const r = await res.json();
    if (r.status === 'deleted') {
      window.SDHubGalleryAllCheckbox(false, false);

      const affectedTabs = new Set();
      images.forEach(({ box, path }) => {
        box?.remove();

        TabWrap.querySelectorAll(`img[data-image='${path}']`).forEach(el => {
          const otherBox = el.closest(b);
          if (!otherBox) return;
          const otherTab = otherBox.closest('.sdhub-gallery-tab-container');
          if (otherTab && !otherTab.classList.contains('active')) affectedTabs.add(otherTab);
          otherBox.remove();
        });
      });

      affectedTabs.forEach(tabCon => SDHubGalleryRePages(tabCon));

      const SearchTabCon = _('SDHub-Gallery-Search-Tab-Container'),
      SearchTabBtn = _('SDHub-Gallery-Search-Tab-Button');
      if (SearchTabCon && SearchTabBtn && SearchTabBtn.style.display === 'flex') {
        SearchTabBtn.textContent = `Search (${SearchTabCon.querySelectorAll(b).length})`;
      }

    } else {
      console.error('Deletion failed:', r);
    }

  } catch (err) {
    console.error('Error deleting images:', err);
  } finally {
    SDHubGalleryCloseInfoPopup();
  }
}

async function SDHubGalleryBatchDownload(onchange = false) {
  if (onchange) {
    const path = $('#SDHub-Gallery-Batch-Path textarea');
    if (!path?.value) return;

    const waiting = setInterval(() => {
      const link = $('#SDHub-Gallery-Batch-File a[download]');
      if (link) {
        link.onclick = () => requestAnimationFrame(() => {
          SDHubGalleryCloseInfoPopup('dl');
          path.value = '';
          updateInput(path);
          _('SDHub-Gallery-Batch-Button')?.click();
          clearInterval(waiting);
        });

        setTimeout(() => link.click(), 100);
      }
    }, 1000);
  } else {
    const path = $('#SDHub-Gallery-Batch-Path textarea'),
    name = _('SDHub-Gallery-Info-Batch-Input')?.value?.trim() || 'sdhub-gallery',
    TabCon = $('.sdhub-gallery-tab-container.active'),
    imgBox = Array.from(TabCon.querySelectorAll(`.sdhub-gallery-img-box.${SDHub.imgSel}`)),

    images = imgBox.map(b => {
      const i = b.querySelector('.sdhub-gallery-img'), p = i?.dataset?.image;
      return p ? { path: decodeURIComponent(p.replace(`${SDHub.GalleryBase}-image=`, '')) } : null;
    }).filter(Boolean);

    if (images.length === 0) return;

    path.value = JSON.stringify({ name, images });
    updateInput(path);
  }
}

function SDHubGalleryToggleBatchBox(v = '') {
  const box = _('SDHub-Gallery-Batch-Box');
  v === 'flex'
    ? (box.style.display = 'flex', requestAnimationFrame(() => box.classList.add(SDHub.style)))
    : (box.classList.remove(SDHub.style), setTimeout(() => box.style.display = '', 200));
}

function SDHubGalleryInfoPopUp(f, tabName = null) {
  const bc = 'sdhub-gallery-batch-download',

  q = id => _(`SDHub-Gallery-Info-${id}`),
  infoCon = q('Container'),
  infoBox = q('Box'),
  infoText = q('Text'),
  infoBatch = q('Batch'),
  infoBatchText = q('Batch-Text'),
  checkboxWrap = q('Checkbox-Wrapper'),
  infoCheckbox = q('Checkbox'),
  infoCheckboxText = q('Checkbox-Text'),
  infoCheckboxInput = q('Checkbox-Input'),
  infoWarning = q('Warning'),
  infoWarningText = q('Warning-Text'),
  infoWarningInput = q('Warning-Input'),
  Spinner = q('Spinner'),
  Yes = q('Yes-Button'),
  No = q('No-Button'),

  displayCon = () => {
    infoCon.style.display = 'flex';
    SDHubGalleryBlur('add');
  },

  displayBox = () => {
    requestAnimationFrame(() => requestAnimationFrame(() => infoBox.classList.add(SDHub.style)));
  },

  spin = () => {
    requestAnimationFrame(() => {
      setTimeout(() => Spinner.classList.add(SDHub.style), 0);
      infoBox.classList.remove(SDHub.style);
    });
  },

  text = (t, k) => {
    infoText.style.display = '';
    checkboxWrap.style.display = infoCheckbox.style.display = 'flex';
    infoCheckboxText.textContent = SDHubGetTranslation(t);
    infoCheckboxInput.checked = !!(window.SDHubGallerySettings?.[k]);
  },

  warn = (t, k) => {
    infoText.style.display = '';
    checkboxWrap.style.display = infoWarning.style.display = 'flex';
    infoWarningText.textContent = SDHubGetTranslation(t);
    infoWarningInput.checked = !!(window.SDHubGallerySettings?.[k]);
  },

  buttons = () => {
    Yes.textContent = SDHubGetTranslation('yes');
    No.textContent = SDHubGetTranslation('no');
    Yes.style.minWidth = No.style.minWidth = '';
    [Yes, No].forEach(b => b.classList.remove(bc));
  },

  bd = () => {
    infoText.style.display = 'none';
    infoBatch.style.display = 'flex';
    infoBatchText.textContent = SDHubGetTranslation('file_name');
    Yes.textContent = SDHubGetTranslation('download');
    No.textContent = SDHubGetTranslation('cancel');
    Yes.style.minWidth = No.style.minWidth = '130px';
    [Yes, No].forEach(b => b.classList.add(bc));
  },

  checking = async ({ keys, skipWarning, func, delay = 1000, spin }) => {
    spin && spin();

    if (!skipWarning) {
      keys.forEach(k => {
        window.SDHubGallerySettings[k] = (k.includes('suppress'))
          ? infoWarningInput.checked
          : infoCheckboxInput.checked;
      });

      try {
        const res = await fetch(`${SDHub.GalleryBase}-save-setting`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(window.SDHubGallerySettings)
        });
        if (!res.ok) throw new Error('Failed to save setting');
      } catch (err) {
        console.error(err);
      }
    }

    setTimeout(func, delay);
  },

  warning = (k) => (window.SDHubGallerySettings || {})[k] ?? false,

  switchTab = () => {
    window.SDHubGalleryAllCheckbox(false, false);
    SDHubGalleryTabSwitch(tabName);
    setTimeout(() => SDHubGalleryBlur('baygon'), 100);
  };

  No.onclick = () => {
    infoBox.classList.remove(SDHub.style);
    SDHubGalleryBlur('baygon');
    setTimeout(() => (
      infoCon.style.display = infoText.style.display = checkboxWrap.style.display = 
      infoBatch.style.display = infoCheckbox.style.display = infoWarning.style.display = '',
      infoCheckboxInput.checked = infoWarningInput.checked = false
    ), 200);
    No.onclick = null;
  };

  switch (f) {
    case 'delete': {
      const k = 'single-delete-permanent', sk = 'single-delete-suppress-warning';

      displayCon();
      const name = decodeURIComponent(window.SDHubImagePath.split('/').pop()),
      skip = warning(sk),
      cfg = { keys: [k, sk], func: SDHubGalleryDeleteImage, spin };

      if (skip) {
        checking({ ...cfg, skipWarning: true });
      } else {
        infoText.textContent = `${SDHubGetTranslation('delete')} ${name}?`;
        text('delete_permanent', k);
        warn('suppress_warning', sk);
        buttons();
        displayBox();

        Yes.onclick = () => checking({ ...cfg, skipWarning: false });
      }
      break;
    }

    case 'batch-delete': {
      const k = 'batch-delete-permanent', sk = 'batch-delete-suppress-warning';

      displayCon();
      const skip = warning(sk), cfg = { keys: [k, sk], func: SDHubGalleryBatchDelete, spin };

      if (skip) {
        checking({ ...cfg, skipWarning: true });
      } else {
        infoText.innerHTML = SDHubGetTranslation('batchbox_ask_deleting', SDHubGalleryImgSelected);
        text('delete_permanent', k);
        warn('suppress_warning', sk);
        buttons();
        displayBox();

        Yes.onclick = () => checking({ ...cfg, skipWarning: false });
      }
      break;
    }

    case 'batch-download':
      displayCon();
      bd();
      displayBox();

      Yes.onclick = () => (spin(), SDHubGalleryBatchDownload());
      break;

    case 'switch-tab': {
      const sk = 'switch-tab-suppress-warning', skip = warning(sk);

      if (skip) {
        switchTab();
      } else {
        displayCon();
        infoText.innerHTML = SDHubGetTranslation('batchbox_ask_switching', SDHubGalleryImgSelected);
        warn('suppress_warning', sk);
        buttons();
        displayBox();

        Yes.onclick = () => {
          Yes.onclick = null;
          checking({ keys: [sk], skipWarning: false, func: switchTab, delay: 0 });
          requestAnimationFrame(() => infoBox.classList.remove(SDHub.style));
          setTimeout(() => infoCon.style.display = checkboxWrap.style.display = infoCheckbox.style.display = '', 200);
        };
      }
      break;
    }
  }
}

function SDHubGalleryCloseInfoPopup(f = false) {
  if (f !== 'dl') {
    SDHubGalleryTabImageCounters();
    SDHubGalleryRePages();
  }

  const q = id => _(`SDHub-Gallery-Info-${id}`),
  infoCon = q('Container'),
  infoBox = q('Box'),
  infoBatch = q('Batch'),
  checkboxWrap = q('Checkbox-Wrapper'),
  infoCheckbox = q('Checkbox'),
  infoWarning = q('Warning');

  setTimeout(() => SDHubGalleryBlur('baygon'), 1000);
  setTimeout(() => {
    infoBox.classList.remove(SDHub.style);
    infoCon.style.display = checkboxWrap.style.display = '';
    infoBatch.style.display = infoCheckbox.style.display = infoWarning.style.display = '';
  }, 1100);
}

function SDHubGalleryBlur(f, fromViewer = false) {
  const layer = _('SDHub-Gallery-Tab-Layer'),
  Spinner = _('SDHub-Gallery-Info-Spinner'),

  id = 'SDHub-Gallery-Blur',
  e = _(id),
  css = `
    #SDHub-Tab .sdhub-sticky-container *,
    #${SDHub.ImgInfo}-Row * {
      pointer-events: none !important;
    }

    #SDHub-Gallery-Batch-Box, #SDHub-Gallery-Page-Arrow-Wrapper {
      opacity: .8;
    }
  `;

  if (f === 'add' || f === 'spin') {
    if (!e) {
      layer.style.display = 'flex';
      requestAnimationFrame(() => requestAnimationFrame(() => {
        if (f === 'spin') Spinner.classList.add(SDHub.style);
        layer.classList.add(fromViewer ? 'sdhub-fromViewer' : SDHub.style);
        document.body.appendChild(Object.assign(document.createElement('style'), { id, textContent: css }));
        document.body.classList.add(SDHub.noScroll);
      }));
    }

    return;
  }

  e?.remove();
  if (f === 'baygon') document.body.classList.remove(SDHub.noScroll);
  [layer, Spinner].forEach(l => l.className = '');
  setTimeout(() => layer.style.display = '', 300);
}

function SDHubCreateGallery() {
  const GalleryTab = _('SDHub-Gallery-Tab'),
  SDHubGallery = _('SDHubGallery');

  if (GalleryTab && SDHubGallery) {
    SharedImageInfo('SDHubGallery', {
      translate: (k, f) => SDHubGetTranslation(k) || f,
      rawOutput: () => window.SDHubGalleryRawImageInfo,
      elements: () => ({ sendButton: _(`${SDHub.ImgInfo}-SendButton`), outputPanel: _(`${SDHub.ImgInfo}-Output-Panel`) }),
      classes: () => ({ outputDisplay: 'sdhub-imginfo-display-output-panel', outputFail: 'sdhub-imginfo-display-output-fail' })
    });

    SDHubGallery.style.display = '';
    const Setting = SDHubGallery.querySelector(`#${SDHub.Setting}`),

    infoCon = SDHubGallery.querySelector('#SDHub-Gallery-Info-Container'),
    GalleryWrap = SDHubGallery.querySelector('#SDHub-Gallery-Wrapper'),
    imgBox = SDHubGallery.querySelector('#SDHub-Gallery-imgBox');
    GalleryTab.prepend(Setting, infoCon, GalleryWrap, imgBox);

    const SettingWrapper = Setting.querySelector(`#${SDHub.Setting}-Wrapper`),
    repo = $('#SDHub-Repo > a');
    SettingWrapper && repo && SettingWrapper.append(repo.cloneNode(true));

    const sendButton = _(`${SDHub.ImgInfo}-SendButton`);
    sendButton?.querySelectorAll('button').forEach(btn => {
      btn.tabIndex = -1;
      btn.onclick = () => SDHubGallerySendButton(btn.id);
    });

    const imgInfoRow = _(`${SDHub.ImgInfo}-Row`);
    imgInfoRow.tabIndex = 0;
    imgInfoRow.append(SDHubGallery.querySelector(`#${SDHub.ImgInfo}-Arrow-Button`));

    window.SDHubGalleryCloseImageInfo = () => {
      const btn = SDHubGalleryFindImgInfoClearBtn();
      document.body.classList.remove(SDHub.noScroll);
      imgInfoRow.classList.remove(SDHub.style);
      imgInfoRow.onkeydown = window.SDHubGalleryDisplayImageInfo = window.SDHubGallerySendImageInfo = null;
      setTimeout(() => (
        btn?.click(), imgInfoRow.style.display = window.SDHubGalleryRawImageInfo = window.SharedParserPostProcessingInfo = window.SharedParserExtrasInfo = ''
      ), 210);
    };

    const imgInfo = $(`#${SDHub.ImgInfo}-img`),
    imgFrame = SDHubEL('div', { id: `${SDHub.ImgInfo}-img-frame` }),
    exitButton = SDHubEL('div', { id: `${SDHub.ImgInfo}-Exit-Button`, html: SDHubSVG.cross(), onclick: () => window.SDHubGalleryCloseImageInfo() });
    imgInfo.append(exitButton, imgFrame);

    const outputPanel = _(`${SDHub.ImgInfo}-Output-Panel`),
    htmlPanel = _(`${SDHub.ImgInfo}-HTML`),
    imgArea  = SDHubEL('div', { id: `${SDHub.ImgInfo}-img-area`, onclick: () => $(`#${SDHub.ImgInfo}-img img`)?.click() }),
    outputHTML  = SDHubEL('div', { id: `${SDHub.ImgInfo}-Output-HTML`, class: 'prose' });

    htmlPanel.replaceChildren(imgArea, outputHTML);
    outputPanel.addEventListener('scroll', window.SDHubGalleryImageInfoArrow);

    let rT;
    new ResizeObserver(() => (clearTimeout(rT), rT = setTimeout(window.SDHubGalleryImageInfoArrow, 20))).observe(outputHTML);

    ['drop', 'dragover'].forEach(t =>
      document.addEventListener(t, e => {e.target.closest?.(`#${SDHub.imginfo}-Row`) && (e.preventDefault(), e.stopPropagation());
      })
    );

    SDHubGalleryCreateimgChest();
    SDHubGalleryLoadSettings();

    const arrowObs = new MutationObserver(() => requestAnimationFrame(() => (window.SDHubGalleryUpdateHeight?.(), window.SDHubGalleryPageArrow?.())));
    arrowObs.observe(GalleryTab, { attributes: true, attributeFilter: ['style', 'class'] });
    const hubTab = _('tab_SDHub');
    hubTab && arrowObs.observe(hubTab, { attributes: true, attributeFilter: ['style', 'class'] });

    window.addEventListener('blur', SDHubGalleryContextMenuClose);
  }
}

async function SDHubGalleryNewImage(images) {
  try {
    const gallery = new Map();

    for (const { path, thumb, name } of images) {
      const dedupKey = thumb || path;
      if (SDHubGalleryNewImgSrc.has(dedupKey)) continue;
      SDHubGalleryNewImgSrc.add(dedupKey);
      const ver = thumb && thumb.includes('?') ? thumb.slice(thumb.indexOf('?')) : '';
      new Image().src = ver && !path.includes('?') ? `${path}${ver}` : path;

      const TabWrap = _('SDHub-Gallery-Tab-Wrapper');
      TabWrap?.querySelectorAll(`img[data-image='${path}']`).forEach(el => {
        const box = el.closest('.sdhub-gallery-img-box');
        if (!box) return;
        if (box.closest('#SDHub-Gallery-Favorites-Tab-Container')) {
          el.dataset.ver = ver;
          el.src = thumb;
        } else {
          box.remove();
        }
      });

      const tab = SDHubGalleryTabList.find(t => path.includes(`/${t}/`));
      const whichGallery =
        tab?.startsWith('txt2img') ? 'txt2img_gallery' :
        tab?.startsWith('img2img') ? 'img2img_gallery' :
        tab?.startsWith('extras')  ? 'extras_gallery' :
        '';

      if (!whichGallery) continue;
      if (!gallery.has(whichGallery)) gallery.set(whichGallery, []);
      gallery.get(whichGallery).push({ path, thumb, name });
    }

    for (const [whichGallery, imageObjs] of gallery) {
      await SDHubGalleryGetNewImage(whichGallery, imageObjs);
    }

  } catch (err) {
    console.error('Error fetching new images:', err);
  }
}

async function SDHubGalleryGetNewImage(whichGallery, imagesToAdd = []) {
  const tabMap = new Map();

  for (let { path, thumb, name } of imagesToAdd) {
    const grid = path.includes('grid-'),
    prefix = whichGallery.split('_')[0],
    whichTab = whichGallery === 'extras_gallery' ? 'extras-images' : grid ? `${prefix}-grids` : `${prefix}-images`;

    if (!tabMap.has(whichTab)) tabMap.set(whichTab, []);
    tabMap.get(whichTab).push({ path, thumb, name });
  }

  const tabs = SDHubGalleryTabList,
  tabSorted = [...tabMap.keys()].sort((a, b) => {
    const ai = tabs.indexOf(a), bi = tabs.indexOf(b);
    return (ai === -1 ? Infinity : ai) - (bi === -1 ? Infinity : bi);
  });

  for (const tabName of tabSorted) {
    let loaded = 0;

    const images = tabMap.get(tabName),
    imageBoxes = images.map((d) => {
      const onLoad = () => {
        ++loaded === images.length && SDHubGalleryTabImageCounters();
      };
      return SDHubGalleryImgBoxes(d, onLoad);
    });

    SDHubGalleryTabPages(
      tabName,
      imageBoxes,
      () => !$('.sdhub-gallery-tab-container.active')
    );
  }
}

// image info

async function SDHubGalleryParser() {
  const rawOutput = $(`#${SDHub.ImgInfo}-Geninfo textarea`),
  outputHTML  = _(`${SDHub.ImgInfo}-Output-HTML`);

  let img = $(`#${SDHub.ImgInfo}-img img`);
  if (!img && (window.SDHubGalleryDisplayImageInfo || window.SDHubGallerySendImageInfo)) {
    for (let i = 0; i < 15 && !img; i++) {
      await new Promise(r => setTimeout(r, 40));
      img = $(`#${SDHub.ImgInfo}-img img`);
    }
  }

  if (!img) {
    if (outputHTML) outputHTML.innerHTML = await SharedPlainTextToHTML('SDHubGallery', '');
    return;
  }

  let shown = false;
  const reveal = () => {
    if (shown) return;
    shown = true;
    img.style.opacity = '1';
    setTimeout(() => window.SDHubGalleryDisplayImageInfo?.(), 100);
  };

  img.onclick = img.onauxclick = e => (e.button === 0 || e.button === 1) && (e.preventDefault(), SDHubGalleryDisplayImageViewer('s'));
  img.onload = reveal;
  img.onerror = reveal;

  let output = '';
  try {
    output = await SharedImageParser(img);
  } catch (err) {
    console.error('SD-Hub Gallery Parser Error:', err);
    output = 'Nothing To Read Here';
  }

  if (rawOutput) {
    window.SDHubGalleryRawImageInfo = rawOutput.value = output;
    updateInput(rawOutput);
  }
  setTimeout(() => window.SDHubGallerySendImageInfo?.(), 200);
  if (outputHTML) {
    try {
      outputHTML.innerHTML = await SharedPlainTextToHTML('SDHubGallery', output);
    } catch (err) {
      console.error('SD-Hub Gallery HTML Render Error:', err);
    }
  }
  window.SDHubImg = null;

  if (img.complete && img.naturalWidth > 0) {
    reveal();
  } else {
    setTimeout(reveal, 1000);
  }
}

function SDHubGallerySendButton(id) {
  window.scrollTo({ top: 0, behavior: 'instant' });

  const OutputRaw = window.SDHubGalleryRawImageInfo,

  ADetailer = (id) => {
    const i = `script_${id.replace('_tab', '')}_adetailer_ad_main_accordion-visible-checkbox`,
    cb = _(i);
    if (cb && !cb.checked) cb.click();
  },

  mahiro = (id) => {
    const i = `#${id.replace('_tab', '')}_script_container span`,
    cb = Array.from($$(i)).find(s => s.textContent.trim() === 'Enable Mahiro CFG')?.previousElementSibling;
    if (cb && !cb.checked) cb.click();
  };

  if (['txt2img_tab', 'img2img_tab'].includes(id)) {
    if (OutputRaw?.includes('ADetailer model')) ADetailer(id);
    if (OutputRaw?.includes('mahiro_cfg_enabled: True')) mahiro(id);
  }

  if ($('.gradio-container-4-40-0') && id.includes('extras_tab'))
    setTimeout(() => _('tab_extras-button').click(), 500);

  setTimeout(() => window.SDHubGalleryCloseImageInfo(), 100);
}