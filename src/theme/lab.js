const $ = selector => document.querySelector(selector);
const frame = $('iframe');
const theme = $('#theme');
const mode = $('#mode');
const message = $('output');
const key = 'gitbucket.preview';
const pages = new Map([
  ['#repo', '/datenwerkstatt/civic-data'],
  ['#issues', '/datenwerkstatt/civic-data/issues'],
  ['#issue', '/datenwerkstatt/civic-data/issues/1'],
  ['#new', '/datenwerkstatt/civic-data/issues/new'],
  ['#diff', '/datenwerkstatt/civic-data/pull/3/files'],
  ['#baum', '/mira/interlis-viewer-demo/blob/main/Baum.ili#diagram'],
  ['#catalog', '/mira/interlis-viewer-demo/blob/main/Baum.ili#catalog'],
  ['#source', '/mira/interlis-viewer-demo/blob/main/Baum.ili#source'],
  ['#admin', '/admin/interlis'],
]);

try {
  const saved = JSON.parse(localStorage.getItem(key));
  if (['Original', 'Neutral', 'Primer'].includes(saved?.theme) &&
      ['light', 'dark', 'auto'].includes(saved.mode)) {
    theme.value = saved.theme;
    mode.value = saved.mode;
  }
} catch { /* Private browsing or invalid preference. */ }

function controls() {
  mode.parentElement.hidden = theme.value !== 'Primer';
  document.documentElement.style.colorScheme = theme.value !== 'Primer' ? 'light'
    : mode.value === 'auto' ? 'light dark' : mode.value;
}

// Validate both native injection paths before changing either. Never alter
// server settings or disable a sheet containing additional administrator CSS.
function inspect(doc) {
  const sheets = [...doc.styleSheets].filter(sheet => sheet.href
    ? sheet.href === location.origin + '/user.css'
    : sheet.ownerNode.textContent.includes('/__theme/modern.css'));
  if (sheets.length !== 2 || sheets.filter(s => s.href).length !== 1 || !sheets.every(sheet => {
    const [rule] = sheet.cssRules;
    return sheet.cssRules.length === 1 && rule.type === CSSRule.IMPORT_RULE &&
      !rule.media.length && rule.layerName == null && !rule.supportsText &&
      new URL(rule.href, doc.baseURI).href === location.origin + '/__theme/modern.css';
  })) throw Error('Preview requires the standard Neutral import. Native CSS retained.');
  const root = doc.documentElement;
  const original = ['data-color-mode', 'data-light-theme', 'data-dark-theme']
    .map(name => [name, root.getAttribute(name)]);
  const disabled = sheets.map(sheet => sheet.disabled);
  let link;
  function restore() {
    link?.remove();
    link = null;
    sheets.forEach((sheet, i) => { sheet.disabled = disabled[i]; });
    for (const [name, value] of original) {
      if (value === null) root.removeAttribute(name);
      else root.setAttribute(name, value);
    }
  }
  return () => {
    message.value = '';
    if (theme.value !== 'Primer') {
      restore();
      if (theme.value === 'Original') sheets.forEach(sheet => { sheet.disabled = true; });
      return;
    }
    Object.assign(root.dataset, { colorMode: mode.value, lightTheme: 'light', darkTheme: 'dark' });
    if (link) return;
    const next = doc.createElement('link');
    link = next;
    next.rel = 'stylesheet';
    next.href = '/__theme/primer/theme.css';
    next.onload = next.onerror = event => {
      if (doc !== frame.contentDocument || link !== next) return;
      const css = doc.defaultView.getComputedStyle(root);
      if (event.type === 'error' || !next.sheet || !css.getPropertyValue('--bgColor-default') ||
          [...next.sheet.cssRules].some(rule => rule.type === CSSRule.IMPORT_RULE && !rule.styleSheet?.cssRules.length)) {
        restore();
        message.value = 'Primer failed to load. Neutral restored.';
        return;
      }
      sheets.forEach(sheet => { sheet.disabled = true; });
    };
    doc.head.append(next);
  };
}

let apply;
function update(reset = false) {
  controls();
  try {
    if (reset) localStorage.removeItem(key);
    else localStorage.setItem(key, JSON.stringify({ theme: theme.value, mode: mode.value }));
  } catch { /* Keep the in-memory choice. */ }
  apply?.();
}
theme.onchange = mode.onchange = () => update();
$('#reset').onclick = () => {
  theme.value = 'Neutral';
  mode.value = 'light';
  update(true);
};
$('#toggle').onclick = event => {
  const hidden = $('header').classList.toggle('collapsed');
  event.target.setAttribute('aria-expanded', String(!hidden));
  event.target.textContent = hidden ? 'Show controls' : 'Hide controls';
};

// Viewer tabs and source ranges can update the fragment without a load.
const direct = $('#direct');
function currentLink() {
  const doc = frame.contentDocument;
  direct.href = doc?.location.origin === location.origin
    ? doc.location.href.replace(/;jsessionid=[^/?#;]*/i, '') : '/';
}
direct.onfocus = direct.onpointerdown = direct.onclick = currentLink;

controls();
if (window === top) {
  frame.onload = () => {
    apply = null;
    try {
      const doc = frame.contentDocument;
      if (!doc || doc.location.origin !== location.origin) throw Error('Preview limited to this server.');
      currentLink();
      apply = inspect(doc);
      apply();
    } catch (error) {
      message.value = error.message;
    }
  };
  $('#startup').remove();
  $('header').hidden = false;
  frame.src = pages.get(location.hash) ?? '/';
}
