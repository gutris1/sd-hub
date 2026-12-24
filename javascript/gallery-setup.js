function SDHubGalleryDOMLoaded() {
  document.body.append(
    SDHubEL('link', {
      rel: 'stylesheet',
      property: 'stylesheet',
      href: `${window.SDHubFilePath}styleGallery.css?${(Date.now() / 1000).toFixed(6)}`
    })
  );

  const SDHubGallery = SDHubEL('div', { id: 'SDHubGallery', style: { display: 'none' } }),

  Setting = SDHubEL('div', { id: `${SDHub.Setting}`, tabindex: 0 }),
  SettingButton = SDHubEL('div', {
    id: `${SDHub.Setting}-Button`, class: 'sdhub-gallery-ex-button', html: SDHubSVG.gear(), title: SDHubGetTranslation('setting_title')
  }),
  RefreshButton = SDHubEL('div', {
    id: 'SDHub-Gallery-Refresh-Button',
    class: 'sdhub-gallery-ex-button',
    html: SDHubSVG.refresh(),
    title: 'Refresh Gallery',
    onclick: () => SDHubGalleryRefresh()
  }),
  SearchToggleButton = SDHubEL('div', {
    id: 'SDHub-Gallery-Search-Toggle-Button',
    class: 'sdhub-gallery-ex-button',
    html: SDHubSVG.search(),
    title: 'Prompt Search',
    onclick: () => SDHubGalleryToggleSearchBar()
  }),

  TabRow = SDHubEL('div', { id: 'SDHub-Gallery-Tab-Button-Row', append: [SearchToggleButton, RefreshButton, SettingButton] }),
  TabLayer = SDHubEL('div', { id: 'SDHub-Gallery-Tab-Layer' }),
  TabWrap = SDHubEL('div', { id: 'SDHub-Gallery-Tab-Wrapper' }),
  GalleryWrap = SDHubEL('div', { id: 'SDHub-Gallery-Wrapper', append: TabWrap });

  const createTabElements = (tabName, btnTitle, extraBtnClass = '') => {
    const TabBtn = SDHubEL('button', {
      id: `SDHub-Gallery-${tabName}-Tab-Button`,
      class: ['lg', 'primary', 'gradio-button', 'svelte-cmf5ev', 'sdhub-gallery-tab-button', extraBtnClass].filter(Boolean),
      text: btnTitle, onclick: () => SDHubGallerySwitchTab(tabName)
    }),

    pageWrapper = SDHubEL('div', { class: `${SDHub.page}-wrapper` }),
    TabCon = SDHubEL('div', { id: `SDHub-Gallery-${tabName}-Tab-Container`, class: 'sdhub-gallery-tab-container', append: pageWrapper }),

    navClick = (c) => {
      const btn = TabCon.querySelector(c);
      if (!btn) return;
      requestAnimationFrame(() => {
        btn.style.transform = 'scale(1.25)'; btn.style.filter = 'var(--sdhub-gallery-flash-nav-button)';
        setTimeout(() => (btn.style.transform = btn.style.filter = ''), 300);
      });
    },

    rightNavButton = SDHubEL('span', {
      class: [`${SDHub.page}-right-button`, `${SDHub.page}-nav-button`], html: SDHubSVG.rightArrow(),
      onclick: () => (navClick(`.${SDHub.page}-right-button.btn-on`), SDHubGallerySwitchPage(tabName, 'right'))
    }),

    leftNavButton = SDHubEL('span', {
      class: [`${SDHub.page}-left-button`, `${SDHub.page}-nav-button`], html: SDHubSVG.leftArrow(),
      onclick: () => (navClick(`.${SDHub.page}-left-button.btn-on`), SDHubGallerySwitchPage(tabName, 'left'))
    }),

    pageIndicator = SDHubEL('span', { class: `${SDHub.page}-indicator`, text: '1 / 1' }),
    imgCounter = SDHubEL('div', { class: 'sdhub-gallery-tab-image-counter' }),
    pageNav = SDHubEL('div', { class: `${SDHub.page}-nav`, append: [leftNavButton, pageIndicator, rightNavButton, imgCounter] });

    TabCon.append(pageNav);
    TabRow.append(TabBtn);
    TabWrap.append(TabCon);
    SDHubGalleryTabEvents(TabCon);
  };

  SDHubGalleryTabList.forEach(tabName => {
    let btnTitle = tabName.includes('-grids') ? tabName : tabName === 'Favorites' ? tabName  : tabName.split('-')[0].toLowerCase();
    createTabElements(tabName, btnTitle);
  });

  createTabElements('Search', 'Search', 'sdhub-gallery-search-tab-button');

  const img = SDHubEL('img', { class: 'sdhub-gallery-img', src: 'https://huggingface.co/gutris1/webui/resolve/main/misc/card-no-preview.png' }),
  favBtn = SDHubEL('span', { class: ['sdhub-gallery-img-btn-fav', 'sdhub-gallery-img-btn'], html: SDHubSVG.favButton() }),
  checkBtn = SDHubEL('span', { class: ['sdhub-gallery-img-btn-checkbox', 'sdhub-gallery-img-btn'], html: SDHubSVG.imageCheck() }),
  viewerBtn = SDHubEL('span', { class: ['sdhub-gallery-img-btn-imageviewer', 'sdhub-gallery-img-btn'], html: SDHubSVG.imageButton() }),

  imgName = SDHubEL('div', { class: 'sdhub-gallery-img-name' }),
  imgFrame = SDHubEL('div', { class: 'sdhub-gallery-img-frame' }),
  imgWrap = SDHubEL('div', { class: 'sdhub-gallery-img-wrapper', append: [img, favBtn, checkBtn, viewerBtn, imgName, imgFrame] }),

  imgBor = SDHubEL('span', { class: 'sdhub-gallery-img-border' }),
  imgCon = SDHubEL('div', { class: 'sdhub-gallery-img-container', append: [imgWrap, imgBor] }),
  imgBox = SDHubEL('div', { id: 'SDHub-Gallery-imgBox', class: 'sdhub-gallery-img-box', append: imgCon }),

  ImageInfoArrow = SDHubEL('div', { id: `${SDHub.ImgInfo}-Arrow-Button`, html: SDHubSVG.arrowButton() }),
  pageArrow = SDHubEL('div', { id: 'SDHub-Gallery-Page-Arrow-Button', class: 'sdhub-gallery-arrow-scroll', html: SDHubSVG.arrowButton() }),
  pageArrowWrap = SDHubEL('div', { id: 'SDHub-Gallery-Page-Arrow-Wrapper', class: 'sdhub-gallery-arrow-wrapper', append: pageArrow }),

  viewerBtnSVG = viewerBtn.querySelector('svg');
  viewerBtnSVG && viewerBtnSVG.classList.remove('sdhub-gallery-cm-svg');

  TabRow.prepend(SDHubGalleryCreateSearchBar());
  GalleryWrap.prepend(TabRow);
  GalleryWrap.append(pageArrowWrap, SDHubGalleryCreateBatchBox(), TabLayer);

  SDHubGallery.append(
    SDHubGalleryCreateLightBox(),
    SDHubGalleryCreateContextMenu(),
    SDHubGalleryCreateInfoBox(),
    Setting, GalleryWrap, imgBox, ImageInfoArrow
  );

  document.body.append(SDHubGallery);
  SDHubGalleryCreateSetting(SettingButton, Setting);

  document.addEventListener('keydown', (e) => {
    const C = id => _(id)?.style.display === 'block';
    if (!C('tab_SDHub') || !C('SDHub-Gallery-Tab')) return;

    const imginfoRow = _(`${SDHub.ImgInfo}-Row`),
    infoCon = _('SDHub-Gallery-Info-Container');

    if (['ArrowLeft', 'ArrowRight'].includes(e.key)) {
      const activeTag = document.activeElement?.tagName;
      if (activeTag === 'INPUT' || activeTag === 'TEXTAREA' || document.activeElement?.isContentEditable) return;

      const i = imginfoRow?.style.display === 'flex', s = Setting?.style.display === 'flex', n = infoCon?.style.display === 'flex';
      if (i || SDHubGalleryImageViewer || s || n) return;

      const nav = $(`.sdhub-gallery-tab-container.active > .${SDHub.page}-nav`),
      btn = nav?.querySelector(e.key === 'ArrowRight' ? `.${SDHub.page}-right-button.btn-on` : `.${SDHub.page}-left-button.btn-on`);
      btn?.click();
    }
  });

  SDHubGalleryPageArrowEV(pageArrowWrap);
  SDHubGalleryImageInfoArrowEV(ImageInfoArrow);
  SDHubGalleryWS();
  window.addEventListener('resize', SDHubGalleryUpdateHeight);
}

const SDHubGalleryIsFullPage = () => Boolean(_('SDHub-Gallery-Wrapper')?.classList.contains('sdhub-gallery-full-page'));

function SDHubGalleryUpdateHeight() {
  if (SDHubGalleryIsFullPage()) return;
  const wrap = _('SDHub-Gallery-Wrapper'), tab = _('SDHub-Gallery-Tab');
  if (!wrap || !tab || getComputedStyle(tab).display === 'none') return;

  const rect = wrap.getBoundingClientRect();
  if (rect.width === 0 && rect.height === 0) return;

  const con = $('.gradio-container'),
  pB = con ? (parseFloat(getComputedStyle(con).paddingBottom) || 0) : 0,
  wT = Math.max(0, Math.min(rect.top, window.innerHeight - 200)),
  v = Math.max(120, Math.floor(window.innerHeight - pB - wT - 80)),
  next = `${v}px`;

  if (document.documentElement.style.getPropertyValue('--sdhub-gallery-max-height') !== next) {
    document.documentElement.style.setProperty('--sdhub-gallery-max-height', next);
  }
}

function SDHubGalleryPageArrowEV(arrow) {
  let svg = arrow.querySelector('svg'), locked = false, checkTimer = null, unlockTimer = null;

  const wrapper = (Tab) => Tab?.querySelector(`.${SDHub.page}-wrapper`),

  getPageScroller = () => {
    let el = _('SDHub-Gallery-Wrapper')?.parentElement;
    while (el && el !== document.body && el !== document.documentElement) {
      const ov = getComputedStyle(el).overflowY;
      if ((ov === 'auto' || ov === 'scroll' || ov === 'overlay') && el.scrollHeight > el.clientHeight + 10) {
        return el;
      }
      el = el.parentElement;
    }
    return null;
  },

  metrics = (wrap) => {
    if (!SDHubGalleryIsFullPage()) {
      return {
        sc: wrap,
        sT: wrap.scrollTop,
        sH: wrap.scrollHeight,
        cH: wrap.clientHeight,
        full: false
      };
    }
    const sc = getPageScroller();
    if (sc) {
      return { sc, sT: sc.scrollTop, sH: sc.scrollHeight, cH: sc.clientHeight, full: true };
    }
    const doc = document.scrollingElement || document.documentElement;
    return {
      sc: null,
      sT: window.scrollY || doc.scrollTop || 0,
      sH: Math.max(doc.scrollHeight, document.body?.scrollHeight || 0),
      cH: window.innerHeight || doc.clientHeight || 0,
      full: true
    };
  },

  isGalleryVisible = () => {
    const tab = _('SDHub-Gallery-Tab'), wrap = _('SDHub-Gallery-Wrapper');
    if (!tab || !wrap || getComputedStyle(tab).display === 'none') return false;
    const rect = wrap.getBoundingClientRect();
    return rect.width > 0 || rect.height > 0;
  },

  unlock = () => {
    clearInterval(checkTimer);
    clearTimeout(unlockTimer);
    checkTimer = unlockTimer = null;
    if (locked) {
      locked = false;
      window.SDHubGalleryPageArrow();
    }
  };

  window.SDHubGalleryPageArrow = () => {
    const GalleryWrap = _('SDHub-Gallery-Wrapper'),
    Tab = GalleryWrap?.querySelector('.sdhub-gallery-tab-container.active'),
    page = Tab?.querySelector(`.${SDHub.page}s.selected-page`),
    wrap = wrapper(Tab);

    if (!isGalleryVisible() || !page || !wrap) {
      arrow.classList.remove(SDHub.style);
      return;
    }
    if (locked) return;

    const { sT, sH, cH, full } = metrics(wrap),
    scrollable = full ? sH > cH + 10 : sH > cH + 1,
    toTop = scrollable && (full ? (sT + cH >= sH - 20 || sT > (sH - cH) / 2) : sT + cH >= sH - 5);

    arrow.classList.toggle(SDHub.style, scrollable);
    svg.style.transform = scrollable ? (toTop ? 'rotate(180deg)' : 'rotate(0deg)') : '';
    arrow.title = toTop ? 'Back to top' : 'Scroll to bottom';
  };

  arrow.onclick = () => {
    const GalleryWrap = _('SDHub-Gallery-Wrapper'),
    Tab = GalleryWrap?.querySelector('.sdhub-gallery-tab-container.active'),
    page = Tab?.querySelector(`.${SDHub.page}s.selected-page`),
    wrap = wrapper(Tab);

    if (!isGalleryVisible() || !page || !wrap) return;

    clearInterval(checkTimer);
    clearTimeout(unlockTimer);
    locked = true;

    const { sc, sT, sH, cH, full } = metrics(wrap),
    goTop = full ? (sT + cH >= sH - 20 || sT > (sH - cH) / 2) : sT + cH >= sH - 5,
    targetTop = goTop ? 0 : sH;

    svg.style.transform = goTop ? 'rotate(0deg)' : 'rotate(180deg)';
    arrow.title = goTop ? 'Scroll to bottom' : 'Back to top';
    (sc || window).scrollTo({ top: targetTop, behavior: 'smooth' });

    unlockTimer = setTimeout(unlock, 1500);
    setTimeout(() => {
      if (!locked) return;
      checkTimer = setInterval(() => {
        const m = metrics(wrap),
        reached = goTop ? m.sT <= 5 : m.sT + m.cH >= m.sH - (m.full ? 10 : 5);
        if (reached) unlock();
      }, 50);
    }, 100);
  };

  window.addEventListener('wheel', unlock, { passive: true });
  window.addEventListener('touchstart', unlock, { passive: true });
  window.addEventListener('scroll', () => requestAnimationFrame(window.SDHubGalleryPageArrow), { passive: true });
  document.addEventListener('scroll', () => requestAnimationFrame(window.SDHubGalleryPageArrow), { passive: true, capture: true });
  window.addEventListener('resize', () => requestAnimationFrame(window.SDHubGalleryPageArrow));

  if (typeof ResizeObserver !== 'undefined') {
    const wrap = _('SDHub-Gallery-Wrapper');
    if (wrap) new ResizeObserver(() => requestAnimationFrame(() => (SDHubGalleryUpdateHeight(), window.SDHubGalleryPageArrow()))).observe(wrap);
  }
}

function SDHubGalleryImageInfoArrowEV(arrow) {
  let locked = false;

  const panel = () => _(`${SDHub.ImgInfo}-Output-Panel`);

  arrow.onclick = () => {
    if (locked) return;

    locked = true;
    arrow.classList.remove(SDHub.style);

    const p = panel();
    p.scrollTo({ top: p.scrollHeight, behavior: 'smooth' });

    const check = () => p.scrollTop + p.clientHeight >= p.scrollHeight - 5
      ? (locked = false, window.SDHubGalleryImageInfoArrow())
      : requestAnimationFrame(check);

    requestAnimationFrame(check);
  };

  window.SDHubGalleryImageInfoArrow = () => {
    if (locked) return;

    const row = _(`${SDHub.ImgInfo}-Row`), p = panel();
    if (getComputedStyle(row).display !== 'flex') return arrow.classList.remove(SDHub.style);

    const { scrollTop: sT, scrollHeight: sH, clientHeight: cH } = p, o = sH > cH + 1, b = sT + cH >= sH - 5;
    arrow.classList.toggle(SDHub.style, o && !b);
  };

  window.addEventListener('resize', window.SDHubGalleryImageInfoArrow);
}

function SDHubGalleryCreateImagePages(wrapper, imageBoxes) {
  let existingPages = wrapper.querySelectorAll(`.${SDHub.page}s`),
  totalPages = existingPages.length,
  page = existingPages[totalPages - 1],
  imagesInLastPage = page ? page.querySelectorAll('.sdhub-gallery-img-box').length : 0;

  for (const imgBox of imageBoxes) {
    if (!page || imagesInLastPage >= SDHubGalleryPageLimit) {
      page = SDHubEL('div', { class: `${SDHub.page}s` });
      page.dataset.page = totalPages++;
      wrapper.append(page);
      imagesInLastPage = 0;
    }

    page.prepend(imgBox);
    imagesInLastPage++;
  }

  if (totalPages === 1) (page.classList.add('selected-page'), page.style.opacity = '1');

  return totalPages;
}

function SDHubGalleryCreateContextMenu() {
  const cm = `
    <ul class='sdhub-gallery-cm-ul'>
      <li data-menu='open'>
        <span>${SDHubSVG.openInNewTab()} ${SDHubGetTranslation('open_new_tab')}</span>
      </li>
      <li data-menu='download'>
        <span>${SDHubSVG.download()} ${SDHubGetTranslation('download')}</span>
      </li>
      <li data-menu='copy'>
        <span>${SDHubSVG.copy()} ${SDHubGetTranslation('copy')}</span>
      </li>
      <li data-menu='info'>
        <span>${SDHubSVG.imageInfo()} ${SDHubGetTranslation('image_info')}</span>
      </li>
      <li data-menu='viewer'>
        <span>${SDHubSVG.imageButton()} ${SDHubGetTranslation('image_viewer')}</span>
      </li>
      <span class='sdhub-gallery-cm-line'></span>
      <li id='SDHub-Gallery-Context-Select' data-menu='select'>
        <span>${SDHubSVG.imageCheck()} ${SDHubGetTranslation('select_image')}</span>
      </li>
      <li id='SDHub-Gallery-Context-Unselect' data-menu='unselect'>
        <span>${SDHubSVG.imageUncheck()} ${SDHubGetTranslation('unselect_image')}</span>
      </li>
      <li class='sdhub-gallery-cm-sendto'>
        <span>${SDHubSVG.menuButton()} ${SDHubGetTranslation('send_to')} ${SDHubSVG.subMenuArrow('sdhub-gallery-cm-svg submenu-arrow')}</span>
      </li>
      <span class='sdhub-gallery-cm-line'></span>
      <li data-menu='delete'>
        <span>${SDHubSVG.delete()} ${SDHubGetTranslation('delete')}</span>
      </li>
    </ul>
    <div id='SDHub-Gallery-ContextMenu-SubMenu-SendTo' class='sdhub-gallery-cm-menu sdhub-gallery-cm-submenu'>
      <ul class='sdhub-gallery-cm-ul'>
        <li data-submenu='txt2img'>txt2img</li>
        <li data-submenu='img2img'>img2img</li>
        <li data-submenu='extras'>extras</li>
        <li data-submenu='inpaint'>inpaint</li>
        <li data-submenu='uploader'>${SDHubGetTranslation('uploader')}</li>
      </ul>
    </div>
  `,

  GalleryCM = SDHubEL('div', {  id: 'SDHub-Gallery-ContextMenu', class: 'sdhub-gallery-cm-menu', html: cm });

  GalleryCM.addEventListener('click', e => {
    const li = e.target.closest('li');
    if (!li || !GalleryCM.contains(li)) return;

    if (li.dataset.menu) {
      SDHubGalleryContextMenuButton(li.dataset.menu);
    } else if (li.dataset.submenu) {
      SDHubGallerySendImage(li.dataset.submenu);
    }

    SDHubGalleryContextMenuClose();
  });

  document.addEventListener('wheel', (e) => {
    GalleryCM.classList.contains(SDHub.style) ? (GalleryCM.contains(e.target)
      ? e.preventDefault()
      : SDHubGalleryContextMenuClose())
      : null;
  }, { passive: false });

  document.addEventListener('click', (e) => {
    if (!e.isTrusted) return;
    if (GalleryCM.classList.contains(SDHub.style) && !GalleryCM.contains(e.target)) SDHubGalleryContextMenuClose();
  });

  document.addEventListener('contextmenu', (e) => {
    if (GalleryCM?.contains(e.target)) e.preventDefault();
  });

  return GalleryCM;
}

function SDHubGalleryCreateLightBox() {
  const nextBtn = SDHubEL('span', {
    id: `${SDHub.ImgViewer}-Next-Button`, class: 'sdhub-gallery-img-viewer-button', html: SDHubSVG.rightArrow(),
    onclick: (e) => (e.stopPropagation(), SDHubGalleryNextImage())
  }),

  prevBtn = SDHubEL('span', {
    id: `${SDHub.ImgViewer}-Prev-Button`, class: 'sdhub-gallery-img-viewer-button', html: SDHubSVG.leftArrow(),
    onclick: (e) => (e.stopPropagation(), SDHubGalleryPrevImage())
  }),

  exitBtn = SDHubEL('span', {
    id: `${SDHub.ImgViewer}-Exit-Button`, class: 'sdhub-gallery-img-viewer-button', html: SDHubSVG.cross(),
    onclick: (e) => (e.stopPropagation(), window.SDHubGalleryImageViewerExit())
  }),

  infoBtn = SDHubEL('span', {
    id: `${SDHub.ImgViewer}-Info-Button`, class: 'sdhub-gallery-img-viewer-button', html: SDHubSVG.imageInfo()
  }),

  controls = SDHubEL('div', { id: `${SDHub.ImgViewer}-Control`, append: [nextBtn, prevBtn, infoBtn, exitBtn] }),
  wrapper = SDHubEL('div', { id: `${SDHub.ImgViewer}-Wrapper`}),
  lightBox = SDHubEL('div', { id: `${SDHub.ImgViewer}`, tabindex: 0, append: [controls, wrapper] });

  lightBox.addEventListener('auxclick', (e) => {
    if (!SDHubGalleryImageViewer) return;

    switch (e.button) {
      case 3: e.preventDefault(); SDHubGalleryPrevImage(); break;
      case 4: e.preventDefault(); SDHubGalleryNextImage(); break;
    }
  });

  lightBox.addEventListener('keydown', (e) => {
    switch (e.key) {
      case 'Escape':
        e.preventDefault();
        e.stopPropagation();
        return window.SDHubGalleryImageViewerExit();

      case 'ArrowLeft': return SDHubGalleryPrevImage();
      case 'ArrowRight': return SDHubGalleryNextImage();
    }
  });

  infoBtn.onclick = (e) => {
    e.stopPropagation();
    SDHubGalleryBlur('spin', true);
    lightBox.classList.add('sdhub-fromViewer');
    SDHubGalleryImageInfo(_(`${SDHub.ImgViewer}-img`), true);
  };

  return lightBox;
}

function SDHubGalleryCreateInfoBox() {
  const Spinner = SDHubEL('div', { id: 'SDHub-Gallery-Info-Spinner', html: SDHubSVG.spinner() }),

  infoText = SDHubEL('p', { id: 'SDHub-Gallery-Info-Text', text: '' }),
  infoBatchTitle = SDHubEL('span', { id: 'SDHub-Gallery-Info-Batch-Title', text: SDHubGetTranslation('batch_download') }),
  infoBatchText = SDHubEL('span', { id: 'SDHub-Gallery-Info-Batch-Text'}),
  infoBatchInput = SDHubEL('input', { id: 'SDHub-Gallery-Info-Batch-Input', type: 'text', placeholder: SDHubGetTranslation('default_batch') }),
  infoBatch = SDHubEL('div', { id: 'SDHub-Gallery-Info-Batch', append: [infoBatchTitle, infoBatchText, infoBatchInput]}),

  infoWarningInput = SDHubEL('input', { id: 'SDHub-Gallery-Info-Warning-Input', class: 'sdhub-gallery-info-checkbox-input', type: 'checkbox' }),
  infoWarningText = SDHubEL('span', { id: 'SDHub-Gallery-Info-Warning-Text', class: 'sdhub-gallery-info-checkbox-text' }),
  infoWarning = SDHubEL('div', {
    id: 'SDHub-Gallery-Info-Warning', class: ['sdhub-checkbox', 'sdhub-gallery-info-checkbox'], append: [infoWarningInput, infoWarningText],
    onclick: () => infoWarningInput.click()
  }),

  infoCheckboxInput = SDHubEL('input', { id: 'SDHub-Gallery-Info-Checkbox-Input', class: 'sdhub-gallery-info-checkbox-input', type: 'checkbox' }),
  infoCheckboxText = SDHubEL('span', { id: 'SDHub-Gallery-Info-Checkbox-Text', class: 'sdhub-gallery-info-checkbox-text' }),
  infoCheckbox = SDHubEL('div', {
    id: 'SDHub-Gallery-Info-Checkbox', class: ['sdhub-checkbox', 'sdhub-gallery-info-checkbox'], append: [infoCheckboxInput, infoCheckboxText],
    onclick: () => infoCheckboxInput.click()
  }),

  ButtonRow = SDHubEL('div', { id: 'SDHub-Gallery-Info-Button-Row' }),
  Yes = SDHubEL('span', { id: 'SDHub-Gallery-Info-Yes-Button', class: 'sdhub-gallery-info-button' }),
  No = SDHubEL('span', { id: 'SDHub-Gallery-Info-No-Button', class: 'sdhub-gallery-info-button' }),

  infoCheckboxWrap = SDHubEL('div', { id: 'SDHub-Gallery-Info-Checkbox-Wrapper', append: [infoCheckbox, infoWarning] }),
  infoInner = SDHubEL('div', { id: 'SDHub-Gallery-Info-Inner', append: [infoText, infoCheckboxWrap, infoBatch, ButtonRow] }),
  infoBox = SDHubEL('div', { id: 'SDHub-Gallery-Info-Box', append: infoInner }),
  infoCon = SDHubEL('div', { id: 'SDHub-Gallery-Info-Container', append: [infoBox, Spinner] }),

  lang = navigator.language || navigator.languages[0] || 'en';
  ButtonRow.append(...(lang.startsWith('ja') || lang.startsWith('zh') ? [No, Yes] : [Yes, No]));

  document.addEventListener('keydown', (e) => {
    const C = id => _(id)?.style.display === 'block',
    infoBox = _('SDHub-Gallery-Info-Box');
    if (!C('tab_SDHub') || !C('SDHub-Gallery-Tab')) return;

    if (infoBox.classList.contains(SDHub.style)) {
      if (e.key === 'Enter') e.preventDefault(), e.stopPropagation(); ({ Enter: Yes, Escape: No }[e.key]?.click());
    }
  });

  return infoCon;
}

function SDHubGalleryCreateBatchBox() {
  window.SDHubGalleryAllCheckbox = (add = true, currentOnly = true) => {
    const tab = $('.sdhub-gallery-tab-container.active'),
    pages = currentOnly
      ? [tab?.querySelector(`.${SDHub.page}s.selected-page`)].filter(Boolean)
      : Array.from(tab?.querySelectorAll(`.${SDHub.page}s`) || []);

    if (!pages.length) return false;

    let count = 0;

    pages.forEach(page => {
      const s = `.sdhub-gallery-img-box${add ? `:not(.${SDHub.imgSel})` : `.${SDHub.imgSel}`}`,
      imgBox = page.querySelectorAll(s);
      if (!imgBox.length) return;

      imgBox.forEach(c => {
        c.classList.toggle(SDHub.imgSel, add);
        const cb = c.querySelector('.sdhub-gallery-img-btn-checkbox');
        if (cb) {
          cb.classList.toggle(SDHub.imgSel, add);
          cb.innerHTML = add ? SDHubSVG.imageUncheck() : SDHubSVG.imageCheck();
          SDHubGallerySetSelect(c, cb);
        }
      });
      count += imgBox.length;
    });

    SDHubGalleryImgSelected += add ? count : -count;
    SDHubGalleryImgSelected = Math.max(0, SDHubGalleryImgSelected);
    if (SDHubGalleryImgSelected === 0) SDHubGalleryToggleBatchBox();

    return count > 0;
  };

  const selectAll = SDHubEL('div', {
    id: 'SDHub-Gallery-Batch-Select', class: 'sdhub-gallery-batch-button', html: SDHubSVG.multiSelect(),
    title: SDHubGetTranslation('select_all_images'),
    onclick: () => window.SDHubGalleryAllCheckbox()
  }),
  download = SDHubEL('div', {
    id: 'SDHub-Gallery-Batch-Download', class: 'sdhub-gallery-batch-button', html: SDHubSVG.download(),
    title: SDHubGetTranslation('batch_download_images'),
    onclick: () => SDHubGalleryInfoPopUp('batch-download')
  }),
  delet = SDHubEL('div', {
    id: 'SDHub-Gallery-Batch-Delete', class: 'sdhub-gallery-batch-button', html: SDHubSVG.delete(),
    title: SDHubGetTranslation('batch_delete_images'),
    onclick: () => SDHubGalleryInfoPopUp('batch-delete')
  }),
  unselectAll = SDHubEL('div', {
    id: 'SDHub-Gallery-Batch-Unselect', class: 'sdhub-gallery-batch-button', html: SDHubSVG.multiUnselect(),
    title: SDHubGetTranslation('unselect_all_images'),
    onclick: () => window.SDHubGalleryAllCheckbox(false)
  }),
  setting = SDHubEL('div', {
    id: 'SDHub-Gallery-Batch-Setting', class: 'sdhub-gallery-batch-button', html: SDHubSVG.gear(),
    title: SDHubGetTranslation('setting_title'),
    onclick: () => _(`${SDHub.Setting}-Button`)?.click()
  }),

  batchBox = SDHubEL('div', { id: 'SDHub-Gallery-Batch-Box', append: [selectAll, download, delet, unselectAll, setting] });

  document.addEventListener('keydown', (e) => {
    const a = (e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'a',
    C = id => _(id)?.style.display;

    const activeTag = document.activeElement?.tagName;
    if (activeTag === 'INPUT' || activeTag === 'TEXTAREA' || document.activeElement?.isContentEditable) return;

    if (
      C('tab_SDHub') !== 'block' || C('SDHub-Gallery-Tab') !== 'block' || C(`${SDHub.ImgInfo}-Row`) === 'flex' ||
      C(`${SDHub.ImgViewer}`) === 'flex' || C(`${SDHub.Setting}`) === 'flex' || C('SDHub-Gallery-Info-Container') === 'flex'
    ) return;

    if (e.key === 'Delete' && batchBox?.style.display == 'flex') return delet.click();

    if (!a) return;
    e.preventDefault();
    e.shiftKey ? unselectAll.click() : window.SDHubGalleryAllCheckbox() && setTimeout(() => SDHubGalleryToggleBatchBox('flex'), 0);
  });

  return batchBox;
}

async function SDHubGalleryCreateimgChest() {
  const column = _('SDHub-Gallery-ImgChest-Column');
  if (!column) return;

  const button = SDHubEL('div', { id: 'SDHub-Gallery-ImgChest-Button', class: 'sdhub-gallery-ex-button', html: SDHubSVG.imgChest() });
  _('SDHub-Gallery-Tab-Button-Row').prepend(button, column);

  const info = _('SDHub-Gallery-ImgChest-Info');
  info.innerHTML = `${SDHubGetTranslation('auto_upload_to')}
    <a class='sdhub-gallery-imgchest-info' href='https://imgchest.com' target='_blank'>
      imgchest.com
    </a>
  `;

  const checkboxInput = column.querySelector('#SDHub-Gallery-ImgChest-Checkbox input'),
  checkboxSpan = column.querySelector('#SDHub-Gallery-ImgChest-Checkbox span');
  checkboxSpan.textContent = SDHubGetTranslation('click_to_enable');

  ['#SDHub-Gallery-ImgChest-Privacy', '#SDHub-Gallery-ImgChest-NSFW'].forEach(id =>
    column.querySelectorAll(`${id} label > span`).forEach(s => s.textContent = SDHubGetTranslation(s.textContent.toLowerCase()))
  );

  let fromColumn = false;

  const api = column.querySelector('#SDHub-Gallery-ImgChest-API input');
  api?.setAttribute('placeholder', SDHubGetTranslation('imgchest_api_key'));
  api?.addEventListener('mousedown', () => { fromColumn = window.getComputedStyle(column).opacity === '1'; });

  ['Save', 'Load'].forEach(key => {
    const btn = _(`SDHub-Gallery-ImgChest-${key}-Button`);
    if (btn) {
      btn.title = SDHubGetTranslation(`${key.toLowerCase()}_setting`);
      btn.textContent = SDHubGetTranslation(key.toLowerCase());
    }
  });

  document.addEventListener('mouseup', () => {
    if (window.getComputedStyle(column).opacity === '1') setTimeout(() => fromColumn = false, 0);
  });

  checkboxInput.onchange = () => {
    const checked = checkboxInput.checked;
    checkboxSpan.textContent = SDHubGetTranslation(checked ? 'enabled' : 'click_to_enable');
    button.classList.toggle(SDHub.style, checked);
  };

  await fetch(`${SDHub.GalleryBase}-imgChest`)
    .then(r => r.json())
    .then(d => {
      const Radio = (id, v) => column.querySelector(`${id} label[data-testid='${v}-radio-label']`)?.click();
      Radio('#SDHub-Gallery-ImgChest-Privacy', d['privacy']);
      Radio('#SDHub-Gallery-ImgChest-NSFW', d['nsfw']);
      if (api) (api.value = d['api-key'], updateInput(api));
    })
    .catch(e => console.error('Error loading imgchest settings:', e));

  button.onclick = () => {
    if (window.getComputedStyle(column).opacity === '0') column.classList.add(SDHub.style);
  };

  document.addEventListener('click', (e) => {
    if (column && !column.contains(e.target) && !fromColumn && window.getComputedStyle(column).opacity === '1') {
      column.classList.remove(SDHub.style);
      fromColumn = false;
    }
  });
}

async function SDHubGalleryImgChest(images) {
  if (!$('#SDHub-Gallery-ImgChest-Checkbox input')?.checked) return;
  const api = $('#SDHub-Gallery-ImgChest-API input')?.value.trim();
  if (!api) return;

  const getRadio = (id) =>
    $(`${id} > div > label.selected`)
      ?.getAttribute('data-testid')?.replace('-radio-label', '').toLowerCase() || '',

  privacy = getRadio('#SDHub-Gallery-ImgChest-Privacy') || 'hidden',
  nsfw = getRadio('#SDHub-Gallery-ImgChest-NSFW') || 'true',

  s = images.map(img => ({
    url: `${window.location.protocol}//${window.location.host}${img.path}`,
    name: img.name
  })).sort((a, b) => b.name.includes('grid-') - a.name.includes('grid-')),

  d = {
    images: s,
    title: (s.length > 1 && s.some(item => item.name.includes('grid-'))) ? s[1].name : s[0]?.name || '',
    privacy, nsfw, api,
  };

  try {
    const r = await fetch(`${SDHub.GalleryBase}-imgChest-upload`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(d),
    }),

    j = await r.json();
    console.log('Uploaded :', j);
  } catch (err) {
    console.error('Upload failed:', err);
  }
}

async function SDHubGalleryCreateImageFile(path) {
  try {
    const res = await fetch(path, { cache: 'no-cache' });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const blob = await res.blob(),
    name = decodeURIComponent(path.split('/').pop().split('?')[0]);
    return new File([blob], name, { type: blob.type || 'image/png' });
  } catch (err) { console.error('Error in creating file:', err); return null; }
}

async function SDHubGalleryUpdateImageInput(input, path) {
  try {
    if (!input || !path) throw new Error('Missing input or image path');
    const file = await SDHubGalleryCreateImageFile(path);
    if (!file) throw new Error('Failed to create file');
    const data = new DataTransfer();
    data.items.add(file);
    input.files = data.files;
    const e = new Event('change', { bubbles: true, composed: true });
    input.dispatchEvent(e);
    return true;
  } catch (err) { console.error('Error in updating image input:', err); return false; }
}

function SDHubGallerySwitchPage(tabName, direction = null, targetIndex = null) {
  if (SDHubGalleryPageLocks[tabName]) return;
  let selected = 'selected-page';

  const TabCon = _(`SDHub-Gallery-${tabName}-Tab-Container`),
  wrapper = TabCon.querySelector(`.${SDHub.page}-wrapper`),
  pages = Array.from(wrapper.children);

  if (pages.length === 0) return;

  let pageIndex = pages.findIndex(p => p.classList.contains(selected));
  if (pageIndex === -1) pageIndex = 0;

  const newIndex = targetIndex !== null
    ? targetIndex : direction === 'left'
      ? Math.min(pageIndex + 1, pages.length - 1) : direction === 'right'
        ? Math.max(pageIndex - 1, 0) : pageIndex;

  if (newIndex === pageIndex) return;

  const currentPage = pages[pageIndex], newPage = pages[newIndex];
  SDHubGalleryPageLocks[tabName] = true;

  requestAnimationFrame(() => {
    currentPage.classList.remove(selected);
    newPage.classList.add(selected);
    if (SDHubGalleryIsFullPage()) {
      if (direction !== null) {
        const wrapTop = _('SDHub-Gallery-Wrapper')?.getBoundingClientRect().top ?? 0;
        if (wrapTop < 0) window.scrollTo({ top: Math.max(0, window.scrollY + wrapTop - 12), behavior: 'instant' });
      }
    } else {
      wrapper.scrollTop = 0;
    }
    SDHubGalleryPageLocks[tabName] = false;
    setTimeout(() => window.SDHubGalleryPageArrow(), 0);
  });

  const nav = TabCon.querySelector(`.${SDHub.page}-nav`),
  right = nav?.querySelector(`.${SDHub.page}-right-button`),
  left = nav?.querySelector(`.${SDHub.page}-left-button`),
  indi = nav?.querySelector(`.${SDHub.page}-indicator`);

  right && right.classList.toggle('btn-on', newIndex > 0);
  left && left.classList.toggle('btn-on', newIndex < pages.length - 1);
  indi && (indi.textContent = `${newIndex + 1} / ${pages.length}`);
}

function SDHubGallerySwitchTab(tabName) {
  const box = _('SDHub-Gallery-Batch-Box');
  box?.style.display === 'flex' ? SDHubGalleryInfoPopUp('switch-tab', tabName) : SDHubGalleryTabSwitch(tabName);
}

function SDHubGalleryTabSwitch(tabName) {
  const Btn = _(`SDHub-Gallery-${tabName}-Tab-Button`),
  Tab = _(`SDHub-Gallery-${tabName}-Tab-Container`);

  if (Btn?.classList.contains('selected')) return;

  $$("[id^='SDHub-Gallery-'][id$='-Tab-Container']").forEach(tab => {
    tab.style.display = ''; tab.classList.remove('active');
  });

  $$("[id^='SDHub-Gallery-'][id$='-Tab-Button']").forEach(btn => btn.classList.remove('selected'));

  if (Tab) (Tab.style.display = 'flex', Tab.classList.add('active'));
  if (Btn) Btn.classList.add('selected');
  if (tabName && tabName !== 'Search') SDHubGallerySearchState.originTab = tabName;

  if (SDHubGalleryIsFullPage()) {
    const wrapTop = _('SDHub-Gallery-Wrapper')?.getBoundingClientRect().top ?? 0;
    if (wrapTop < 0) window.scrollTo({ top: Math.max(0, window.scrollY + wrapTop - 12), behavior: 'instant' });
  }

  setTimeout(() => {
    SDHubGalleryUpdateHeight();
    window.SDHubGalleryPageArrow();
  }, 0);
}

function SDHubGalleryTabEvents(TabCon) {
  TabCon.ondrag = TabCon.ondragend = TabCon.ondragstart = (e) => (e.stopPropagation(), e.preventDefault());

  TabCon.addEventListener('contextmenu', (e) => {
    e.preventDefault();
    const img = e.target.closest('img');
    if (!img || !TabCon.contains(img)) return SDHubGalleryContextMenuClose();

    SDHubGalleryCMRightClick = true;
    SDHubGalleryCMTouch = false;
    SDHubGalleryContextMenu(e, img);
  });

  let touche;

  TabCon.addEventListener('touchstart', (e) => {
    const img = e.target.closest('img');
    if (!img || !TabCon.contains(img)) return SDHubGalleryContextMenuClose();

    touche = setTimeout(() => {
      SDHubGalleryCMRightClick = true;
      SDHubGalleryCMTouch = true;
      SDHubGalleryContextMenu(e, img);
    }, 500);
  });

  ['touchend', 'touchmove', 'touchcancel'].forEach(event => {
    TabCon.addEventListener(event, () => clearTimeout(touche));
  });
}

function SDHubGalleryTabImageCounters(tabName) {
  let t;

  if (tabName) {
    const tab = _(`SDHub-Gallery-${tabName}-Tab-Container`);
    t = tab ? [tab] : [];
  } else {
    t = Array.from($$("[id^='SDHub-Gallery-'][id$='-Tab-Container']"));
  }

  t.forEach(tab => {
    const n = tab.querySelectorAll('img').length, c = tab.querySelector('.sdhub-gallery-tab-image-counter');
    c && (c.textContent = n > 0 ? `${n} ${SDHubGetTranslation('item', n)}` : '');
  });
}

function SDHubGalleryImgBoxes({ path, thumb, name, fav = false }, onLoad = null) {
  const imgBox = _('SDHub-Gallery-imgBox').cloneNode(true); imgBox.removeAttribute('id');
  SDHubGalleryImageButtonEvents(imgBox);

  const img = imgBox.querySelector('img'),
  imgName = imgBox.querySelector('.sdhub-gallery-img-name'),
  favBtn = imgBox.querySelector('.sdhub-gallery-img-btn-fav'),
  checkBtn = imgBox.querySelector('.sdhub-gallery-img-btn-checkbox'),
  viewerBtn = imgBox.querySelector('.sdhub-gallery-img-btn-imageviewer'),
  fn = decodeURIComponent(name);

  imgName && (imgName.textContent = fn);
  imgName.title = fn;

  fav && imgBox.classList.add(SDHub.imgFav);
  favBtn && SDHubGallerySetFav(imgBox, favBtn);
  checkBtn && SDHubGallerySetSelect(imgBox, checkBtn);
  viewerBtn.title = SDHubGetTranslation('image_viewer');

  if (img) {
    img.loading = 'lazy';
    img.dataset.image = path;
    img.dataset.ver = thumb && thumb.includes('?') ? thumb.slice(thumb.indexOf('?')) : '';
    img.title = decodeURIComponent(path.replace(`${SDHub.GalleryBase}-image=`, ''));

    const imgThumb = new Image();
    imgThumb.src = thumb;
    imgThumb.onload = () => {
      img.src = thumb;
      onLoad?.();
    }; 
  }

  return imgBox;
}

const SDHubGallerySetFav = (b, f) => f.title = b.classList.contains(SDHub.imgFav) ? SDHubGetTranslation('unfav_this_image') : SDHubGetTranslation('fav_this_image');
const SDHubGallerySetSelect = (b, cb) => cb.title = b.classList.contains(SDHub.imgSel) ? SDHubGetTranslation('unselect_this_image') : SDHubGetTranslation('select_this_image');

function SDHubGalleryTabPages(tabName, imageBoxes, f, last = false) {
  const TabRow = _('SDHub-Gallery-Tab-Button-Row'),
  TabBtn = _(`SDHub-Gallery-${tabName}-Tab-Button`),
  TabCon = _(`SDHub-Gallery-${tabName}-Tab-Container`),
  wrapper = TabCon.querySelector(`.${SDHub.page}-wrapper`),

  totalPages = SDHubGalleryCreateImagePages(wrapper, imageBoxes);

  if (last) SDHubGallerySwitchPage(tabName, null, totalPages - 1);

  TabRow.classList.add(SDHub.style);
  TabBtn.style.display = 'flex';
  if (tabName !== 'Search') SDHubGallerySyncSearchScopes();

  if (f(tabName) && typeof f === 'function') {
    TabCon.classList.add('active');
    TabBtn.classList.add('selected');
    TabCon.style.display = 'flex';
    if (tabName !== 'Search') SDHubGallerySearchState.originTab = tabName;
  }
}

let SDHubGalleryRefreshing = false;

async function SDHubGalleryRefresh() {
  if (SDHubGalleryRefreshing) return;
  SDHubGalleryRefreshing = true;

  const btn = _('SDHub-Gallery-Refresh-Button'),
  TabRow = _('SDHub-Gallery-Tab-Button-Row'),
  GalleryWrap = _('SDHub-Gallery-Wrapper');

  btn?.classList.add('sdhub-refreshing');

  try {
    const prevTab = SDHubGalleryGetActiveTabName(),
    wasSearch = SDHubGallerySearchState.active && prevTab === 'Search',
    savedPos = _('SDHub-Gallery-Search-Pos-Input')?.value || '',
    savedNeg = _('SDHub-Gallery-Search-Neg-Input')?.value || '';

    window.SDHubGalleryAllCheckbox?.(false, false);
    typeof SDHubGalleryContextMenuClose === 'function' && SDHubGalleryContextMenuClose();
    SDHubGalleryToggleSearchBar(false, false);
    SDHubGalleryClearSearch(false);

    let preloaded = null;
    try {
      const res = await fetch(`${SDHub.GalleryBase}-refresh?ts=${Date.now()}`, { method: 'POST', cache: 'no-store' });
      if (res.ok) {
        const d = await res.json();
        if (Array.isArray(d?.images)) preloaded = d;
      } else {
        console.warn(`SD-Hub Gallery: /sdhub-gallery-refresh returned HTTP ${res.status} (full Forge restart registers new backend route); falling back to /sdhub-gallery-initial.`);
      }
    } catch (e) {
      console.warn('SD-Hub Gallery: /sdhub-gallery-refresh failed, falling back to /sdhub-gallery-initial:', e);
    }

    typeof SDHubGalleryNewImgSrc !== 'undefined' && SDHubGalleryNewImgSrc.clear();

    TabRow?.classList.remove(SDHub.style);
    TabRow?.querySelectorAll('.sdhub-gallery-tab-button').forEach(b => {
      b.style.display = '';
      b.classList.remove('selected');
    });

    GalleryWrap?.querySelectorAll('.sdhub-gallery-tab-container').forEach(con => {
      con.style.display = '';
      con.classList.remove('active');
      con.querySelectorAll(`.${SDHub.page}s`).forEach(p => p.remove());
      const nav = con.querySelector(`.${SDHub.page}-nav`);
      if (nav) {
        nav.style.display = '';
        nav.querySelector(`.${SDHub.page}-right-button`)?.classList.remove('btn-on');
        nav.querySelector(`.${SDHub.page}-left-button`)?.classList.remove('btn-on');
        const indi = nav.querySelector(`.${SDHub.page}-indicator`);
        if (indi) indi.textContent = '1 / 1';
      }
      const counter = con.querySelector('.sdhub-gallery-tab-image-counter');
      if (counter) counter.textContent = '';
    });

    await SDHubGalleryInitial(1000, prevTab && prevTab !== 'Search' ? prevTab : SDHubGallerySearchState.originTab, preloaded);

    if (wasSearch && (savedPos.trim() || savedNeg.trim())) {
      const posInput = _('SDHub-Gallery-Search-Pos-Input'),
      negInput = _('SDHub-Gallery-Search-Neg-Input');
      if (posInput) posInput.value = savedPos;
      if (negInput) negInput.value = savedNeg;
      await SDHubGalleryRunSearch();
    }
  } catch (err) {
    console.error('Error refreshing gallery:', err);
  } finally {
    btn?.classList.remove('sdhub-refreshing');
    SDHubGalleryRefreshing = false;
  }
}

async function SDHubGalleryInitial(retry = 1000, preferredTab = null, preloaded = null) {
  try {
    const infoCon = _('SDHub-Gallery-Info-Container'),
    Spinner = _('SDHub-Gallery-Info-Spinner');
    [infoCon, Spinner].forEach(el => el.classList.add(SDHub.style));

    const r = preloaded || await (await fetch(`${SDHub.GalleryBase}-initial?ts=${Date.now()}`, { cache: 'no-store' })).json();

    if (r.status === 'waiting') {
      setTimeout(() => SDHubGalleryInitial(retry, preferredTab), retry);
      return;
    }

    if (!r.images?.length) {
      [infoCon, Spinner].forEach(el => el.classList.remove(SDHub.style));
      SDHubGallerySyncSearchScopes();
      return;
    }

    const date = /^(\d{2}-\d{2}-\d{4}|\d{4}-\d{2}-\d{2})$/, tabMap = new Map();
    for (let i = r.images.length - 1; i >= 0; i--) {
      let { path, thumb, name } = r.images[i];

      const Fav = path.includes('?favorite') || path.includes('&favorite');
      const imgPath = path.replace(/[?&]favorite/, '').split('?')[0];

      let tab = SDHubGalleryTabList.find((t) => imgPath.includes(`/${t}/`)) || 'extras-images';
      if (tab === 'extras-images') {
        if (path.includes('?init')) tab = 'init-images';
        else if (path.includes('?save')) tab = 'manual-save';
        else {
          const p = imgPath.split('/'), d = p.findIndex((part) => date.test(part)), f = d >= 0 ? p[d] : '';
          if (f && (tab = f) && !_(`SDHub-Gallery-${tab}-Tab-Container`)) SDHubGalleryCloneTab(tab, p[d]);
        }
      }

      if (!tabMap.has(tab)) tabMap.set(tab, []);
      tabMap.get(tab).unshift({ path: imgPath, thumb, name, fav: Fav });
    }

    if (r.favorites?.length) {
      tabMap.set('Favorites', r.favorites.map(({ path, thumb, name }) => ({
        path: path.split('?')[0], thumb, name, fav: true
      })));
    }

    const tabtab = SDHubGalleryTabList.filter(tab => tabMap.has(tab)),
    fallbackTabtab = Array.from(tabMap.keys()).filter(tab => !SDHubGalleryTabList.includes(tab)),
    allTabsInOrder = [...tabtab, ...fallbackTabtab],
    initialTab = (preferredTab && allTabsInOrder.includes(preferredTab)) ? preferredTab : allTabsInOrder[0];

    for (const [tabName, images] of tabMap.entries()) {
      const imageBoxes = images.map((d) => SDHubGalleryImgBoxes(d));

      SDHubGalleryTabPages(
        tabName,
        imageBoxes,
        (tab) => tab === initialTab,
        true
      );
    }

    [infoCon, Spinner].forEach(el => el.classList.remove(SDHub.style));
    SDHubGalleryTabImageCounters();
    SDHubGallerySyncSearchScopes();
    setTimeout(() => (SDHubGalleryUpdateHeight(), window.SDHubGalleryPageArrow?.()), 100);
    console.log('SD-Hub Gallery Loaded');

  } catch (err) {
    console.error('Error in initial-load:', err);
    [_('SDHub-Gallery-Info-Container'), _('SDHub-Gallery-Info-Spinner')].forEach(el => el?.classList.remove(SDHub.style));
  }
}

function SDHubGalleryCloneTab(id, name) {
  const TabRow = _('SDHub-Gallery-Tab-Button-Row'),
  TabWrap = _('SDHub-Gallery-Tab-Wrapper'),

  exTabBtn = TabRow.querySelector('.sdhub-gallery-tab-button:not(.selected)'),
  TabBtn = exTabBtn.cloneNode(true),
  exTabCon = TabWrap.querySelector('.sdhub-gallery-tab-container:not(.active)'),
  TabCon = exTabCon.cloneNode(true),

  right = TabCon.querySelector(`.${SDHub.page}-right-button`),
  left = TabCon.querySelector(`.${SDHub.page}-left-button`);

  TabBtn.id = `SDHub-Gallery-${id}-Tab-Button`;
  TabBtn.textContent = name;
  TabBtn.style.display = 'flex';
  TabBtn.onclick = () => SDHubGallerySwitchTab(id);
  TabRow.append(TabBtn);

  TabCon.id = `SDHub-Gallery-${id}-Tab-Container`;
  TabCon.style.display = '';
  TabWrap.append(TabCon);

  right.onclick = () => SDHubGallerySwitchPage(id, 'right')
  left.onclick = () => SDHubGallerySwitchPage(id, 'left')

  SDHubGalleryTabEvents(TabCon);
  if (!SDHubGalleryTabList.includes(id)) SDHubGalleryTabList.push(id);
}

function SDHubGalleryWS() {
  let c = false, r = 0;

  (function f() {
    if (c || r >= 2) return;
    const w = new WebSocket(`${window.location.protocol === 'https:' ? 'wss:' : 'ws:'}//${window.location.host}${SDHub.GalleryBase}/w`);
    w.onopen = () => (c = true, r = 0, w.send('ping'));
    w.onclose = (e) => (c = false, e.code !== 2000 && ++r < 2 && setTimeout(() => !c && f(), 2000));
    w.onerror = () => (c = false, r++);
    w.onmessage = (e) => {
      if (e.data === 'pong') return;
      const j = JSON.parse(e.data);
      j.batch ? SDHubGalleryImgChest(j.images) : SDHubGalleryNewImage([j]);
    };
  })();
}

const SDHubGallerySearchCoreScopes = [
  ['txt2img-images', 'txt2img'],
  ['txt2img-grids', 'txt2img-grids'],
  ['img2img-images', 'img2img'],
  ['extras-images', 'extras']
];

const SDHubGallerySearchState = {
  selectedScopes: new Set(),
  originTab: null,
  active: false,
  resultCount: null,
  lastPos: '',
  lastNeg: '',
  abort: null,
  seq: 0
};

function SDHubGalleryScopeLabel(tabName) {
  const core = SDHubGallerySearchCoreScopes.find(([id]) => id === tabName);
  if (core) return core[1];
  const btn = _(`SDHub-Gallery-${tabName}-Tab-Button`);
  if (btn?.textContent?.trim()) return btn.textContent.trim();
  return tabName.includes('-grids') ? tabName : tabName === 'Favorites' ? tabName : tabName.split('-')[0].toLowerCase();
}

function SDHubGallerySyncSearchScopes() {
  const container = _('SDHub-Gallery-Search-Scopes');
  if (!container) return;

  const coreIds = new Set(SDHubGallerySearchCoreScopes.map(([id]) => id)),
  items = [['all', 'All'], ...SDHubGallerySearchCoreScopes];

  $$('#SDHub-Gallery-Tab-Button-Row .sdhub-gallery-tab-button').forEach(btn => {
    if (btn.style.display !== 'flex') return;
    const m = btn.id?.match(/^SDHub-Gallery-(.+)-Tab-Button$/);
    if (!m) return;
    const id = m[1];
    if (id === 'Search' || coreIds.has(id)) return;
    items.push([id, btn.textContent.trim() || SDHubGalleryScopeLabel(id)]);
  });

  const validIds = new Set(items.map(([id]) => id));
  for (const s of [...SDHubGallerySearchState.selectedScopes]) {
    if (!validIds.has(s)) SDHubGallerySearchState.selectedScopes.delete(s);
  }

  container.innerHTML = '';

  const isAll = SDHubGallerySearchState.selectedScopes.size === 0,
  refreshSelected = () => {
    const allSelected = SDHubGallerySearchState.selectedScopes.size === 0;
    container.querySelectorAll('.sdhub-gallery-search-scope-chip').forEach(chip => {
      const id = chip.dataset.scope;
      chip.classList.toggle('selected', id === 'all' ? allSelected : SDHubGallerySearchState.selectedScopes.has(id));
    });
  },
  maybeRerun = () => {
    const pos = _('SDHub-Gallery-Search-Pos-Input')?.value.trim() || '',
    neg = _('SDHub-Gallery-Search-Neg-Input')?.value.trim() || '';
    if (SDHubGallerySearchState.active && (pos || neg)) SDHubGalleryRunSearch();
  };

  items.forEach(([id, label]) => {
    const isEmpty = id !== 'all' && !(_(`SDHub-Gallery-${id}-Tab-Container`)?.querySelector('.sdhub-gallery-img'));
    const chip = SDHubEL('span', {
      class: [
        'sdhub-gallery-search-scope-chip',
        (id === 'all' ? isAll : SDHubGallerySearchState.selectedScopes.has(id)) ? 'selected' : '',
        isEmpty ? 'sdhub-scope-empty' : ''
      ].filter(Boolean),
      text: label,
      dataset: { scope: id },
      title: id === 'all'
        ? 'Search across all gallery folders'
        : `Click to search only ${label} (Ctrl+Click to select multiple)`,
      onclick: (e) => {
        const before = [...SDHubGallerySearchState.selectedScopes].sort().join(',');
        if (id === 'all') {
          SDHubGallerySearchState.selectedScopes.clear();
        } else if (e.ctrlKey || e.metaKey || e.shiftKey) {
          if (SDHubGallerySearchState.selectedScopes.has(id)) {
            SDHubGallerySearchState.selectedScopes.delete(id);
          } else {
            SDHubGallerySearchState.selectedScopes.add(id);
          }
        } else {
          SDHubGallerySearchState.selectedScopes.clear();
          SDHubGallerySearchState.selectedScopes.add(id);
        }
        const after = [...SDHubGallerySearchState.selectedScopes].sort().join(',');
        refreshSelected();
        if (before !== after) maybeRerun();
      }
    });
    container.append(chip);
  });
}

function SDHubGalleryFormatQueryLabel(pos, neg) {
  const parts = [];
  if (pos) parts.push(`Pos: "${pos}"`);
  if (neg) parts.push(`Neg: "${neg}"`);
  return parts.join(' + ');
}

function SDHubGalleryCreateSearchBar() {
  const syntaxHint = 'On-demand prompt search (does not load at launch). Separate tags with commas or spaces; use "exact phrase", -exclude, or a|b',

  createInputBox = (kind, badgeText, placeholder) => {
    const badge = SDHubEL('span', {
      class: ['sdhub-gallery-search-badge', `sdhub-gallery-search-badge-${kind}`],
      text: badgeText
    }),
    input = SDHubEL('input', {
      id: `SDHub-Gallery-Search-${kind === 'pos' ? 'Pos' : 'Neg'}-Input`,
      class: 'sdhub-gallery-search-input',
      type: 'text',
      placeholder,
      title: syntaxHint,
      spellcheck: false,
      autocomplete: 'off'
    }),
    clearBtn = SDHubEL('span', {
      id: `SDHub-Gallery-Search-${kind === 'pos' ? 'Pos' : 'Neg'}-Clear`,
      class: 'sdhub-gallery-search-clear-btn',
      html: SDHubSVG.cross(),
      title: `Clear ${kind === 'pos' ? 'positive' : 'negative'} prompt`
    }),
    wrap = SDHubEL('div', {
      id: `SDHub-Gallery-Search-${kind === 'pos' ? 'Pos' : 'Neg'}-Wrapper`,
      class: ['sdhub-gallery-search-input-wrapper', `sdhub-gallery-search-${kind}`],
      append: [badge, input, clearBtn]
    });
    return { wrap, input, clearBtn };
  },

  posBox = createInputBox('pos', 'POS', 'Positive prompt... (Enter)'),
  negBox = createInputBox('neg', 'NEG', 'Negative prompt... (Enter)'),

  syncClearButtons = () => {
    posBox.clearBtn.classList.toggle(SDHub.style, Boolean(posBox.input.value.length));
    negBox.clearBtn.classList.toggle(SDHub.style, Boolean(negBox.input.value.length));
  };

  posBox.clearBtn.onclick = () => {
    posBox.input.value = '';
    syncClearButtons();
    if (negBox.input.value.trim()) {
      if (SDHubGallerySearchState.active) SDHubGalleryRunSearch();
    } else {
      SDHubGalleryClearSearch(true);
    }
  };

  negBox.clearBtn.onclick = () => {
    negBox.input.value = '';
    syncClearButtons();
    if (posBox.input.value.trim()) {
      if (SDHubGallerySearchState.active) SDHubGalleryRunSearch();
    } else {
      SDHubGalleryClearSearch(true);
    }
  };

  [posBox.input, negBox.input].forEach(input => {
    input.addEventListener('input', syncClearButtons);
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        SDHubGalleryRunSearch();
      } else if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        if (posBox.input.value || negBox.input.value || SDHubGallerySearchState.active || SDHubGallerySearchState.abort) {
          SDHubGalleryClearSearch(true);
        } else {
          input.blur();
          SDHubGalleryToggleSearchBar(false);
        }
      }
    });
  });

  const searchBtnIcon = SDHubEL('span', { id: 'SDHub-Gallery-Search-Btn-Icon', html: SDHubSVG.search() }),
  searchBtnLabel = SDHubEL('span', { id: 'SDHub-Gallery-Search-Btn-Label', text: 'Search' }),
  searchBtn = SDHubEL('button', {
    id: 'SDHub-Gallery-Search-Button',
    type: 'button',
    title: 'Scan prompts on demand and search',
    append: [searchBtnIcon, searchBtnLabel],
    onclick: () => SDHubGalleryRunSearch()
  }),
  optionsWrap = SDHubEL('div', {
    id: 'SDHub-Gallery-Search-Options',
    append: [searchBtn]
  }),
  inputsWrap = SDHubEL('div', {
    id: 'SDHub-Gallery-Search-Inputs',
    append: [posBox.wrap, negBox.wrap]
  }),

  scopeLabel = SDHubEL('span', { id: 'SDHub-Gallery-Search-Scope-Label', text: 'In:' }),
  scopesWrap = SDHubEL('div', { id: 'SDHub-Gallery-Search-Scopes' }),
  scopeRow = SDHubEL('div', {
    id: 'SDHub-Gallery-Search-Scope-Row',
    title: 'Select All or click a specific folder (Ctrl+Click to select multiple)',
    append: [scopeLabel, scopesWrap]
  }),

  statusSpinner = SDHubEL('span', { id: 'SDHub-Gallery-Search-Spinner', html: SDHubSVG.spinner() }),
  statusText = SDHubEL('span', { id: 'SDHub-Gallery-Search-Status-Text' }),
  statusAction = SDHubEL('span', {
    id: 'SDHub-Gallery-Search-Status-Action',
    onclick: () => {
      if (SDHubGallerySearchState.abort) {
        SDHubGallerySearchState.abort.abort();
        SDHubGallerySearchState.abort = null;
        SDHubGallerySearchSetStatus({ show: true, loading: false, text: 'Search cancelled', action: SDHubGallerySearchState.active ? 'Clear' : 'Dismiss' });
      } else {
        SDHubGalleryClearSearch(true);
      }
    }
  }),
  statusMain = SDHubEL('div', {
    id: 'SDHub-Gallery-Search-Status-Main',
    append: [statusSpinner, statusText, statusAction]
  }),
  progressFill = SDHubEL('div', { id: 'SDHub-Gallery-Search-Progress-Fill' }),
  progressTrack = SDHubEL('div', { id: 'SDHub-Gallery-Search-Progress-Track', append: progressFill }),
  statusBox = SDHubEL('div', { id: 'SDHub-Gallery-Search-Status', append: [statusMain, progressTrack] }),

  bar = SDHubEL('div', {
    id: 'SDHub-Gallery-Search-Bar',
    tabindex: -1,
    append: [inputsWrap, scopeRow, optionsWrap, statusBox]
  });

  const isInside = (el, e) => {
    if (!el) return false;
    const path = e.composedPath ? e.composedPath() : [];
    return path.includes(el) || (e.target instanceof Node && el.contains(e.target));
  };

  let fromSearch = false, pointerDown = false, downOutside = false;

  bar.addEventListener('mousedown', () => {
    if (bar.classList.contains(SDHub.style)) fromSearch = true;
  });

  bar.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && bar.classList.contains(SDHub.style)) {
      e.preventDefault();
      SDHubGalleryToggleSearchBar(false);
    }
  });

  document.addEventListener('mousedown', (e) => {
    pointerDown = true;
    const isOpen = bar.classList.contains(SDHub.style),
    toggleBtn = _('SDHub-Gallery-Search-Toggle-Button'),
    outside = isOpen && !isInside(bar, e) && !isInside(toggleBtn, e);
    downOutside = outside;
    if (outside && e.button === 2) {
      SDHubGalleryToggleSearchBar(false);
    }
  }, true);

  document.addEventListener('touchstart', (e) => {
    const isOpen = bar.classList.contains(SDHub.style),
    toggleBtn = _('SDHub-Gallery-Search-Toggle-Button');
    if (isOpen && !isInside(bar, e) && !isInside(toggleBtn, e)) {
      SDHubGalleryToggleSearchBar(false);
    }
  }, true);

  document.addEventListener('mouseup', () => {
    setTimeout(() => {
      const wasFrom = fromSearch, wasOutside = downOutside;
      fromSearch = false;
      pointerDown = false;
      downOutside = false;
      if (wasOutside && !wasFrom && bar.classList.contains(SDHub.style)) {
        SDHubGalleryToggleSearchBar(false);
      }
    }, 0);
  }, true);

  document.addEventListener('click', (e) => {
    if (!bar.classList.contains(SDHub.style) || fromSearch) return;
    const toggleBtn = _('SDHub-Gallery-Search-Toggle-Button');
    if (isInside(bar, e) || isInside(toggleBtn, e)) return;
    SDHubGalleryToggleSearchBar(false);
  });

  bar.addEventListener('focusout', (e) => {
    if (!bar.classList.contains(SDHub.style) || pointerDown) return;
    const next = e.relatedTarget,
    toggleBtn = _('SDHub-Gallery-Search-Toggle-Button');
    if (!next) return;
    if (bar.contains(next) || toggleBtn?.contains(next)) return;
    SDHubGalleryToggleSearchBar(false);
  });

  setTimeout(() => SDHubGallerySyncSearchScopes(), 0);
  return bar;
}

function SDHubGalleryToggleSearchBar(force = null, autoClear = true) {
  const bar = _('SDHub-Gallery-Search-Bar'),
  btn = _('SDHub-Gallery-Search-Toggle-Button');
  if (!bar) return;

  const isOpen = bar.classList.contains(SDHub.style),
  open = force !== null ? Boolean(force) : !isOpen;

  if (open) {
    _('SDHub-Gallery-ImgChest-Column')?.classList.remove(SDHub.style);
    SDHubGallerySyncSearchScopes();
    bar.classList.add(SDHub.style);
    btn?.classList.add(SDHub.style);
    _('SDHub-Gallery-Search-Pos-Input')?.focus({ preventScroll: true });
  } else {
    if (bar.contains(document.activeElement)) document.activeElement.blur();
    bar.classList.remove(SDHub.style);
    btn?.classList.remove(SDHub.style);
    if (autoClear && SDHubGallerySearchState.active && !SDHubGallerySearchState.abort && SDHubGallerySearchState.resultCount === 0) {
      SDHubGalleryClearSearch(true);
    }
  }
}

function SDHubGallerySearchSetStatus({ show = false, loading = false, text = '', action = '', progress = null } = {}) {
  const statusBox = _('SDHub-Gallery-Search-Status'),
  statusText = _('SDHub-Gallery-Search-Status-Text'),
  statusAction = _('SDHub-Gallery-Search-Status-Action'),
  spinner = _('SDHub-Gallery-Search-Spinner'),
  track = _('SDHub-Gallery-Search-Progress-Track'),
  fill = _('SDHub-Gallery-Search-Progress-Fill'),
  searchBtn = _('SDHub-Gallery-Search-Button'),
  searchBtnLabel = _('SDHub-Gallery-Search-Btn-Label'),
  posInput = _('SDHub-Gallery-Search-Pos-Input'),
  negInput = _('SDHub-Gallery-Search-Neg-Input'),
  posClear = _('SDHub-Gallery-Search-Pos-Clear'),
  negClear = _('SDHub-Gallery-Search-Neg-Clear');

  if (!statusBox) return;

  statusBox.style.display = show ? 'flex' : '';
  spinner && (spinner.style.display = loading ? 'flex' : 'none');
  statusText && (statusText.textContent = text);
  if (statusAction) {
    statusAction.textContent = action;
    statusAction.style.display = action ? 'inline-flex' : 'none';
  }
  if (track && fill) {
    if (loading && progress !== null) {
      track.style.display = 'block';
      fill.style.width = `${Math.max(0, Math.min(100, progress))}%`;
    } else {
      track.style.display = '';
      fill.style.width = '0%';
    }
  }
  if (searchBtn) {
    searchBtn.classList.toggle('sdhub-searching', loading);
  }
  if (searchBtnLabel) {
    searchBtnLabel.textContent = loading ? 'Searching...' : 'Search';
  }
  posClear?.classList.toggle(SDHub.style, Boolean(posInput?.value.length));
  negClear?.classList.toggle(SDHub.style, Boolean(negInput?.value.length));
}

function SDHubGalleryGetActiveTabName() {
  const active = $('.sdhub-gallery-tab-container.active');
  const m = active?.id?.match(/^SDHub-Gallery-(.+)-Tab-Container$/);
  return m ? m[1] : null;
}

function SDHubGalleryGetTabImagePaths(tabName) {
  const tabCon = _(`SDHub-Gallery-${tabName}-Tab-Container`);
  if (!tabCon) return [];
  const prefix = `${SDHub.GalleryBase}-image=`;
  return Array.from(tabCon.querySelectorAll('.sdhub-gallery-img'))
    .map(img => img.getAttribute('data-image'))
    .filter(Boolean)
    .map(p => decodeURIComponent(p.startsWith(prefix) ? p.slice(prefix.length) : p));
}

function SDHubGalleryResetSearchNav(tabCon, totalPages) {
  const nav = tabCon?.querySelector(`.${SDHub.page}-nav`),
  right = nav?.querySelector(`.${SDHub.page}-right-button`),
  left = nav?.querySelector(`.${SDHub.page}-left-button`),
  indi = nav?.querySelector(`.${SDHub.page}-indicator`),
  counter = nav?.querySelector('.sdhub-gallery-tab-image-counter');

  if (!nav) return;
  if (totalPages <= 0) {
    nav.style.display = 'none';
    counter && (counter.textContent = '');
    return;
  }

  nav.style.display = '';
  if (totalPages === 1) {
    right?.classList.remove('btn-on');
    left?.classList.remove('btn-on');
    indi && (indi.textContent = '1 / 1');
  } else {
    SDHubGallerySwitchPage('Search', null, totalPages - 1);
  }
}

async function SDHubGalleryRunSearch(retryCount = 0) {
  const posInput = _('SDHub-Gallery-Search-Pos-Input'),
  negInput = _('SDHub-Gallery-Search-Neg-Input'),
  positive = posInput?.value.trim() || '',
  negative = negInput?.value.trim() || '';

  if (!positive && !negative) return SDHubGalleryClearSearch(true);

  if (SDHubGallerySearchState.abort) {
    SDHubGallerySearchState.abort.abort();
    SDHubGallerySearchState.abort = null;
  }

  const currentTab = SDHubGalleryGetActiveTabName();
  if (currentTab && currentTab !== 'Search') {
    SDHubGallerySearchState.originTab = currentTab;
  }

  const selectedTabs = Array.from(SDHubGallerySearchState.selectedScopes);
  const reqScope = selectedTabs.length > 0 ? 'tab' : 'all';
  let paths = null;
  if (reqScope === 'tab') {
    const pathSet = new Set();
    selectedTabs.forEach(tab => {
      SDHubGalleryGetTabImagePaths(tab).forEach(p => pathSet.add(p));
    });
    paths = Array.from(pathSet);
  }

  const controller = new AbortController();
  SDHubGallerySearchState.abort = controller;
  const seq = ++SDHubGallerySearchState.seq;

  SDHubGallerySearchSetStatus({
    show: true,
    loading: true,
    text: 'Loading prompt metadata...',
    action: 'Cancel',
    progress: 0
  });

  try {
    const res = await fetch(`${SDHub.GalleryBase}-search`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        positive,
        negative,
        scope: reqScope,
        paths
      }),
      signal: controller.signal
    });

    if (!res.ok) throw new Error(`HTTP ${res.status}`);

    const reader = res.body?.getReader();
    let finalMsg = null;

    const handleLine = (line) => {
      if (!line.trim() || seq !== SDHubGallerySearchState.seq) return;
      const msg = JSON.parse(line);
      if (msg.type === 'waiting') {
        finalMsg = msg;
      } else if (msg.type === 'progress') {
        const pct = msg.total > 0 ? Math.round((msg.scanned / msg.total) * 100) : 0;
        SDHubGallerySearchSetStatus({
          show: true,
          loading: true,
          text: `Scanning prompts: ${msg.scanned} / ${msg.total} (${msg.matched} matched)`,
          action: 'Cancel',
          progress: pct
        });
      } else if (msg.type === 'done') {
        finalMsg = msg;
      }
    };

    if (reader) {
      const decoder = new TextDecoder();
      let buffer = '';
      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() ?? '';
        for (const line of lines) handleLine(line);
      }
      buffer += decoder.decode();
      if (buffer.trim()) handleLine(buffer);
    } else {
      const txt = await res.text();
      for (const line of txt.split('\n')) handleLine(line);
    }

    if (seq !== SDHubGallerySearchState.seq) return;
    SDHubGallerySearchState.abort = null;

    if (finalMsg?.type === 'waiting') {
      if (retryCount < 5) {
        SDHubGallerySearchSetStatus({ show: true, loading: true, text: 'Waiting for gallery to finish initializing...', action: 'Cancel', progress: 0 });
        setTimeout(() => { if (seq === SDHubGallerySearchState.seq) SDHubGalleryRunSearch(retryCount + 1); }, 1000);
        return;
      }
      SDHubGallerySearchSetStatus({ show: true, loading: false, text: 'Gallery is still loading. Try again in a moment.', action: 'Dismiss' });
      return;
    }

    const images = finalMsg?.images || [],
    totalScanned = finalMsg?.total_scanned || 0,
    newlyIndexed = finalMsg?.newly_indexed || 0,
    queryLabel = SDHubGalleryFormatQueryLabel(positive, negative),
    scopeNames = selectedTabs.map(SDHubGalleryScopeLabel).join(', '),
    scopeLabel = scopeNames ? ` in ${scopeNames}` : '';

    window.SDHubGalleryAllCheckbox?.(false, false);

    const SearchTabBtn = _('SDHub-Gallery-Search-Tab-Button'),
    SearchTabCon = _('SDHub-Gallery-Search-Tab-Container'),
    wrapper = SearchTabCon?.querySelector(`.${SDHub.page}-wrapper`);

    if (!SearchTabCon || !wrapper) return;

    wrapper.innerHTML = '';

    if (images.length === 0) {
      const empty = SDHubEL('div', {
        class: 'sdhub-gallery-search-empty',
        text: `No images found matching ${queryLabel}${scopeLabel}`
      });
      wrapper.append(empty);
      SDHubGalleryResetSearchNav(SearchTabCon, 0);
    } else {
      const boxes = images.map(({ path, thumb, name }) => {
        const Fav = path.includes('?favorite') || path.includes('&favorite');
        const imgPath = path.replace(/[?&]favorite/, '').split('?')[0];
        return SDHubGalleryImgBoxes({ path: imgPath, thumb, name, fav: Fav });
      });

      const totalPages = SDHubGalleryCreateImagePages(wrapper, boxes);
      SDHubGalleryResetSearchNav(SearchTabCon, totalPages);
    }

    SDHubGallerySearchState.active = true;
    SDHubGallerySearchState.resultCount = images.length;
    SDHubGallerySearchState.lastPos = positive;
    SDHubGallerySearchState.lastNeg = negative;
    _('SDHub-Gallery-Search-Toggle-Button')?.classList.add('sdhub-search-has-results');

    if (SearchTabBtn) {
      SearchTabBtn.textContent = `Search (${images.length})`;
      SearchTabBtn.style.display = 'flex';
      _('SDHub-Gallery-Tab-Button-Row')?.append(SearchTabBtn);
    }

    SDHubGalleryTabSwitch('Search');
    SDHubGalleryTabImageCounters('Search');
    setTimeout(() => (SDHubGalleryUpdateHeight(), window.SDHubGalleryPageArrow?.()), 0);

    const indexNote = newlyIndexed > 0 ? `${newlyIndexed} indexed` : 'cached',
    matchWord = images.length === 1 ? 'match' : 'matches',
    summary = images.length > 0
      ? `Found ${images.length} ${matchWord} for ${queryLabel}${scopeLabel} (${totalScanned} scanned, ${indexNote})`
      : `No matches for ${queryLabel}${scopeLabel} (${totalScanned} scanned, ${indexNote})`;

    SDHubGallerySearchSetStatus({ show: true, loading: false, text: summary, action: 'Clear' });

  } catch (err) {
    if (err?.name === 'AbortError' || seq !== SDHubGallerySearchState.seq) return;
    SDHubGallerySearchState.abort = null;
    console.error('Search error:', err);
    SDHubGallerySearchSetStatus({ show: true, loading: false, text: 'Search failed. Check console for details.', action: 'Dismiss' });
  }
}

function SDHubGalleryClearSearch(returnToOrigin = true) {
  if (SDHubGallerySearchState.abort) {
    SDHubGallerySearchState.abort.abort();
    SDHubGallerySearchState.abort = null;
  }
  SDHubGallerySearchState.seq++;

  const isOnSearch = SDHubGalleryGetActiveTabName() === 'Search';
  if (isOnSearch) window.SDHubGalleryAllCheckbox?.(false, false);

  SDHubGallerySearchState.active = false;
  SDHubGallerySearchState.resultCount = null;
  SDHubGallerySearchState.lastPos = '';
  SDHubGallerySearchState.lastNeg = '';
  _('SDHub-Gallery-Search-Toggle-Button')?.classList.remove('sdhub-search-has-results');

  const posInput = _('SDHub-Gallery-Search-Pos-Input'),
  negInput = _('SDHub-Gallery-Search-Neg-Input'),
  SearchTabBtn = _('SDHub-Gallery-Search-Tab-Button'),
  SearchTabCon = _('SDHub-Gallery-Search-Tab-Container'),
  wrapper = SearchTabCon?.querySelector(`.${SDHub.page}-wrapper`);

  if (posInput) posInput.value = '';
  if (negInput) negInput.value = '';
  if (wrapper) wrapper.innerHTML = '';
  if (SearchTabCon) {
    SearchTabCon.classList.remove('active');
    SearchTabCon.style.display = '';
    SDHubGalleryResetSearchNav(SearchTabCon, 0);
  }
  if (SearchTabBtn) {
    SearchTabBtn.textContent = 'Search';
    SearchTabBtn.classList.remove('selected');
    SearchTabBtn.style.display = '';
  }

  SDHubGallerySearchSetStatus({ show: false, loading: false, text: '', action: '' });

  if (returnToOrigin && isOnSearch) {
    const origin = SDHubGallerySearchState.originTab,
    originBtn = origin && _(`SDHub-Gallery-${origin}-Tab-Button`);
    if (origin && originBtn && originBtn.style.display === 'flex') {
      SDHubGalleryTabSwitch(origin);
    } else {
      const fallback = Array.from($$('#SDHub-Gallery-Tab-Button-Row .sdhub-gallery-tab-button'))
        .find(b => b.id !== 'SDHub-Gallery-Search-Tab-Button' && b.style.display === 'flex');
      const m = fallback?.id?.match(/^SDHub-Gallery-(.+)-Tab-Button$/);
      if (m) SDHubGalleryTabSwitch(m[1]);
    }
  }
}