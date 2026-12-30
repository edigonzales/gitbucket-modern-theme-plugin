// Keep GitBucket's form, validated submit action, changelog and Dropzone handlers.
(() => {
  const title = document.querySelector('form #release-name');
  const fields = title?.parentElement;
  const submit = fields?.querySelector('input[type=submit]');
  const heading = fields?.querySelector('h3');
  const editor = fields?.querySelector('.tabbable');
  const notes = editor?.querySelector('textarea[name=content]');
  const assets = fields?.querySelector('#assets-list');
  const drop = fields?.querySelector('#drop');
  const changelog = fields?.querySelector('#insert-changelog-button');
  const action = submit?.getAttribute('formaction')?.match(/^(.+\/releases)\/(.+)\/(create|edit)$/);
  if (!action || !heading || !notes || !assets || !drop || !changelog) return;

  const [, list, ref, mode] = action;
  const editing = mode === 'edit';
  const detail = list + '/' + ref;
  const make = (tag, cls, text) => {
    const el = document.createElement(tag);
    el.className = cls;
    el.textContent = text;
    return el;
  };
  fields.className = 'gbp-release-fields';
  title.form.classList.add('gbp-release-form');
  const back = make('a', 'gbp-release-back', 'Releases');
  back.href = list;
  const name = editing ? 'Edit release' : 'New release';
  const top = make('div', 'gbp-release-heading', '');
  top.append(make('h1', '', name), make('span', 'gbp-release-ref', heading.textContent.trim().replace(/^(New|Update) release for /, '')));
  heading.replaceWith(back, top);
  document.title = document.title.replace(/^New Release/, name);
  function label(input, before, text) {
    const el = make('label', 'gbp-release-label', text);
    el.htmlFor = input.id;
    input.removeAttribute('aria-label');
    before.before(el);
  }
  label(title, fields.querySelector('#error-name') || title, 'Release title');
  title.setAttribute('aria-required', 'true');
  title.setAttribute('aria-describedby', 'error-name');
  const tools = changelog.parentElement;
  tools.className = 'gbp-changelog';
  label(notes, tools, 'Release notes');
  // Keep the input and its registered click handler. The wrapper supplies the icon.
  const insert = make('span', 'gbp-insert', '');
  changelog.before(insert);
  insert.append(changelog);
  changelog.value = 'Insert changelog';
  changelog.className = 'btn btn-default';
  const previous = tools.querySelector('label');
  if (previous) previous.textContent = 'Previous tag';

  const count = make('span', 'badge', '0');
  const header = make('h2', 'gbp-assets-heading', 'Release assets');
  header.append(count);
  assets.before(header);
  assets.classList.remove('collaborator');
  function prepare(item, published) {
    const input = item.querySelector('input[name^="file:"]');
    const file = item.querySelector('a:not(.remove)');
    const remove = item.querySelector('.remove');
    if (!input || !file || !remove) return;
    const filename = make(published ? 'a' : 'span', 'gbp-asset-name', input.value);
    if (published) {
      // The template's /_release/ URL returns 404. Use the same route as the release page.
      filename.href = detail + '/assets/' + encodeURIComponent(input.name.slice(5));
    } else {
      remove.before(make('span', 'gbp-pending', 'Pending'));
    }
    file.replaceWith(filename);
    remove.textContent = '';
    remove.title = 'Remove ' + input.value;
    remove.setAttribute('aria-label', remove.title);
    remove.addEventListener('click', event => event.preventDefault());
  }
  const update = () => { count.textContent = String(assets.children.length); };
  for (const item of assets.children) prepare(item, true);
  update();
  new MutationObserver(changes => {
    for (const change of changes) {
      for (const item of change.addedNodes) if (item.nodeName === 'LI') prepare(item, false);
    }
    update();
  }).observe(assets, { childList: true });

  drop.parentElement.removeAttribute('style');
  drop.textContent = 'Drag files here or choose files';
  drop.setAttribute('role', 'button');
  drop.tabIndex = 0;
  drop.addEventListener('keydown', event => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      drop.click();
    }
  });
  const status = make('div', 'gbp-upload-status', '');
  status.setAttribute('role', 'status');
  drop.after(status);
  function observeUploads() {
    const zone = drop.dropzone;
    if (!zone) return;
    zone.on('addedfile', () => { submit.disabled = true; });
    zone.on('totaluploadprogress', percent => {
      status.textContent = 'Uploading… ' + Math.round(percent) + '%';
    });
    zone.on('queuecomplete', () => {
      submit.disabled = false;
      status.textContent = '';
    });
  }
  if (drop.dropzone) observeUploads();
  else window.addEventListener('load', observeUploads, { once: true });

  const cancel = make('a', 'btn btn-default', 'Cancel');
  cancel.href = editing ? detail : list;
  submit.before(cancel);
  submit.value = editing ? 'Update release' : 'Publish release';
})();
