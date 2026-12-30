// Keep Primer's adaptive colours for GitBucket's default GitHub v2 palette.
// Pick up the selected local Prettify stylesheet, including live preview changes.
// Only copy code colours, leaving layout, diffs and the app theme alone.
$(function () {
  const link = document.querySelector('link[href*="/color-themes-for-google-code-prettify/"]');
  const previews = document.querySelectorAll('.box-content-bottom > pre.prettyprint.blob, .gbp-account pre.prettyprint, .gbp-preview');
  if (!link || !previews.length) return;
  const style = document.createElement('style');
  document.head.append(style);

  function apply() {
    style.textContent = '';
    previews.forEach(pre => pre.classList.remove('gbp-palette'));
    if (!link.sheet || link.href.includes('/github-v2.min.css')) return;
    const colors = new Map();
    function read(list) {
      for (const rule of list) {
        if (rule.cssRules) read(rule.cssRules);
        if (rule.selectorText === '.prettyprint' && rule.style.backgroundColor) {
          colors.set('bg', rule.style.backgroundColor);
        } else if (/^\.[a-z]{3}$/.test(rule.selectorText) && rule.style.color) {
          colors.set(rule.selectorText.slice(1), rule.style.color);
        }
      }
    }
    read(link.sheet.cssRules);
    if (!colors.has('bg') || !colors.has('pln')) return;
    previews.forEach(pre => pre.classList.add('gbp-palette'));
    const rules = [];
    for (const [token, color] of colors) {
      if (token === 'bg' || token === 'pln' || token === 'com') {
        rules.push('pre.gbp-palette { --code-' + token + ': ' + color + ' }');
      }
      if (token !== 'bg') rules.push('pre.prettyprint.gbp-palette .' + token + ' { color: ' + color + ' }');
    }
    style.textContent = rules.join('\n');
  }
  link.addEventListener('load', apply);
  apply();
});
