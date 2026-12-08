(() => {
  const menu = document.getElementById('menu-pages');
  if (!menu || menu.hasAttribute('data-menu-enhanced')) return;

  const groups = [
    { id: 'food', label: 'Food' },
    { id: 'drinks', label: 'Drinks' },
    { id: 'specials', label: 'Specials' },
  ].map(group => ({
    ...group,
    pages: [...menu.querySelectorAll(`.menu-page[data-menu-group="${group.id}"]`)]
      .map(article => ({ article, sheet: article.querySelector('.menu-sheet') }))
      .filter(({ sheet }) => sheet?.textContent.trim()),
  })).filter(group => group.pages.length);
  if (!groups.length) return;

  const viewer = document.createElement('div');
  viewer.className = 'menu-document';
  const controls = document.createElement('div');
  controls.className = 'menu-document-controls';
  controls.innerHTML = `
    <div class="menu-document-tabs" role="tablist" aria-label="Menu categories"></div>
    <div class="menu-document-toolbar">
      <div class="menu-document-pagination" role="group" aria-label="Menu page controls">
        <button type="button" data-step="-1" aria-controls="menu-pages" aria-label="Previous page">
          <span class="menu-document-step-word">Previous</span><span class="menu-document-step-symbol" aria-hidden="true">‹</span>
        </button>
        <label>
          <span class="menu-document-sr-only">Select a menu page</span>
          <select aria-controls="menu-pages"></select>
        </label>
        <button type="button" data-step="1" aria-controls="menu-pages" aria-label="Next page">
          <span class="menu-document-step-word">Next</span><span class="menu-document-step-symbol" aria-hidden="true">›</span>
        </button>
      </div>
      <button class="menu-document-enlarge" type="button" aria-haspopup="dialog" aria-label="Enlarge menu text" hidden>Enlarge</button>
    </div>
    <p class="menu-document-sr-only" role="status"></p>
  `;

  const tabs = controls.querySelector('.menu-document-tabs');
  const picker = controls.querySelector('select');
  const previous = controls.querySelector('[data-step="-1"]');
  const next = controls.querySelector('[data-step="1"]');
  const enlarge = controls.querySelector('.menu-document-enlarge');
  const status = controls.querySelector('[role="status"]');

  for (const group of groups) {
    group.tab = document.createElement('button');
    group.tab.type = 'button';
    group.tab.id = `menu-document-tab-${group.id}`;
    group.tab.textContent = group.label;
    group.tab.setAttribute('role', 'tab');
    tabs.append(group.tab);

    group.panel = document.createElement('section');
    group.panel.id = `menu-document-panel-${group.id}`;
    group.panel.setAttribute('role', 'tabpanel');
    group.panel.setAttribute('aria-labelledby', group.tab.id);
    group.panel.tabIndex = 0;
    group.tab.setAttribute('aria-controls', group.panel.id);
    group.panel.append(...group.pages.map(({ article }) => article));
    menu.append(group.panel);
  }

  let groupIndex = 0;
  let pageIndex = 0;

  function pageStartIsCovered() {
    return menu.getBoundingClientRect().top < controls.getBoundingClientRect().bottom;
  }

  function showPage(index, revealStart = false) {
    const { label, pages } = groups[groupIndex];
    pageIndex = Math.max(0, Math.min(index, pages.length - 1));
    for (const [pageNumber, { article }] of pages.entries()) {
      article.hidden = pageNumber !== pageIndex;
    }
    picker.value = String(pageIndex);
    previous.disabled = pageIndex === 0;
    next.disabled = pageIndex === pages.length - 1;
    status.textContent = `${label} menu, page ${pageIndex + 1} of ${pages.length}`;
    if (revealStart) viewer.scrollIntoView({ block: 'start', behavior: 'instant' });
  }

  function selectGroup(index) {
    const revealStart = viewer.isConnected && pageStartIsCovered();
    groupIndex = index;
    const group = groups[groupIndex];
    for (const category of groups) {
      const selected = category === group;
      category.tab.tabIndex = selected ? 0 : -1;
      category.tab.setAttribute('aria-selected', String(selected));
      category.panel.hidden = !selected;
    }
    picker.replaceChildren(...group.pages.map(({ article }, pageNumber) => {
      const title = article.dataset.menuPageTitle;
      const label = `${pageNumber + 1} of ${group.pages.length}`;
      return new Option(title ? `${label} — ${title}` : label, String(pageNumber));
    }));
    showPage(0, revealStart);
  }

  tabs.addEventListener('click', (event) => {
    const index = groups.findIndex(({ tab }) => tab === event.target);
    if (index !== -1 && index !== groupIndex) selectGroup(index);
  });

  tabs.addEventListener('keydown', (event) => {
    const index = groups.findIndex(({ tab }) => tab === event.target);
    if (index === -1) return;

    let nextIndex;
    switch (event.key) {
      case 'ArrowLeft': nextIndex = (index - 1 + groups.length) % groups.length; break;
      case 'ArrowRight': nextIndex = (index + 1) % groups.length; break;
      case 'Home': nextIndex = 0; break;
      case 'End': nextIndex = groups.length - 1; break;
      default: return;
    }
    event.preventDefault();
    if (nextIndex !== groupIndex) selectGroup(nextIndex);
    groups[nextIndex].tab.focus({ preventScroll: true });
  });

  function movePage(button, step) {
    const restoreFocus = document.activeElement === button;
    showPage(pageIndex + step, pageStartIsCovered());
    if (restoreFocus && button.disabled) picker.focus({ preventScroll: true });
  }

  previous.addEventListener('click', () => movePage(previous, -1));
  next.addEventListener('click', () => movePage(next, 1));
  picker.addEventListener('change', () => showPage(Number(picker.value), pageStartIsCovered()));

  selectGroup(0);
  const start = Number(menu.dataset.menuStart);
  if (Number.isInteger(start) && start > 1) showPage(start - 1);
  menu.before(viewer);
  viewer.append(controls, menu);
  menu.setAttribute('data-menu-enhanced', '');

  const preview = document.createElement('dialog');
  if (typeof preview.showModal !== 'function') return;

  preview.className = 'menu-preview';
  preview.setAttribute('aria-labelledby', 'menu-preview-title');
  preview.innerHTML = `
    <div class="menu-preview-header">
      <div class="menu-preview-heading">
        <h3 id="menu-preview-title">Menu reader</h3>
        <button type="button" class="menu-preview-close" autofocus>Close</button>
      </div>
      <div class="menu-preview-tools">
        <div role="group" aria-label="Menu zoom controls">
          <button type="button" data-zoom="out" aria-label="Zoom out">−</button>
          <button type="button" data-zoom="reset">Reset</button>
          <button type="button" data-zoom="in" aria-label="Zoom in">+</button>
        </div>
        <span class="menu-preview-scale" role="status"></span>
      </div>
    </div>
    <div class="menu-preview-viewport" tabindex="0" role="region" aria-label="Menu page text"></div>
  `;
  viewer.after(preview);
  enlarge.hidden = false;
  const close = preview.querySelector('.menu-preview-close');
  const viewport = preview.querySelector('.menu-preview-viewport');
  const zoomOut = preview.querySelector('[data-zoom="out"]');
  const zoomReset = preview.querySelector('[data-zoom="reset"]');
  const zoomIn = preview.querySelector('[data-zoom="in"]');
  const scale = preview.querySelector('.menu-preview-scale');
  const zoomLevels = [1, 1.5, 2, 3];
  let zoomIndex = 0;

  function setZoom(index, preservePosition = true) {
    const scrollRange = viewport.scrollHeight - viewport.clientHeight;
    const position = preservePosition && scrollRange > 0 ? viewport.scrollTop / scrollRange : 0;
    zoomIndex = Math.max(0, Math.min(index, zoomLevels.length - 1));
    const zoom = zoomLevels[zoomIndex];
    viewport.style.setProperty('--menu-preview-zoom', zoom);
    zoomOut.disabled = zoomIndex === 0;
    zoomIn.disabled = zoomIndex === zoomLevels.length - 1;
    scale.textContent = `${zoom * 100}%`;

    viewport.scrollTop = Math.max(0, viewport.scrollHeight - viewport.clientHeight) * position;
  }

  function stepZoom(button, step) {
    const restoreFocus = document.activeElement === button;
    setZoom(zoomIndex + step);
    if (restoreFocus && button.disabled) zoomReset.focus({ preventScroll: true });
  }

  enlarge.addEventListener('click', () => {
    viewport.replaceChildren(groups[groupIndex].pages[pageIndex].sheet.cloneNode(true));
    preview.showModal();
    setZoom(0, false);
  });
  close.addEventListener('click', () => preview.close());
  preview.addEventListener('close', () => {
    viewport.replaceChildren();
    enlarge.focus({ preventScroll: true });
  });
  zoomOut.addEventListener('click', () => stepZoom(zoomOut, -1));
  zoomReset.addEventListener('click', () => setZoom(0));
  zoomIn.addEventListener('click', () => stepZoom(zoomIn, 1));
})();
