function primerBanner(box,type) {
  if (box.closest('interlis-viewer,.markdown-body,.markdown-body-container') || box.matches('.gbp-banner,#saved-info')) return box;
  const symbol = {info:'info',warning:'alert',danger:'stop',success:'check-circle'}[type];
  box.classList.remove('alert-info','alert-error');
  box.classList.add('alert','alert-' + type,'gbp-banner');
  box.setAttribute('role',type === 'danger' || type === 'warning' ? 'alert' : 'status');
  for (const key of ['background-color','color','border-color','font-size','line-height']) box.style.removeProperty(key);
  const icon = document.createElement('i');
  icon.className = 'gbp-banner-icon gbp-feedback-' + symbol;
  icon.setAttribute('aria-hidden','true');
  box.prepend(icon);
  const close = box.querySelector(':scope > button.close');
  if (close) {
    close.textContent = '';
    close.classList.add('gbp-feedback-x');
    close.setAttribute('aria-label','Dismiss');
  }
  return box;
}

// GitBucket 4.48 uses alert-info for both informational content and flash results.
(() => {
  function variant(box) {
    if (box.matches('.alert-error,.alert-danger')) return 'danger';
    if (box.matches('.alert-warning')) return 'warning';
    if (box.matches('.alert-success')) return 'success';
    const text = box.textContent.replace(/^\s*×/,'').trim();
    if (/\/pull\/\d+/.test(location.pathname) && text.startsWith("Merge branch '")) return 'success';
    if (box.closest('.signin-form') || !box.querySelector(':scope > .close')) return 'info';
    if (text === 'This patch was not able to be reversed.') return 'danger';
    if (/^(?:System settings|Repository settings|Repository default branch|Account information) has been updated\.$/.test(text)
        || /^(?:Garbage collection has been executed|All plugins were reloaded|Tag added|Branch created)\.$/.test(text)
        || (/\/_?hooks\/?$/.test(location.pathname) && /^Webhook .+ (created|updated|deleted)$/i.test(text))
        || (/\/admin\/plugins\/?$/.test(location.pathname) && text.endsWith(' was uninstalled.'))) return 'success';
    return 'info';
  }

  // Keep field errors in GitBucket's own nodes so displayErrors and clearing still work.
  function fieldFor(form,message) {
    const key = message.id.slice(6);
    const name = key.replace(/_(\d+)$/, '[$1]');
    const field = form.elements.namedItem(name) || form.elements.namedItem(key.replaceAll('_','.'));
    return field instanceof HTMLElement ? field : field?.[0];
  }

  function associate(field,message) {
    const ids = new Set((field.getAttribute('aria-describedby') || '').split(/\s+/).filter(Boolean));
    ids.add(message.id);
    field.setAttribute('aria-describedby',[...ids].join(' '));
    message.classList.add('gbp-field-message');
    if (!message.hasAttribute('role')) message.setAttribute('aria-live','polite');
    // Only move plain siblings, leaving compound controls and custom layouts intact.
    const wrapper = message.parentElement;
    if (field.closest('.input-group,label') || !field.matches('input:not([type=hidden],[type=checkbox],[type=radio]),textarea,select')) return;
    if (message.nextElementSibling === field) field.after(message);
    else if (wrapper.matches('div') && wrapper.childElementCount === 1 && wrapper.nextElementSibling === field) {
      field.after(wrapper);
    }
  }

  function invalid(field,on) {
    field.classList.toggle('gbp-feedback-invalid',on);
    field.setAttribute('aria-invalid',String(on));
  }

  const watched = new WeakSet();
  function fields(form) {
    if (watched.has(form)) return;
    watched.add(form);
    function sync() {
      let first;
      let count = 0;
      for (const message of form.querySelectorAll('span.error[id^="error-"]')) {
        const field = fieldFor(form,message);
        if (!field) continue;
        if (!message.classList.contains('gbp-field-message')) associate(field,message);
        const failed = !!message.textContent.trim();
        if (failed || field.classList.contains('gbp-feedback-invalid')) invalid(field,failed);
        if (!failed) continue;
        count++;
        const fold = field.closest('details');
        if (fold) fold.open = true;
        if (!first && field.getClientRects().length && !field.disabled) first = field;
      }
      // A single summary helps locate multiple errors in long settings forms.
      const summary = form.querySelector(':scope > .gbp-field-summary');
      if (count > 1 && form.closest('.gbp-rs')) {
        if (!summary) {
          const notice = document.createElement('div');
          notice.className = 'gbp-field-summary';
          notice.textContent = 'Check the highlighted fields before saving.';
          form.prepend(primerBanner(notice,'danger'));
        }
      } else summary?.remove();
      first?.focus();
    }
    sync();
    new MutationObserver(records => {
      if (records.some(r => (r.target.parentElement?.closest('span.error') || r.target.matches?.('span.error')))) sync();
    }).observe(form,{childList:true,subtree:true,characterData:true});
  }

  function inline(anchor) {
    const node = document.createElement('span');
    node.hidden = true;
    anchor.after(node);
    let timer;
    return (text = '',success = false) => {
      clearTimeout(timer);
      node.hidden = !text;
      node.className = 'gbp-inline-feedback gbp-feedback-' + (success ? 'check-circle' : 'stop');
      node.setAttribute('role',success ? 'status' : 'alert');
      node.textContent = text;
      if (success) timer = setTimeout(() => { node.hidden = true; node.textContent = ''; },3000);
    };
  }

  function fieldError(field,text) {
    const id = 'error-' + (field.name || field.id).replaceAll('.','_');
    let message = document.getElementById(id);
    if (!message) {
      message = document.createElement('span');
      message.className = 'error';
      message.id = id;
      field.after(message);
    }
    associate(field,message);
    invalid(field,true);
    message.textContent = text;
    field.focus();
    field.addEventListener('input',() => {
      if (message.textContent === text) {
        message.textContent = '';
        invalid(field,false);
      }
    },{once:true});
  }

  // Capture only invalid input. Valid submissions still use GitBucket's original
  // handlers, including the destructive import confirmation and CSRF handling.
  function guard(target,event,check) {
    target?.addEventListener(event,e => {
      const failure = check();
      if (!failure) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      fieldError(...failure);
    },true);
  }

  function actions() {
    const find = id => document.getElementById(id);
    const file = find('import-form')?.querySelector('#file');
    if (file) guard(file.form,'submit',() => {
      if (!file.value) return [file,'Choose an SQL file to import.'];
      if (!file.value.endsWith('.sql')) return [file,'Choose a file with the .sql extension.'];
    });
    const send = find('sendTestMail');
    const hook = find('test-hook');
    const save = document.querySelector('form[name=branchProtection] .js-submit-btn');
    if (send) {
      const address = find('testAddress');
      const row = send.parentElement;
      const label = document.createElement('label');
      label.htmlFor = address.id;
      label.textContent = 'Send test mail to';
      row.className = 'gbp-test-mail';
      address.classList.add('form-control');
      send.classList.add('btn','btn-default');
      row.replaceChildren(label,address,send);
    }
    const mailResult = send && inline(send);
    const hookResult = hook && inline(hook);
    const saved = find('saved-info');
    const branchResult = save && saved && inline(save);
    guard(send,'click',() => {
      mailResult();
      for (const [id,label] of [['smtpHost','SMTP host'],['testAddress','Destination']]) {
        if (!find(id).value.trim()) return [find(id),label + ' is required.'];
      }
    });
    guard(hook,'click',() => {
      hookResult();
      const url = hook.form.elements.namedItem('url');
      if (!/^https?:\/\/.+/.test(url.value)) return [url,'Enter a URL starting with http:// or https://.'];
    });
    if (send || hook || branchResult) $.ajaxPrefilter(options => {
      const url = new URL(options.url,location.href);
      if (url.origin !== location.origin) return;
      const path = url.pathname;
      if (send && path.endsWith('/admin/system/sendmail')) {
        options.success = data => {
          const ok = typeof data === 'string' && data.startsWith('Test mail has been sent to:');
          mailResult(ok ? data : 'Test email failed. Check the SMTP settings and try again.',ok);
        };
        options.error = () => mailResult('Could not send the test email. Please try again.');
      } else if (hook && /\/_?hooks\/test$/.test(path)) {
        options.error = () => {
          $('#test-report-modal').modal('hide');
          hookResult('Webhook test failed. Check the connection and try again.');
        };
      } else if (branchResult && options.type === 'PATCH' && path.includes('/branches/')) {
        branchResult();
        options.success = () => {
          branchResult(saved.textContent.trim(),true);
          save.form.dispatchEvent(new Event('gbp-saved'));
        };
        options.error = () => branchResult('Could not save branch protection. Please try again.');
      }
    });

    // GitBucket registers this sortable after the plugin scripts in the footer.
    const rows = $('#priorities-table tbody');
    function priorityFeedback() {
      const result = inline(find('priorities-table'));
      const url = location.pathname.replace(/\/$/,'') + '/reorder';
      rows.sortable('option','update',() => {
        const order = rows.find('tr.priority-row').map((_,row) => row.id.replace('priority-row-','')).get().join(',');
        result();
        $.post(url,{order}).fail(() => result('Could not save the order. Move a priority to try again.'));
      });
    }
    if (rows.hasClass('ui-sortable')) priorityFeedback();
    else rows.one('sortcreate',priorityFeedback);
  }

  // Track only the form that made each validation request, including dynamic forms.
  $(function() {
    for (const box of document.querySelectorAll('.alert')) primerBanner(box,variant(box));
    for (const form of document.querySelectorAll('form[validate=true]')) fields(form);
    $(document).on('ajaxSend',(_event,xhr,options) => {
      const url = new URL(options.url,location.href).href;
      if (!url.endsWith('/validate')) return;
      const form = Array.from(document.querySelectorAll('form[validate=true]'))
        .find(item => item.action + '/validate' === url && item.querySelector('[type=submit]:disabled'));
      if (!form) return;
      fields(form);
      form.querySelector(':scope > .gbp-validation-failure, :scope > .gbp-field-summary')?.remove();
      xhr.fail(() => {
        form.querySelectorAll('[type=submit]').forEach(button => { button.disabled = false; });
        const failure = document.createElement('div');
        failure.className = 'alert alert-danger gbp-validation-failure';
        failure.textContent = 'Unable to validate the form. Please try again.';
        failure.tabIndex = -1;
        primerBanner(failure,'danger');
        form.prepend(failure);
        failure.focus();
      });
    });
    actions();
  });
})();
