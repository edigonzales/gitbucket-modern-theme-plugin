// Reserve the entire Write panel (including wrapped tools) while Preview is visible.
(() => {
  const editor = document.querySelector(':is(.gbp-new-issue,.gbp-release-form) .tabbable');
  const description = editor?.querySelector('textarea[name=content]');
  if (!description) return;
  new ResizeObserver(() => {
    if (description.offsetHeight) editor.style.setProperty('--write-height', editor.offsetHeight + 'px');
  }).observe(editor);
})();
