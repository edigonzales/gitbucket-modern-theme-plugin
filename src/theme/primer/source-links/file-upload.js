// GitBucket registers its Dropzone ready callback after the plugin scripts.
$(function () { setTimeout(setupFileUpload, 0); });

function setupFileUpload() {
  const form = document.querySelector('#upload-form');
  const area = form?.querySelector('#upload-area');
  const zone = area?.dropzone;
  const nativeFiles = form?.querySelector('#upload-files');
  const submit = form?.querySelector('input[type=submit]');
  const panel = submit?.closest('.issue-comment-box');
  const message = panel?.querySelector('input[name=message]');
  const cancel = panel?.querySelector('a.btn');
  if (!zone || !nativeFiles || !message || !cancel || !window.HTMLDialogElement) return;

  const limit = zone.options.maxFilesize;
  area.innerHTML = `
    <div class="dz-message">
      <i class="gbp-upload-icon" aria-hidden="true"></i>
      <strong>Drag files here to add them to your repository</strong>
      <div><span>or </span><button type="button">Choose your files</button></div>
      <small>Maximum file size: ${limit} MiB per file</small>
    </div>`;
  // The existing Dropzone click handler accepts the entire .dz-message.
  // Preserve GitBucket's own success list and its uploadFiles serialization.
  nativeFiles.hidden = true;
  zone.previewsContainer = null;
  zone.options.createImageThumbnails = false;
  const queue = document.createElement('section');
  queue.className = 'gbp-upload-queue';
  queue.innerHTML = `
    <header><strong aria-live="polite"></strong><button type="button">Remove all</button></header>
    <ul></ul>`;
  area.after(queue);
  const list = queue.querySelector('ul');
  const removeAll = queue.querySelector('button');
  const rows = new Map();
  function sync() {
    queue.hidden = !rows.size;
    removeAll.hidden = rows.size < 2;
    queue.querySelector('strong').textContent = rows.size + (rows.size === 1 ? ' file' : ' files');
    // Avoid silently committing only part of the selection.
    submit.disabled = !rows.size || nativeFiles.children.length !== rows.size;
  }
  removeAll.onclick = () => {
    zone.removeAllFiles(true);
    area.querySelector('button').focus();
  };
  function icon(file) {
    if (/\.(zip|tar|gz|7z|rar)$/i.test(file.name)) return 'file-zip';
    if (/^(image|video|audio)\//.test(file.type)) return 'file-media';
    if (/\.(js|ts|java|scala|py|ili|sql|json|html|css|xml|sh|yaml|yml)$/i.test(file.name)) return 'file-code';
    return 'file';
  }
  function size(bytes) {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1048576) return (bytes / 1024).toFixed(1) + ' KiB';
    return (bytes / 1048576).toFixed(1) + ' MiB';
  }
  zone.on('addedfile', file => {
    const row = document.createElement('li');
    row.innerHTML = `
      <i class="gbp-upload-${icon(file)}" aria-hidden="true"></i>
      <div class="gbp-upload-name"></div><small>${size(file.size)}</small>
      <div class="gbp-upload-state" role="status"><progress max="100" aria-label="Uploading"></progress></div>
      <button type="button" class="gbp-upload-x"></button>`;
    row.querySelector('.gbp-upload-name').textContent = file.name;
    const remove = row.querySelector('button');
    remove.setAttribute('aria-label', 'Remove ' + file.name);
    remove.onclick = () => {
      const next = row.nextElementSibling || row.previousElementSibling;
      zone.removeFile(file);
      (next || area).querySelector('button').focus();
    };
    rows.set(file, {row, state:row.querySelector('.gbp-upload-state')});
    list.append(row);
    sync();
  });
  zone.on('uploadprogress', (file, percent) => {
    const progress = rows.get(file)?.state.querySelector('progress');
    if (progress) progress.value = percent;
  });
  zone.on('success', file => {
    // GitBucket appends one li synchronously just before this listener.
    const item = rows.get(file);
    item.native = nativeFiles.lastElementChild;
    item.state.innerHTML = '<i class="gbp-upload-check-circle" role="img" aria-label="Uploaded"></i>';
    sync();
  });
  zone.on('error', (file, error) => {
    const item = rows.get(file);
    if (!item) return;
    item.row.classList.add('gbp-upload-error');
    const reason = file.size > limit * 1048576 ? 'File exceeds the maximum size of ' + limit + ' MiB.'
      : (typeof error === 'string' && !error.includes('<') && error.length < 200 ? error : 'Upload failed.');
    item.state.innerHTML = '<i class="gbp-upload-alert" aria-hidden="true"></i>';
    item.state.append(reason + ' Remove this file to continue.');
    sync();
  });
  zone.on('removedfile', file => {
    const item = rows.get(file);
    if (!item) return;
    item.native?.remove();
    item.row.remove();
    rows.delete(file);
    sync();
  });
  sync();
  message.id = 'message';
  panel.querySelector('.panel-body > div:first-child').innerHTML = '<label for="message">Commit message</label>';
  setupCommitDialog({
    form, submit, panel, message, cancel,
    suggest: () => rows.size === 1 ? 'Add ' + rows.keys().next().value.name : 'Add files via upload',
    dirty: () => rows.size > 0
  });
}
