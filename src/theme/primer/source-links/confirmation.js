// Adapt the specific GitBucket 4.48 actions. Other plugins and browser navigation
// keep their own dialogs. No override of window.confirm or beforeunload.
(() => {
  if (typeof HTMLDialogElement === 'undefined' || !HTMLDialogElement.prototype.showModal) return;
  const logo = document.querySelector('.main-header a.logo');
  if (!logo) return;
  const base = logo.pathname.replace(/\/$/,'');
  const route = location.pathname.slice(base.length).replace(/\/$/,'');
  const parts = route.split('/');
  const decode = text => {
    try { return decodeURIComponent(text); } catch { return text; }
  };
  const repo = parts.slice(1,3).map(decode).join('/');
  const repoPath = base + parts.slice(0,3).join('/');
  const el = (tag,text,cls) => {
    const node = document.createElement(tag);
    if (text) node.textContent = text;
    if (cls) node.className = cls;
    return node;
  };
  let active;
  function ask(trigger,{action,name,detail,phrase,next,safe=false,run}) {
    if (active) return;
    const dialog = el('dialog',null,'gbp-confirm');
    active = dialog;
    dialog.classList.toggle('gbp-confirm-wide',!!(phrase || next));
    dialog.setAttribute('aria-labelledby','gbp-confirm-title');
    dialog.setAttribute('aria-describedby','gbp-confirm-description');
    const header = el('header');
    const title = el('h2',action + '?');
    title.id = 'gbp-confirm-title';
    const close = el('button',null,'gbp-confirm-close');
    close.setAttribute('aria-label','Close');
    header.append(title,close);
    const content = el('section');
    const description = el('div');
    description.id = 'gbp-confirm-description';
    function line(label,value) {
      const p = el('p',label);
      p.append(el('bdi',value));
      description.append(p);
    }
    if (name) line(next ? 'Current repository · ' : '',name);
    if (next) line('New repository · ',next);
    const message = el('p',detail);
    description.append(phrase ? primerBanner(message,'warning') : message);
    content.append(description);
    const footer = el('footer');
    const cancel = el('button','Cancel','btn btn-default');
    const confirm = el('button',action,'btn ' + (safe ? 'btn-primary' : 'btn-danger'));
    for (const button of [cancel,confirm,close]) button.type = 'button';
    footer.append(cancel,confirm);
    let field;
    if (phrase) {
      const label = el('label','Type ');
      field = el('input',null,'form-control');
      field.autocomplete = 'off';
      field.autocapitalize = 'off';
      field.spellcheck = false;
      label.append(el('bdi',phrase),' to confirm.',field);
      content.append(label);
      confirm.disabled = true;
      field.oninput = () => { confirm.disabled = field.value !== phrase; };
      // The field is deliberately not a form. Enter must never submit it.
      field.onkeydown = e => { if (e.key === 'Enter') e.preventDefault(); };
    }
    dialog.append(header,content,footer);
    const fallback = trigger.closest('.dropdown')?.querySelector('[data-toggle=dropdown]')
      || trigger.closest('tr')?.nextElementSibling?.querySelector('a,button');
    function dismiss() {
      dialog.close();
      dialog.remove();
      active = null;
      const target = trigger.isConnected && trigger.getClientRects().length ? trigger : fallback;
      target?.focus({preventScroll:true});
    }
    close.onclick = cancel.onclick = dismiss;
    dialog.oncancel = event => {
      event.preventDefault();
      if (!confirm.hasAttribute('aria-busy')) dismiss();
    };
    let error;
    confirm.onclick = async () => {
      if (confirm.disabled || (field && field.value !== phrase)) return;
      if (!trigger.isConnected) return dismiss();
      confirm.disabled = cancel.disabled = close.disabled = true;
      confirm.setAttribute('aria-busy','true');
      if (field) field.disabled = true;
      try {
        await run();
        dismiss();
      } catch {
        if (!error) {
          error = primerBanner(el('p','Could not complete the action. Check the current state before trying again.'),'danger');
          error.tabIndex = -1;
          content.append(error);
        }
        cancel.disabled = close.disabled = false;
        confirm.removeAttribute('aria-busy');
        if (field) {
          field.disabled = false;
          field.value = '';
        } else confirm.disabled = false;
        error.focus();
      }
    };
    const initial = safe ? confirm : cancel;
    initial.autofocus = true;
    document.body.append(dialog);
    dialog.showModal();
    initial.focus();
  }

  function stop(event) {
    event.preventDefault();
    event.stopImmediatePropagation();
  }

  // Keep validation, CSRF fields and the original POST target. The validated
  // resubmission is a jQuery event, so register before GitBucket's ready handlers.
  for (const form of document.querySelectorAll('#rename-form,#transfer-form')) {
    if (!route.endsWith('/settings/danger')) continue;
    const transfer = form.id === 'transfer-form';
    const input = form.elements.namedItem(transfer ? 'newOwner' : 'repositoryName');
    if (!input) continue;
    $(form).on('submit',event => {
      if (!$(form).data('validated')) return;
      stop(event);
      const value = input.value;
      const next = transfer ? value + '/' + decode(parts[2]) : decode(parts[1]) + '/' + value;
      ask(form.querySelector('[type=submit]'),{
        action:transfer ? 'Transfer repository' : 'Rename repository',name:repo,next,
        phrase:transfer ? repo : null,
        detail:transfer ? 'Ownership will change. You may lose access to this repository.' : 'The current repository URL will stop working.',
        run:() => {
          if (input.value !== value) throw Error();
          form.dispatchEvent(new Event('gbp-saved'));
          HTMLFormElement.prototype.submit.call(form);
        }
      });
    });
  }

  function formAction(form,button) {
    const path = form.action && new URL(form.action).pathname.slice(base.length);
    if (form.matches('#delete-form')) {
      if (path === route.replace(/\/danger$/,'/delete') && path.endsWith('/settings/delete'))
        return {action:'Delete repository',name:repo,phrase:repo,detail:'This permanently deletes the repository and its history. This cannot be undone.'};
      if (/^\/[^/]+\/_delete$/.test(path)) {
        const name = decode(path.split('/')[1]);
        return {action:'Delete account',name,phrase:name,detail:'This permanently deletes your account. This cannot be undone.'};
      }
      if (/\/releases\/.+\/delete$/.test(path))
        return {action:'Delete release',name:decode(path.split('/releases/')[1].replace(/\/delete$/,'')),detail:'This removes the release and its attached files.'};
    }
    if (form.id === 'gc-form' && path.endsWith('/settings/gc'))
      return {action:'Run garbage collection',name:repo,safe:true,detail:'This may take some time depending on the size of the repository.'};
    if (form.id === 'import-form' && path.endsWith('/upload/import')) {
      const file = form.querySelector('#file')?.files[0];
      if (!file?.name.endsWith('.sql')) return; // feedback.js explains invalid selections.
      return {action:'Import database',name:file.name,phrase:'IMPORT',detail:'All existing data will be deleted before importing. Make sure you have a backup.',
        run:() => {
          if (form.querySelector('#file').files[0] !== file) throw Error();
          HTMLFormElement.prototype.submit.call(form);
        }};
    }
    if (/\/pull\/\d+\/revert$/.test(path))
      return {action:'Create revert pull request',name:repo + ' #' + path.split('/').at(-2),safe:true,detail:'This creates a new pull request to revert the changes.'};
    if (button?.matches('.uninstall-plugin'))
      return {action:'Uninstall plugin',name:button.dataset.name,detail:'Features provided by this plugin will no longer be available.'};
  }

  // These controls have their own inline or jQuery click confirmations. Submit
  // through the browser instead, preserving form constraints and submitter.
  const buttons = 'input.uninstall-plugin, form[action$="/revert"] button[type=submit], input#save, input#update';
  function passwordButton(button) {
    return button?.matches('input#save,input#update') && button.form?.querySelector('#password')?.value
      && /\/(_edit|_edituser)$/.test(route);
  }
  let approved;
  document.addEventListener('click',event => {
    const button = event.target.closest(buttons);
    if (!button || (!passwordButton(button) && !button.matches('.uninstall-plugin,button'))) return;
    stop(event);
    button.form.requestSubmit(button);
  },true);
  document.addEventListener('submit',event => {
    const form = event.target;
    if (approved === form) return;
    const button = event.submitter || form.querySelector('[type=submit]');
    if (!button) return;
    const password = passwordButton(button);
    const config = password ? {action:'Change password',name:decode(parts.at(-2)),detail:'The current password will no longer work for this account.'}
      : formAction(form,button);
    if (!config) return;
    stop(event);
    ask(button,{...config,run:config.run || (() => {
      if (button.hasAttribute('formaction')) form.action = button.formAction;
      if (password) {
        approved = form;
        try { form.requestSubmit(button); } finally { approved = null; }
      } else HTMLFormElement.prototype.submit.call(form);
    })});
  },true);

  function linkAction(link,path) {
    if (link.matches('.delete-branch') && /\/(delete\/.+|pull\/\d+\/delete_branch)$/.test(path))
      return {action:'Delete branch',name:link.dataset.name,detail:'This removes the branch from ' + repo + '.'};
    if (link.matches('.delete') && /\/issues\/milestones\/\d+\/delete$/.test(path))
      return {action:'Delete milestone',name:link.closest('tr')?.querySelector('.milestone-title')?.textContent.trim(),
        detail:'Issues and pull requests will lose their association with this milestone.'};
    if (link.id === 'delete' && path.endsWith('/_deletegroup')) {
      const name = decode(path.split('/').at(-2));
      return {asButton:true,action:'Delete group',name,phrase:name,detail:'This permanently deletes the group. This cannot be undone.'};
    }
    if (link.id === 'delete' && /\/wiki\/.+\/_delete$/.test(path))
      return {action:'Delete wiki page',name:decode(path.split('/wiki/')[1].replace(/\/_delete$/,'')),detail:'The page will be removed from the wiki.'};
    if (/\/_?hooks\/delete$/.test(path) && link.matches('.btn-danger')) {
      let name;
      try { name = new URL(new URL(link.href).searchParams.get('url')).hostname; } catch {}
      return {action:'Delete webhook',name,detail:'Events will no longer be sent to this endpoint.'};
    }
    const match = path.match(/\/(_ssh|_gpg|_personalToken|deploykey)\/delete\/\d+$/);
    if (match && link.matches('.btn-danger')) {
      const kind = {_ssh:'SSH key',_gpg:'GPG key',_personalToken:'personal access token',deploykey:'deploy key'}[match[1]];
      // Only the title/note is safe to show. Never copy key material or token values.
      const name = (link.closest('.gbp-rs-key-row')?.querySelector('strong')
        || (link.previousElementSibling?.matches('strong') && link.previousElementSibling))?.textContent?.trim();
      if (match[1] === '_personalToken') return {asButton:true,action:'Revoke ' + kind,name,detail:'Applications using this token will lose access.'};
      return {asButton:true,action:'Delete ' + kind,name,detail:match[1] === '_gpg' ? 'This removes the public signing key from your account.' : 'Anyone using this key will lose the access it provides.'};
    }
  }

  // Retain the same AJAX endpoints and jQuery request setup as GitBucket.
  function rowAction(link) {
    const match = link.getAttribute('onclick')?.match(/^delete(Label|Priority|Field)\((\d+)\)/);
    if (!match) return;
    const [,kind,id] = match;
    const row = link.closest('tr');
    if (row?.id !== kind.toLowerCase() + '-row-' + id) return;
    const [path,title,detail] = {
      Label:['issues/labels','label','This removes the label from issues and pull requests.'],
      Priority:['issues/priorities','priority','This removes the priority from the repository.'],
      Field:['settings/issues/fields','custom field','This permanently removes the custom field.']
    }[kind];
    return {action:'Delete ' + title,name:row.dataset.name || row.querySelector('.strong')?.textContent.trim(),detail,
      run:async () => {
        const response = await $.post(repoPath + '/' + path + '/' + id + '/delete');
        if (typeof response === 'string' && response.trim().startsWith('<')) throw Error();
        row.remove(); // The existing theme observers update counts and empty states.
      }};
  }

  function commentAction(link) {
    const id = link.dataset.commentId;
    if (!/^\d+$/.test(id) || !link.querySelector('i.octicon-x')) return;
    const commit = link.closest('.commit-comment-box');
    if (!commit && !link.closest('.issue-comment-box')) return;
    return {action:'Delete comment',name:'Comment #' + id,detail:'This permanently deletes the comment.',
      run:async () => {
        const result = await $.post(repoPath + (commit ? '/commit_comments/delete/' : '/issue_comments/delete/') + id);
        if (!(Number(result) > 0)) throw Error();
        if (!commit) {
          document.getElementById('comment-' + id)?.remove();
          return;
        }
        for (const comment of document.querySelectorAll('.commit-comment-' + id)) {
          const tr = comment.closest('.not-diff');
          if (tr && !tr.previousElementSibling?.matches('.not-diff') && tr.nextElementSibling?.matches('.not-diff:has(.reply-comment)'))
            tr.nextElementSibling.remove();
          const panel = comment.closest('.panel');
          const box = comment.closest('.commit-comment-box');
          (tr || box || comment).remove();
          if (box && panel && !panel.querySelector('.commit-comment-box')) panel.remove();
        }
      }};
  }

  // A direct GET would also run from the browser's "open in new tab".
  // Expose only a button for group deletion and credential revocation.
  $(function() {
    for (const link of document.querySelectorAll('a.btn-danger[href]')) {
      if (link.origin !== location.origin || link.closest('.markdown-body,pre,code,interlis-viewer')) continue;
      const config = linkAction(link,link.pathname);
      if (!config?.asButton) continue;
      const button = el('button',link.textContent,link.className);
      button.type = 'button';
      if (link.id) button.id = link.id;
      const url = link.href;
      button.addEventListener('click',event => {
        stop(event);
        ask(button,{...config,run:() => location.assign(url)});
      },true);
      link.replaceWith(button);
    }
  });

  function handleLink(event) {
    const link = event.target.closest('a');
    if (!link || link.closest('.markdown-body,pre,code,interlis-viewer')) return;
    const ajax = rowAction(link) || commentAction(link);
    if (!(link instanceof HTMLAnchorElement)) return;
    let url;
    try { url = new URL(link.href || location.href,location.href); } catch { return; }
    const config = ajax || (url.origin === location.origin && linkAction(link,url.pathname));
    if (!config) return;
    stop(event);
    if (event.type === 'auxclick' && event.button !== 1) return;
    ask(link,{...config,run:config.run || (() => location.assign(url.href))});
  }
  document.addEventListener('click',handleLink,true);
  document.addEventListener('auxclick',handleLink,true);
})();
