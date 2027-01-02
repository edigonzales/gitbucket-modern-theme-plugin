// Each discussion editor owns its state, including editors inserted by AJAX.
$(() => {
  const root = document.querySelector('.main-header a.logo')?.pathname.replace(/\/$/, '') || '';
  const repo = location.pathname.slice(root.length).split('/').slice(1,3).join('/');
  const previewUrl = root + '/' + repo + '/_preview';
  const mod = /Mac|iPhone|iPad/.test(navigator.platform) ? '⌘' : 'Ctrl+';

  function insert(field, text, start = field.selectionStart, end = field.selectionEnd,
                  select = text.length, length = 0) {
    field.focus({preventScroll:true});
    field.setRangeText(text, start, end, 'end');
    field.setSelectionRange(start + select, start + select + length);
    field.dispatchEvent(new Event('input', {bubbles:true}));
    $(field).trigger('change');
  }

  function format(field, action, url = '') {
    const {selectionStart:start, selectionEnd:end, value} = field;
    const text = value.slice(start,end);
    if (action === 'link') {
      const dest = url.replaceAll('(', '%28').replaceAll(')', '%29');
      insert(field, '[' + text + '](' + dest + ')', start, end,
        dest ? text.length + dest.length + 4 : text ? text.length + 3 : 1);
      return;
    }
    const block = action === 'code' && text.includes('\n');
    const ticks = (text.match(/`+/g) || []).reduce((size,run)=>Math.max(size,run.length+1),block ? 3 : 1);
    const mark = action === 'bold' ? '**' : action === 'italic' ? '*' : '`'.repeat(ticks);
    const before = block ? (start && value[start-1] !== '\n' ? '\n' : '') + mark + '\n' : mark;
    const after = block ? (text.endsWith('\n') ? '' : '\n') + mark +
      (end < value.length && value[end] !== '\n' ? '\n' : '') : mark;
    insert(field, before + text + after, start, end, before.length, text.length);
  }

  function continueList(field, event) {
    if (field.selectionStart !== field.selectionEnd || field.hasAttribute('aria-activedescendant')) return;
    const head = field.value.slice(0,field.selectionStart);
    const line = head.slice(head.lastIndexOf('\n')+1);
    const match = line.match(/^(\s*)([-+*]|(\d{1,9})[.)]) (\[[ xX]\] )?(.*)$/);
    if (!match || head.split(/^\s*(?:```|~~~)/m).length % 2 === 0) return;
    const [, indent, marker, number, task, content] = match;
    event.preventDefault();
    if (!content.trim() && !field.value.slice(head.length).split('\n')[0].trim()) {
      insert(field, indent, head.length-line.length);
      return;
    }
    const next = number ? String(Number(number)+1) + marker.slice(-1) : marker;
    insert(field, '\n' + indent + next + ' ' + (task ? '[ ] ' : ''));
  }

  function attachments(box, field, help) {
    const host = field.closest('.attachable');
    const pick = host?.querySelector('.clickable');
    if (!pick) return;
    pick.textContent = 'Paste, drop or select files';
    pick.tabIndex = 0;
    pick.setAttribute('role','button');
    pick.addEventListener('keydown', e => {
      if (['Enter',' '].includes(e.key)) { e.preventDefault(); pick.click(); }
    });
    const footer = document.createElement('div');
    footer.className = 'gbp-md-footer';
    pick.before(footer);
    footer.append(pick,help);
    const status = document.createElement('div');
    status.className = 'gbp-md-status';
    status.setAttribute('role','status');
    host.after(status);
    const pending = new Map();
    const failures = new Set();
    function update() {
      const messages = [...failures];
      for (const [file, percent] of pending) messages.push('Uploading ' + file.name + ' · ' + percent + '%');
      status.textContent = messages.join(' · ');
      status.classList.toggle('failed', !!failures.size);
    }
    // Preserve GitBucket's upload URL, limits and Markdown insertion callback.
    const connected = new Set();
    function connect() {
      for (const node of [host,field,pick]) {
        const zone = node.dropzone;
        if (!zone || connected.has(zone)) continue;
        connected.add(zone);
        zone.on('addedfile', file => {
          if (!pending.size) failures.clear();
          pending.set(file,0);
          update();
        });
        zone.on('uploadprogress',(file,percent) => {
          if (pending.has(file)) pending.set(file, Math.round(percent));
          update();
        });
        zone.on('error',file => {
          failures.add(file.name + (file.size > zone.options.maxFilesize * 1024 * 1024 ?
            ' exceeds the ' + zone.options.maxFilesize + ' MB limit.' : ' could not be uploaded. Try again.'));
          file.previewElement?.remove();
          update();
        });
        zone.on('success',() => field.dispatchEvent(new Event('input',{bubbles:true})));
        zone.on('complete',file => { pending.delete(file); update(); });
      }
    }
    connect();
    setTimeout(connect,0);
    field.addEventListener('paste', e => {
      const data = e.clipboardData;
      if (!data) return;
      const images = [...data.files].filter(file => file.type.startsWith('image/'));
      const url = data.getData('text/plain').trim();
      if (images.length && field.dropzone) {
        e.preventDefault();
        e.stopImmediatePropagation();
        images.forEach(file => field.dropzone.addFile(file));
      } else if (!data.files.length && field.selectionStart !== field.selectionEnd && /^https?:\/\/[^\s<>]+$/i.test(url)) {
        e.preventDefault();
        format(field,'link',url);
      }
    },true);
    const dragging = e => e.dataTransfer.types.includes('Files');
    box.addEventListener('dragover',e => {
      if (!dragging(e)) return;
      box.classList.add('gbp-md-drag');
      e.preventDefault();
    });
    box.addEventListener('dragleave',e => {
      if (!box.contains(e.relatedTarget)) box.classList.remove('gbp-md-drag');
    });
    box.addEventListener('drop',e => {
      box.classList.remove('gbp-md-drag');
      if (!dragging(e) || !field.dropzone) return;
      e.preventDefault();
      e.stopPropagation();
      for (const file of e.dataTransfer.files) field.dropzone.addFile(file);
    },true);
  }

  function enhance(box) {
    const field = box.querySelector('textarea[name=content]');
    const tools = box.querySelector('[id^=markdown-toolbar]');
    const [write,preview] = box.querySelectorAll(':scope > .nav-tabs > li > a[data-toggle=tab]');
    const output = box.querySelector('.tab-pane > .markdown-body');
    if (!field || !tools || !write || !preview || !output || box.classList.contains('gbp-md')) return;
    box.classList.add('gbp-md');
    if (!field.value && box.closest('.gbp-new-issue')) field.style.height = '240px';
    const bar = box.querySelector('.nav-tabs');
    const group = tools.querySelector('.btn-group');
    const actions = {};
    const shortcuts = {bold:'B',italic:'I',link:'K',code:'E'};
    function add(label,icon,fn) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'gbp-md-tool gbp-md-' + icon;
      button.setAttribute('aria-label',label);
      button.onclick = fn;
      group.append(button);
      return button;
    }
    for (const button of tools.querySelectorAll('.navbar-btn')) {
      const name = button.id.replace(/^markdown-/,'').replace(/\d+$/,'');
      actions[name] = button;
      button.setAttribute('aria-label',button.title || button.dataset.originalTitle || name);
      if (shortcuts[name]) {
        button.title = button.getAttribute('aria-label') + ' (' + mod + shortcuts[name] + ')';
        button.setAttribute('aria-keyshortcuts','Control+' + shortcuts[name] + ' Meta+' + shortcuts[name]);
      }
    }
    for (const [icon,label,prefix] of [['mention','Mention a user','@'],['hash','Reference an issue or pull request','#'],['smiley','Insert emoji',':']]) {
      add(label,icon,() => {
        const space = field.selectionStart && !/\s/.test(field.value[field.selectionStart-1]);
        insert(field,(space ? ' ' : '') + prefix);
      });
    }
    const more = add('More formatting options','kebab-horizontal',() => expand(!box.classList.contains('expanded')));
    const extra = document.createElement('div');
    extra.id = 'gbp-more-' + field.id;
    extra.className = 'gbp-md-extra';
    extra.setAttribute('role','group');
    extra.setAttribute('aria-label','More formatting options');
    bar.after(extra);
    more.setAttribute('aria-controls',extra.id);
    function expand(open) {
      box.classList.toggle('expanded',open);
      more.setAttribute('aria-expanded',String(open));
      extra.hidden = !open;
      // WebKit leaves focus on the document after a pointer click.
      if (open) more.focus({preventScroll:true});
    }
    expand(false);
    const buttons = [...group.querySelectorAll('button')].filter(b => b !== more);
    // Elastic normally delays input sizing. Flush it before a quick Preview shortcut.
    field.addEventListener('input', () => $(field).triggerHandler('update'));
    let compact, measuredWidth;
    function layout() {
      if (!box.offsetWidth) return;
      const narrow = box.clientWidth < 605;
      const tiny = box.clientWidth < 286;
      const pick = box.querySelector('.attachable .clickable');
      if (pick && compact !== narrow) pick.textContent = narrow ? 'Attach files' : 'Paste, drop or select files';
      if (compact !== narrow || box.classList.contains('tiny') !== tiny) {
        box.classList.toggle('tiny',tiny);
        compact = narrow;
        box.classList.toggle('compact',compact);
        expand(false);
        for (const b of buttons) {
          if (compact && ![actions.bold,actions.italic,tiny ? null : actions.link].includes(b)) extra.append(b);
          else group.insertBefore(b,more);
        }
      }
      if (field.offsetHeight && !extra.offsetHeight) {
        if (measuredWidth !== field.clientWidth) {
          measuredWidth = field.clientWidth;
          $(field).triggerHandler('resize');
        }
        box.style.setProperty('--write-height',box.offsetHeight+'px');
      }
    }
    const observer = new ResizeObserver(layout);
    observer.observe(box);
    layout();
    tools.addEventListener('click',onTool,true);
    extra.addEventListener('click',onTool,true);
    function onTool(e) {
      const button = e.target.closest('button');
      if (!button || button === more) return;
      expand(false);
      const action = Object.keys(shortcuts).find(key=>actions[key]===button);
      if (action) {
        e.stopPropagation();
        format(field,action);
      } else if (button.classList.contains('navbar-btn')) {
        queueMicrotask(()=>field.dispatchEvent(new Event('input',{bubbles:true})));
      }
    }
    const help = document.createElement('a');
    help.className = 'gbp-md-markdown';
    help.href = 'https://docs.github.com/en/get-started/writing-on-github/getting-started-with-writing-and-formatting-on-github/basic-writing-and-formatting-syntax';
    help.target = '_blank';
    help.rel = 'noopener noreferrer';
    help.setAttribute('aria-label','Markdown formatting help');
    help.innerHTML = '<span>Markdown supported</span>';
    attachments(box,field,help);
    // Avoid Elastic's blur resize between pressing Preview and measuring the editor.
    bar.addEventListener('mousedown',e=>{
      if (e.button===0 && e.target.closest('button,a') && document.activeElement===field) e.preventDefault();
    });
    let request, saved;
    function select(view) {
      const reading = view === preview;
      if (box.classList.contains('reading') === reading) return;
      expand(false);
      if (reading) {
        layout();
        saved = [field.selectionStart,field.selectionEnd,field.scrollTop,field.style.height];
      }
      box.classList.toggle('reading',reading);
      for (const link of [write,preview]) link.setAttribute('aria-pressed',String(link===view));
      $(view).tab('show');
      if (!reading) {
        request?.abort();
        field.focus({preventScroll:true});
        field.style.height = saved[3];
        field.setSelectionRange(saved[0],saved[1]);
        field.scrollTop = saved[2];
        return;
      }
      preview.focus({preventScroll:true});
      if (!field.value.trim()) {
        output.textContent = 'Nothing to preview';
        return;
      }
      output.textContent = 'Loading preview…';
      output.setAttribute('aria-busy','true');
      request = $.post(previewUrl, {filename:'temporary.md',content:field.value,
        enableWikiLink:false,enableRefsLink:true,enableLineBreaks:true,enableTaskList:true})
        .done(html => {
          output.innerHTML = html;
          output.querySelectorAll('input').forEach(input=>input.disabled=true);
          window.prettyPrint?.();
        }).fail((xhr,reason)=>{
          if (reason==='abort') return;
          output.textContent = 'Could not load preview. Switch to Write and try again.';
        }).always(()=>output.removeAttribute('aria-busy'));
    }
    for (const link of [write,preview]) {
      link.setAttribute('role','button');
      link.setAttribute('aria-pressed',String(link===write));
      link.addEventListener('click',e=>{
        e.preventDefault();
        e.stopImmediatePropagation();
        select(link);
      },true);
      link.addEventListener('keydown',e=>{
        if (e.key===' ') {e.preventDefault();select(link);}
      });
    }
    box.addEventListener('keydown',e=>{
      if (e.isComposing || e.defaultPrevented || e.altKey) return;
      if (e.key==='Escape' && !extra.hidden) {
        e.preventDefault();
        expand(false);
        more.focus();
        return;
      }
      if (e.ctrlKey || e.metaKey) {
        if (e.shiftKey && e.key.toLowerCase()==='p') {
          e.preventDefault();
          select(box.classList.contains('reading') ? write : preview);
        } else if (e.target===field && !e.shiftKey) {
          const name = Object.keys(shortcuts).find(key=>shortcuts[key]===e.key.toUpperCase());
          if (name) {e.preventDefault(); format(field,name);}
          if (e.key==='Enter' && field.value.trim()) {
            e.preventDefault();
            const submit = box.parentElement.querySelector('input[id^=update-]') ||
              field.form?.querySelector('input[type=submit][value=Comment]');
            if (submit && !submit.disabled && submit.offsetWidth) submit.click();
          }
        }
      } else if (e.target===field && e.key==='Enter' && !e.shiftKey) continueList(field,e);
    });
  }
  function scan(node) {
    if (node.matches('.tabbable')) enhance(node);
    node.querySelectorAll('.tabbable').forEach(enhance);
  }
  scan(document.body);
  new MutationObserver(records=>{
    for (const record of records) for (const node of record.addedNodes)
      if (node.nodeType===1 && node.isConnected) scan(node);
  }).observe(document.body,{subtree:true,childList:true});
});
