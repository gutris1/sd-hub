function SDHubGalleryCreateSetting(SettingButton, Setting) {
  window.SDHubGalleryThumbnailShapeClick = () => {
    const shape = _(`${SDHub.Setting}-Thumbnail-Shape-Input`)?.dataset.selected,
    square = shape === 'square',
    pos = _(`${SDHub.Setting}-Thumbnail-Position`),
    lay = _(`${SDHub.Setting}-Thumbnail-Layout`);

    [pos, lay].forEach((el, i) => {
      const active = !!(i === 0) === square;
      el.classList.toggle(`${SDHub.setting}-active`, active);
      el.classList.toggle(`${SDHub.setting}-disable`, !active);
    });
  };

  const applied = `${SDHub.setting}-applied`,
  tr = (key, fallback) => {
    const val = SDHubGetTranslation(key);
    return val === key ? (fallback ?? key) : val;
  },

  createSelection = ({ id, labelText, labelFallback, titleFallback, options, optionLabels = {}, selected, onChange }) => {
    const i = `${SDHub.Setting}-${id}`,
    inputClass = id.toLowerCase().split('-').slice(-2).join('-'),
    sc = `${SDHub.setting}-selected`,
    c = `sdhub-gallery-selected-${inputClass}`,

    selectionWrapper = SDHubEL('div', { class: `${SDHub.setting}-wrapper-selection` }),
    selection = options.slice(0, 2).map(v => {
      const el = SDHubEL('div', { class: `${SDHub.setting}-selection`, text: tr(v, optionLabels[v]), dataset: { selected: v } });
      if (v === selected) el.classList.add(sc, c);
      selectionWrapper.appendChild(el);
      return el;
    }),

    input = SDHubEL('input', { id: `${i}-Input`, tabindex: -1, class: `${SDHub.setting}-input`, value: selected, dataset: { selected } });

    return SDHubEL('div', {
      id: i,
      class: `${SDHub.setting}-box`,
      title: tr(`${labelText}_title`, titleFallback),
      onclick: (e) => {
        const parent = e.currentTarget;
        if (parent.classList.contains(`${SDHub.setting}-disable`)) return;

        const [a, b] = selection, s = a.classList.contains(sc), nv = s ? b : a;
        [a, b].forEach(l => {
          l.classList.toggle(sc, l === nv);
          l.classList.toggle(c, l === nv);
        });

        input.value = input.dataset.selected = nv.dataset.selected;
        onChange?.(nv.dataset.selected);
      },
      append: [
        SDHubEL('label', { id: `${i}-Label`, class: `${SDHub.setting}-label`, text: tr(labelText, labelFallback) }),
        SDHubEL('div', { id: `${i}-Wrapper`, class: `${SDHub.setting}-wrapper`, append: [selectionWrapper] }),
        input
      ]
    });
  },

  createInputNumber = ({ id, labelText, min, max, defaultValue }) => {
    const i = `${SDHub.Setting}-${id}`, name = id.toLowerCase(),
    last = String(window.SDHubGallerySettings?.[name] ?? defaultValue ?? String(min)),

    input = SDHubEL('input', {
      id: `${i}-Input`,
      type: 'text',
      spellcheck: false,
      tabindex: -1,
      class: `${SDHub.setting}-input-number`,
      maxLength: String(max).length,
      dataset: { lastNumber: last },
      oninput: e => { const el = e.target; el.value = el.value.replace(/[^0-9]/g, ''); },
      onblur: e => {
        const el = e.target, v = el.value, n = parseInt(v, 10), def = el.dataset.lastNumber ?? String(min);
        el.value =
          v === '' ? def
          : isNaN(n) || n < min ? (el.dataset.lastNumber = el.value = String(min))
          : n > max ? (el.dataset.lastNumber = el.value = String(max))
          : (el.dataset.lastNumber = v);
      }
    }),

    wrapperSelection = SDHubEL('div', { class: `${SDHub.setting}-wrapper-selection`, append: [input] }),
    wrapper = SDHubEL('div', { id: `${i}-Wrapper`, class: `${SDHub.setting}-wrapper`, append: [wrapperSelection] }),
    label = SDHubEL('label', { id: `${i}-Label`, class: `${SDHub.setting}-label`, text: SDHubGetTranslation(labelText) });

    return SDHubEL('div', {
      id: i,
      class: `${SDHub.setting}-box`,
      title: SDHubGetTranslation(`${labelText}_title`),
      onclick: () => input.focus(),
      append: [label, wrapper]
    });
  },

  createCheckbox = ({ id, labelText, def = false }) => {
    const i = `${SDHub.Setting}-${id}`,
    name = id.toLowerCase(),

    input = SDHubEL('input', {
      id: `${i}-Input`,
      type: 'checkbox',
      tabindex: -1,
      class: `${SDHub.setting}-checkbox-input`,
      checked: window.SDHubGallerySettings?.[name] ?? def
    }),

    wrapperCheckbox = SDHubEL('div', { class: `${SDHub.setting}-wrapper-checkbox`, append: [input] }),
    wrapper = SDHubEL('div', { id: `${i}-Wrapper`, class: `${SDHub.setting}-wrapper`, append: [wrapperCheckbox] }),
    label = SDHubEL('label', { id: `${i}-Label`, class: `${SDHub.setting}-label`, text: SDHubGetTranslation(labelText) });

    return SDHubEL('div', {
      id: i,
      class: `${SDHub.setting}-box`,
      title: SDHubGetTranslation(`${labelText}_title`),
      onclick: () => input.click(),
      append: [label, wrapper]
    });
  },

  SettingFrame = SDHubEL('div', { id: `${SDHub.Setting}-Frame` }),
  SettingTitle = SDHubEL('span', { id: `${SDHub.Setting}-Title`, html: SDHubGetTranslation('setting_title') }),
  SettingPage1 = SDHubEL('div', { id: `${SDHub.Setting}-Page-1`, class: `${SDHub.setting}-page` }),
  SettingPage2 = SDHubEL('div', { id: `${SDHub.Setting}-Page-2`, class: `${SDHub.setting}-page` }),
  SettingPageWrap = SDHubEL('div', { id: `${SDHub.Setting}-Page-Wrapper`, append: [SettingPage1, SettingPage2] }),
  applyButton = SDHubEL('span', { id: `${SDHub.Setting}-Apply-Button`, text: SDHubGetTranslation('apply') }),
  exitButton = SDHubEL('div', { id: `${SDHub.Setting}-Exit-Button`, html: SDHubSVG.cross(), onclick: killSetting }),
  SettingWrapper = SDHubEL('div', { id: `${SDHub.Setting}-Wrapper`, append: [SettingTitle, SettingPageWrap, applyButton, exitButton] }),

  leftNav = SDHubEL('span', { id: `${SDHub.Setting}-Nav-Left-Button`, class: `${SDHub.setting}-nav-button`, html: SDHubSVG.arrowButton() }),
  rightNav = SDHubEL('span', { id: `${SDHub.Setting}-Nav-Right-Button`, class: `${SDHub.setting}-nav-button`, html: SDHubSVG.arrowButton() }),
  SettingNav = SDHubEL('div', { id: `${SDHub.Setting}-Nav`, append: [leftNav, rightNav] }),

  SettingBox = SDHubEL('div', { id: `${SDHub.Setting}-Box`, append: [SettingFrame, SettingWrapper, SettingNav], oncontextmenu: (e) => e.preventDefault() }),

  pageLimiter = createInputNumber({ id: 'Page-Limiter', labelText: 'images_per_page', min: 10, max: 1000, defaultValue: 10 }),
  galleryView = createSelection({
    id: 'Gallery-View',
    labelText: 'gallery_view',
    labelFallback: 'Gallery View',
    titleFallback: 'Switch between default scrollable gallery box and full-page view',
    options: ['default', 'full_page'],
    optionLabels: { default: 'Default', full_page: 'Full Page' },
    selected: 'default'
  }),
  thumbnailShape = createSelection({ id: 'Thumbnail-Shape', labelText: 'thumbnail_shape', options: ['aspect_ratio', 'square'], selected: 'aspect_ratio', onChange: window.SDHubGalleryThumbnailShapeClick }),
  thumbnailPosition = createSelection({ id: 'Thumbnail-Position', labelText: 'thumbnail_position', options: ['center', 'top'], selected: 'center' }),
  thumbnailLayout = createSelection({ id: 'Thumbnail-Layout', labelText: 'thumbnail_layout', options: ['masonry', 'uniform'], selected: 'masonry' }),
  thumbnailSize = createInputNumber({ id: 'Thumbnail-Size', labelText: 'thumbnail_size', min: 100, max: 512, defaultValue: 100 }),
  showFilename = createCheckbox({ id: 'Show-Filename', labelText: 'show_filename', defaultValue: false }),
  showButtons = createCheckbox({ id: 'Show-Buttons', labelText: 'show_buttons', defaultValue: false }),
  imageInfoLayout = createSelection({ id: 'Image-Info', labelText: 'image_info_layout', options: ['full_width', 'side_by_side'], selected: 'full_width' }),

  deleteSingle = createCheckbox({ id: 'Delete-Single', labelText: 'single_delete_permanent', defaultValue: false }),
  warningSingle = createCheckbox({ id: 'Warning-Delete-Single', labelText: 'single_delete_suppress_warning', defaultValue: false }),
  deleteBatch = createCheckbox({ id: 'Delete-Batch', labelText: 'batch_delete_permanent', defaultValue: false }),
  warningBatch = createCheckbox({ id: 'Warning-Delete-Batch', labelText: 'batch_delete_suppress_warning', defaultValue: false }),
  warningSwitchTab = createCheckbox({ id: 'Warning-Switching-Tab', labelText: 'switch_tab_suppress_warning', defaultValue: false });

  SettingPage1.append(pageLimiter, galleryView, thumbnailShape, thumbnailPosition, thumbnailLayout, thumbnailSize, showFilename, showButtons);
  SettingPage2.append(imageInfoLayout, deleteSingle, warningSingle, deleteBatch, warningBatch, warningSwitchTab);
  Setting.append(SettingBox);

  const applySettings = () => {
    applyButton.onclick = null;
    window.SDHubGalleryAllCheckbox(false, false);
    const GalleryWrap = _('SDHub-Gallery-Wrapper'),
    q = id => _(`${SDHub.Setting}-${id}-Input`),

    pageLimiter = parseInt(q('Page-Limiter').value, 10),
    galleryView = q('Gallery-View').dataset.selected,
    thumbnailShape = q('Thumbnail-Shape').dataset.selected,
    thumbnailPosition = q('Thumbnail-Position').dataset.selected,
    thumbnailLayout = q('Thumbnail-Layout').dataset.selected,
    thumbnailSize = parseInt(q('Thumbnail-Size').value, 10),
    showFilename = q('Show-Filename').checked,
    showButtons = q('Show-Buttons').checked,

    imageInfoLayout = q('Image-Info').dataset.selected,
    deleteSingle = q('Delete-Single').checked,
    warningSingle = q('Warning-Delete-Single').checked,
    deleteBatch = q('Delete-Batch').checked,
    warningBatch = q('Warning-Delete-Batch').checked,
    warningSwitchTab = q('Warning-Switching-Tab').checked;

    window.SDHubGallerySettings = {
      'images-per-page': pageLimiter,
      'gallery-view': galleryView,
      'thumbnail-shape': thumbnailShape,
      'thumbnail-position': thumbnailPosition,
      'thumbnail-layout': thumbnailLayout,
      'thumbnail-size': thumbnailSize,
      'show-filename': showFilename,
      'show-buttons': showButtons,

      'image-info-layout': imageInfoLayout,
      'single-delete-permanent': deleteSingle,
      'single-delete-suppress-warning': warningSingle,
      'batch-delete-permanent': deleteBatch,
      'batch-delete-suppress-warning': warningBatch,
      'switch-tab-suppress-warning': warningSwitchTab
    };

    SDHubGalleryChangeSettings(
      thumbnailShape, thumbnailPosition, thumbnailLayout,
      thumbnailSize, showFilename, showButtons, imageInfoLayout, galleryView
    );

    if (pageLimiter !== SDHubGalleryPageLimit) {
      SDHubGalleryPageLimit = pageLimiter;
      typeof SDHubGalleryClearSearch === 'function' && SDHubGalleryClearSearch(false);

      const TabRow = _('SDHub-Gallery-Tab-Button-Row');
      TabRow.classList.remove(SDHub.style);
      typeof SDHubGalleryToggleSearchBar === 'function' && SDHubGalleryToggleSearchBar(false);
      TabRow.querySelectorAll('.sdhub-gallery-tab-button').forEach(btn => {
        btn.style.display = '';
        btn.classList.remove('selected');
      });

      GalleryWrap.querySelectorAll('.sdhub-gallery-tab-container').forEach(con => {
        con.style.display = '';
        con.classList.remove('active');
        con.querySelectorAll(`.${SDHub.page}s`)?.forEach(p => p.remove());
      });

      setTimeout(() => SDHubGalleryInitial(), 100);
    }

    fetch(`${SDHub.GalleryBase}-save-setting`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(window.SDHubGallerySettings)
    }).then(res => {
      if (!res.ok) throw new Error('Failed to save setting');
    }).catch(console.error);

    SettingFrame.classList.add(applied);
    setTimeout(() => SettingFrame.classList.remove(applied), 600);
    setTimeout(() => applyButton.onclick = applySettings, 700);
    animBox();
  };

  let navON = `${SDHub.setting}-nav-on`, navRot = `${SDHub.setting}-nav-rotate`,
  navLocked = false;

  const nav = () => {
    if (navLocked) return;
    navLocked = true;

    const open = !SettingPageWrap.classList.contains(SDHub.style);

    SettingPageWrap.classList.toggle(SDHub.style, open);
    leftNav.classList.toggle(navRot, open);
    rightNav.classList.toggle(navRot, open);

    setTimeout(() => navLocked = false, 800);
  };

  leftNav.onclick = rightNav.onclick = nav;

  SettingButton.onclick = () => {
    document.body.classList.add(SDHub.noScroll);
    SettingButton.style.transform = 'rotate(-360deg)';

    Setting.style.display = 'flex';
    Setting.focus();

    SDHubGalleryApplySettings();
    SDHubGalleryContextMenuClose();

    requestAnimationFrame(() => requestAnimationFrame(() => {
      [Setting, SettingBox].forEach(l => l.classList.add(SDHub.style));
      [leftNav, rightNav].forEach(nav => nav.classList.add(navON));
    }));

    setTimeout(() => {
      Setting.onkeydown = (e) => {
        switch (e.key) {
          case 'Escape': return (e.preventDefault(), e.stopPropagation(), killSetting());
          case 'Enter': return applyButton.click();
          case 'ArrowLeft': return leftNav.click();
          case 'ArrowRight': return rightNav.click();
        }
      };
    }, 300);
  };

  Setting.addEventListener('contextmenu', (e) => e.preventDefault());
  applyButton.onclick = applySettings;

  function killSetting() {
    document.body.classList.remove(SDHub.noScroll);
    Setting.onkeydown = null;
    [rightNav, leftNav].forEach(nav => nav.classList.remove(navON, navRot));
    [Setting, SettingBox].forEach(l => l.classList.remove(SDHub.style));
    SettingButton.style.transform = '';
    setTimeout(() => (Setting.style.display = '', SettingPageWrap.classList.remove(SDHub.style), window.SDHubGalleryUpdateHeight?.(), window.SDHubGalleryPageArrow?.()), 200);
  }

  function animBox() {
    SettingPageWrap.style.pointerEvents = 'none';

    const wrap = SettingPageWrap.classList.contains(SDHub.style) ? SettingPage2 : SettingPage1,
    boxes = wrap.querySelectorAll('.sdhub-gallery-setting-box');
    boxes.forEach(box => box.classList.add(applied));

    boxes.forEach((box, index) => {
      setTimeout(() => {
        if (index > 0) boxes[index - 1].classList.remove(SDHub.style);
        box.classList.add(SDHub.style);
      }, index * 150);
    });

    setTimeout(() => {
      boxes[boxes.length - 1].classList.remove(SDHub.style);
    }, boxes.length * 150);

    setTimeout(() => {
      boxes.forEach(box => box.classList.remove(applied));
      SettingPageWrap.style.pointerEvents = '';
    }, boxes.length * 150 + 300);
  }
}

async function SDHubGalleryLoadSettings() {
  const v = await (await fetch(`${SDHub.GalleryBase}-load-setting`)).json(),

  keys = [
    'images-per-page', 'gallery-view', 'thumbnail-shape', 'thumbnail-position', 'thumbnail-layout',
    'thumbnail-size', 'show-filename', 'show-buttons', 'image-info-layout',
    'single-delete-permanent', 'single-delete-suppress-warning',
    'batch-delete-permanent', 'batch-delete-suppress-warning',
    'switch-tab-suppress-warning'
  ],

  bool = new Set([
    'single-delete-permanent', 'single-delete-suppress-warning',
    'batch-delete-permanent', 'batch-delete-suppress-warning',
    'switch-tab-suppress-warning'
  ]),

  settings = Object.fromEntries(keys.map(k => {
    const f = bool.has(k) ? false : k === 'gallery-view' ? 'default' : v[k];
    return [k, v[k] !== undefined ? v[k] : f];
  }));

  window.SDHubGallerySettings = settings;

  SDHubGalleryPageLimit = parseInt(settings['images-per-page'], 10);

  SDHubGalleryChangeSettings(
    settings['thumbnail-shape'], settings['thumbnail-position'], settings['thumbnail-layout'],
    parseInt(settings['thumbnail-size'], 10),
    settings['show-filename'], settings['show-buttons'], settings['image-info-layout'],
    settings['gallery-view']
  );

  ['Page-Limiter', 'Thumbnail-Size'].forEach(id => {
    const input = _(`${SDHub.Setting}-${id}-Input`);
    if (input) input.dataset.lastNumber = settings[input.id.includes('Page') ? 'images-per-page' : 'thumbnail-size'];
  });

  SDHubGalleryApplySettings();
  SDHubGalleryInitial();
}

function SDHubGalleryApplySettings() {
  const v = window.SDHubGallerySettings,
  q = id => _(`${SDHub.Setting}-${id}-Input`),

  pageLimiter = q('Page-Limiter'),
  thumbnailSize = q('Thumbnail-Size'),
  showFilename = q('Show-Filename'),
  showButtons = q('Show-Buttons'),

  deleteSingle = q('Delete-Single'),
  warningSingle = q('Warning-Delete-Single'),
  deleteBatch = q('Delete-Batch'),
  warningBatch = q('Warning-Delete-Batch'),
  warningSwitchTab = q('Warning-Switching-Tab');

  pageLimiter.value = pageLimiter.dataset.lastNumber = v['images-per-page'];
  thumbnailSize.value = thumbnailSize.dataset.lastNumber = v['thumbnail-size'];
  showFilename.checked = v['show-filename'];
  showButtons.checked = v['show-buttons'];

  deleteSingle.checked = v['single-delete-permanent'] ?? false;
  warningSingle.checked = v['single-delete-suppress-warning'] ?? false;
  deleteBatch.checked = v['batch-delete-permanent'] ?? false;
  warningBatch.checked = v['batch-delete-suppress-warning'] ?? false;
  warningSwitchTab.checked = v['switch-tab-suppress-warning'] ?? false;

  const settingList = {
    [`${SDHub.Setting}-Gallery-View`]: v['gallery-view'] ?? 'default',
    [`${SDHub.Setting}-Thumbnail-Shape`]: v['thumbnail-shape'],
    [`${SDHub.Setting}-Thumbnail-Position`]: v['thumbnail-position'],
    [`${SDHub.Setting}-Thumbnail-Layout`]: v['thumbnail-layout'],
    [`${SDHub.Setting}-Image-Info`]: v['image-info-layout'],
  };

  for (const [id, v] of Object.entries(settingList)) {
    const input = _(`${id}-Input`),
    wrapper = _(`${id}-Wrapper`),
    clas = id.toLowerCase().split('-').slice(-2).join('-');

    if (input) input.value = input.dataset.selected = v;

    if (wrapper) {
      wrapper.querySelectorAll(`.${SDHub.setting}-selection`).forEach(el => {
        const selected = el.dataset.selected === v;
        el.classList.toggle(`sdhub-gallery-selected-${clas}`, selected);
        el.classList.toggle(`${SDHub.setting}-selected`, selected);
      });
    }
  }

  setTimeout(() => window.SDHubGalleryThumbnailShapeClick(), 0);
}

function SDHubGalleryChangeSettings(thumbnailShape, thumbnailPosition, thumbnailLayout, thumbnailSize, showFilename, showButtons, imageInfoLayout, galleryView = 'default') {
  const imgInfoRow = _(`${SDHub.ImgInfo}-Row`),
  GalleryWrap = _('SDHub-Gallery-Wrapper'),
  wasFull = GalleryWrap?.classList.contains('sdhub-gallery-full-page'),
  isFull = galleryView === 'full_page';

  GalleryWrap?.classList.toggle('sdhub-gallery-full-page', isFull);
  if (wasFull && !isFull && window.scrollY > 0) {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }
  if (!isFull) {
    requestAnimationFrame(() => window.SDHubGalleryUpdateHeight?.());
  }
  const add = (id, css) => {
    _(id)?.remove();
    const style = Object.assign(document.createElement('style'), { id, textContent: css });
    document.body.appendChild(style);
  },

  remove = id => _(id)?.remove(),

  square = 'SDHub-Gallery-Thumbnail-Shape-Square',
  uniform = 'SDHub-Gallery-Thumbnail-Layout-Uniform',
  thumbPos = `SDHub-Gallery-Thumbnail-Position-${thumbnailPosition}`;
  $$(`style[id^="SDHub-Gallery-Thumbnail-Position-"]`).forEach(el => el.id !== thumbPos && el.remove());

  if (thumbnailShape === 'square') {
    add(square, `
      #SDHub-Gallery-Tab .sdhub-gallery-img {
        height: var(--sdhub-gallery-img-size) !important;
        width: var(--sdhub-gallery-img-size) !important;
        object-fit: cover !important;
      }
    `);
    add(thumbPos, `
      #SDHub-Gallery-Tab .sdhub-gallery-img {
        object-position: ${thumbnailPosition.toLowerCase()} !important;
      }
    `);
    remove(uniform);
  } else {
    remove(square);
    thumbnailLayout === 'uniform'
      ? add(uniform, `
          .sdhub-gallery-img-box {
            height: var(--sdhub-gallery-img-size) !important;
            width: var(--sdhub-gallery-img-size) !important;
            flex-basis: unset !important;
          }
        `)
      : remove(uniform);
    $$(`style[id^="SDHub-Gallery-Thumbnail-Position-"]`).forEach(el => el.remove());
  }

  if (thumbnailSize) {
    add('SDHub-Gallery-Thumbnail-Size-Changed', `
      :root {
        --sdhub-gallery-img-size: ${parseInt(thumbnailSize, 10)}px !important;
      }
    `);
  }

  showFilename
    ? add('SDHub-Gallery-Show-Filename-ON', `
        #SDHub-Gallery-Tab .sdhub-gallery-img-name {
          color: var(--body-text-color);
          box-shadow: var(--sdhub-gallery-img-name-shadow);
          background: var(--sdhub-gallery-img-name-background);
          opacity: 1 !important;
          transform: unset !important;
        }
      `)
    : remove('SDHub-Gallery-Show-Filename-ON');

  showButtons
    ? add('SDHub-Gallery-Show-Buttons-ON', `
        .sdhub-gallery-img-btn {
          color: var(--primary-400);
          background: var(--input-background-fill-hover);
          opacity: 1 !important;
          transform: unset !important;
        }
      `)
    : remove('SDHub-Gallery-Show-Buttons-ON');

  imgInfoRow?.classList.toggle('sdhub-imginfo-side-by-side', imageInfoLayout === 'side_by_side');
  setTimeout(() => (window.SDHubGalleryUpdateHeight?.(), window.SDHubGalleryPageArrow?.(), window.SDHubGalleryThumbnailShapeClick?.()), 0);
}

function SDHubGalleryRePages(targetTab = null) {
  const t = targetTab || $('.sdhub-gallery-tab-container.active'); if (!t) return;
  const isActive = t.classList.contains('active');
  const parent = t?.parentElement, w = t.querySelector(`.${SDHub.page}-wrapper`); if (!w) return;
  const p = [...w.querySelectorAll(`.${SDHub.page}s`)].sort((a, b) => a.dataset.page - b.dataset.page);

  for (let i = 0; i < p.length - 1; i++) {
    let c = p[i], next = p[i + 1];
    while (c.children.length < SDHubGalleryPageLimit && next.children.length) c.prepend(next.lastElementChild);
  }

  for (let i = p.length - 1; i >= 0; i--) { if (!p[i].children.length) p[i].remove(); }

  const selected = w.querySelector(`.${SDHub.page}s.selected-page`);
  if (!selected) {
    const lastPage = w.querySelector(`.${SDHub.page}s:last-child`);
    if (lastPage) (lastPage.classList.add('selected-page'), requestAnimationFrame(() => lastPage.style.opacity = '1'));
  }

  const hide = () => {
    _('SDHub-Gallery-Tab-Button-Row').classList.remove(SDHub.style);
    typeof SDHubGalleryToggleSearchBar === 'function' && SDHubGalleryToggleSearchBar(false);
    typeof SDHubGalleryClearSearch === 'function' && SDHubGalleryClearSearch(false);
  }

  const page = w.querySelectorAll(`.${SDHub.page}s`).length;

  if (!page) {
    const Id = t.id, v = Id.match(/^SDHub-Gallery-(.+)-Tab-Container$/); if (!v) return;

    const name = v[1], TabCon = _(Id), TabButton = _(`SDHub-Gallery-${name}-Tab-Button`);
    TabButton && (TabButton.classList.remove('selected'), TabButton.style.display = '');
    TabCon && (TabCon.classList.remove('active'), TabCon.style.display = '');

    if (name === 'Search' && typeof SDHubGalleryClearSearch === 'function') {
      SDHubGalleryClearSearch(false);
    }

    typeof SDHubGallerySyncSearchScopes === 'function' && SDHubGallerySyncSearchScopes();

    if (!isActive) return;

    const allpages = parent.querySelectorAll(`.${SDHub.page}s`); if (!allpages.length) return hide();
    const nextTabCon = allpages[0].closest('.sdhub-gallery-tab-container'); if (!nextTabCon) return;
    const nextId = nextTabCon.id.match(/^SDHub-Gallery-(.+)-Tab-Container$/); if (!nextId) return;
    const nextname = nextId[1], nextTabButton = _(`SDHub-Gallery-${nextname}-Tab-Button`);

    nextTabButton && (nextTabButton.classList.add('selected'), nextTabButton.style.display = 'flex');
    nextTabCon && (nextTabCon.classList.add('active'), nextTabCon.style.display = 'flex');

  } else {
    const pages = [...w.querySelectorAll(`.${SDHub.page}s`)],
    pageIndex = pages.findIndex(p => p.classList.contains('selected-page')),
    nav = t.querySelector(`.${SDHub.page}-nav`),
    right = nav?.querySelector(`.${SDHub.page}-right-button`),
    left = nav?.querySelector(`.${SDHub.page}-left-button`),
    indi = nav?.querySelector(`.${SDHub.page}-indicator`);
    if (indi && pageIndex >= 0) indi.textContent = `${pageIndex + 1} / ${pages.length}`;
    if (pageIndex >= 0) {
      right?.classList.toggle('btn-on', pageIndex > 0);
      left?.classList.toggle('btn-on', pageIndex < pages.length - 1);
    }
  }

  setTimeout(() => window.SDHubGalleryPageArrow(), 0);
}