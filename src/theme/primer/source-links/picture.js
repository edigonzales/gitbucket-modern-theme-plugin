function primerPicture(find, base, creating, avatar, save, buttonIcon = 'gbp-account-pencil') {
  const box = find('#avatar');
  if (!box || !window.Dropzone) return;
  const current = box.querySelector('img') || document.createElement('img');
  current.alt = '';
  if (creating) current.hidden = true;
  else current.src = avatar;
  box.prepend(current);
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'btn btn-default ' + buttonIcon;
  button.textContent = creating ? 'Upload' : 'Edit';
  box.after(button);
  const original = find('#clickable');
  const clear = find('[name=clearImage]');
  const fileId = find('[name=fileId]');
  // The native uploader removes its trigger after success, and is missing
  // entirely for existing pictures. Use one persistent Dropzone for both.
  original?.dropzone?.destroy();
  original?.remove();
  const status = document.createElement('div');
  status.setAttribute('role', 'status');
  button.after(status);
  const upload = new Dropzone(button, {
    url: base.slice(0, base.lastIndexOf('/')) + '/upload/image',
    acceptedFiles: 'image/*', parallelUploads: 1, createImageThumbnails: false,
    previewsContainer: false
  });
  let preview;
  upload.on('addedfile', () => {
    save.disabled = true;
    button.disabled = true;
    status.textContent = 'Uploading…';
  });
  upload.on('success', (file, id) => {
    fileId.value = id;
    current.hidden = false;
    button.textContent = 'Edit';
    if (clear) clear.checked = false;
    if (preview) URL.revokeObjectURL(preview);
    preview = URL.createObjectURL(file);
    current.src = preview;
    status.textContent = creating ? 'Picture ready.' : 'Save changes to apply the new picture.';
  });
  upload.on('error', () => status.textContent = 'Upload failed. Choose another image.');
  upload.on('complete', () => {
    save.disabled = false;
    button.disabled = false;
  });
  clear?.addEventListener('change', () => {
    if (clear.checked) {
      fileId.value = '';
      current.src = avatar;
      status.textContent = '';
    }
    current.hidden = clear.checked;
  });
}
