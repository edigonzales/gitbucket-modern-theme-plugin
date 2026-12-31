$(function () {
  const editors = document.querySelector('.gbp-gist #editors');
  if (!editors) return;
  const form = editors.closest('form');
  const submit = form.querySelector('.submit_snippet');
  const radios = [...form.querySelectorAll('input[name=mode][type=radio]')];
  const descriptions = {
    PUBLIC: 'Visible to everyone',
    SECRET: 'Anyone with the link can view',
    PRIVATE: 'Restricted access'
  };
  // Keep the original submit control and server-provided choices.
  if (radios.length) {
    const split = document.createElement('div');
    split.className = 'gbp-gist-split';
    submit.before(split);
    const toggle = document.createElement('button');
    toggle.type = 'button';
    toggle.className = 'btn btn-success';
    toggle.innerHTML = '<span class="caret"></span>';
    toggle.setAttribute('aria-label', 'Choose visibility');
    const menu = radios[0].closest('.btn-group');
    menu.className = 'gbp-gist-options';
    menu.removeAttribute('data-toggle');
    function open(show) {
      toggle.setAttribute('aria-expanded', String(show));
      menu.hidden = !show;
      if (show) menu.querySelector(':checked')?.focus();
    }
    function update() {
      const selected = radios.find(r => r.checked);
      if (selected) submit.value = (submit.id === 'create_snippet' ? 'Create ' : 'Update ') + selected.value.toLowerCase() + ' snippet';
    }
    for (const radio of radios) {
      const label = radio.parentNode;
      label.className = '';
      const note = document.createElement('small');
      note.textContent = descriptions[radio.value] || '';
      label.append(note);
      radio.addEventListener('change', update);
      radio.addEventListener('click', e => {
        if (e.detail > 0) { open(false); toggle.focus(); }
      });
    }
    split.append(submit, toggle, menu);
    toggle.hidden = radios.length === 1;
    toggle.onclick = () => open(menu.hidden);
    document.addEventListener('click', e => { if (!split.contains(e.target)) open(false); });
    split.addEventListener('focusout', e => { if (e.relatedTarget && !split.contains(e.relatedTarget)) open(false); });
    menu.onkeydown = e => {
      if (['Escape','Enter',' '].includes(e.key)) {
        e.preventDefault();
        open(false);
        toggle.focus();
      }
    };
    open(false);
    update();
  }

  function setup(area) {
    const host = area.querySelector('.editor');
    const editor = host?.env?.editor;
    if (!editor || area.dataset.ready) return;
    area.dataset.ready = 'true';
    const name = area.querySelector('[id^="fileName-"]');
    const wrap = area.querySelector('select');
    const remove = area.querySelector('[id^="remove-"]');
    name.setAttribute('aria-label', 'Filename');
    wrap.setAttribute('aria-label', 'Line wrapping');
    remove.setAttribute('aria-label', 'Remove file');
    remove.firstElementChild.className = 'gbp-gi gbp-gist-x';
    const indent = document.createElement('select');
    indent.className = 'form-control';
    indent.setAttribute('aria-label', 'Indentation');
    for (const size of [2, 4, 8]) indent.add(new Option(size + ' spaces', size));
    indent.add(new Option('Tabs', 'tabs'));
    indent.onchange = () => {
      editor.session.setUseSoftTabs(indent.value !== 'tabs');
      editor.session.setTabSize(Number(indent.value) || 4);
    };
    wrap.before(indent);
    editor.setOptions({showPrintMargin:false, fontSize:'12px', fontFamily:getComputedStyle(host).getPropertyValue('--fontStack-monospace')});
    indent.onchange();
    const modes = ace.require('ace/ext/modelist');
    function language() {
      const mode = modes.getModeForPath(name.value || 'untitled');
      if (mode.mode !== editor.session.getMode().$id) editor.session.setMode(mode.mode);
    }
    name.addEventListener('input', language);
    language();
    editor.renderer.updateFontSize();
    const resize = new ResizeObserver(() => editor.resize());
    resize.observe(host);
    editor.on('destroy', () => resize.disconnect());
  }
  function refresh() {
    editors.querySelectorAll('[id^="editor-area-"]').forEach(setup);
  }
  refresh();
  // Added files initialise Ace in the plugin's own jQuery ready callback.
  new MutationObserver(() => $(refresh)).observe(editors, { childList:true });

  function snapshot() {
    return JSON.stringify([form.querySelector('#description').value, radios.find(r => r.checked)?.value,
      ...Array.from(editors.querySelectorAll('.editor'), el => [
        el.closest('.panel').querySelector('[id^="fileName-"]').value, el.env?.editor?.getValue()
      ])]);
  }
  const initial = snapshot();
  function warn(event) {
    if (snapshot() !== initial) {
      event.preventDefault();
      event.returnValue = '';
    }
  }
  window.addEventListener('beforeunload', warn);
  form.addEventListener('submit', e => {
    if (!e.defaultPrevented) window.removeEventListener('beforeunload', warn);
  });
});
