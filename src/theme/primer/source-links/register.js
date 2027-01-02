function primerRegister(form) {
  const find = selector => form.querySelector(selector);
  const field = name => find('#' + name).closest('fieldset');
  const base = form.action.slice(0,-'/register'.length);
  const submit = find('[type=submit]');
  const fold = document.createElement('details');
  fold.innerHTML = '<summary><i class="gbp-auth-chevron-right" aria-hidden="true"></i>Additional profile information</summary>';
  const extra = document.createElement('div');
  extra.className = 'gbp-extra-email';
  const picture = field('avatar');
  picture.className = 'gbp-picture';
  // Move the original controls so the server's names, error slots and upload ID survive.
  fold.append(extra,field('url'),field('description'),picture);
  form.replaceChildren(field('userName'),field('mailAddress'),field('password'),field('fullName'),fold,submit);
  const signin = document.createElement('p');
  signin.innerHTML = 'Already have an account? <a>Sign in</a>';
  signin.querySelector('a').href = base + '/signin';
  form.after(signin);

  for (const [name,label] of Object.entries({userName:'Username',mailAddress:'Email address',
    password:'Password',fullName:'Full name',url:'Website',description:'Bio',avatar:'Profile picture'})) {
    find('label[for="' + name + '"]').textContent = label;
    if (!fold.contains(find('#' + name))) find('#' + name).setAttribute('aria-required','true');
  }
  find('#mailAddress').autocomplete = 'email';
  find('#mailAddress').type = 'email';
  form.addEventListener('invalid', e => {
    if (fold.contains(e.target)) fold.open = true;
  },true);
  find('#fullName').autocomplete = 'name';
  find('#url').autocomplete = 'url';
  find('#url').inputMode = 'url';
  function hint(name,text) {
    const note = document.createElement('small');
    note.id = name + '-hint';
    note.textContent = text;
    find('#' + name).setAttribute('aria-describedby',note.id);
    field(name).append(note);
  }
  hint('userName','Your username appears in your profile URL.');
  hint('password','Maximum 40 characters.');
  primerPassword(find('#password'));

  // Keep numbered controls contiguous for GitBucket's list validator.
  const add = document.createElement('button');
  add.type = 'button';
  add.className = 'btn btn-default gbp-auth-plus';
  add.textContent = 'Add email address';
  extra.append(add);
  function numberEmails() {
    extra.querySelectorAll('fieldset').forEach((row,i) => {
      const input = row.querySelector('input');
      const error = row.querySelector('span');
      input.name = input.id = 'extraMailAddresses[' + i + ']';
      error.id = 'error-extraMailAddresses_' + i;
      input.setAttribute('aria-describedby',error.id);
      const label = row.querySelector('label');
      label.htmlFor = input.id;
      label.textContent = 'Additional email ' + (i+1);
      row.querySelector('button').setAttribute('aria-label','Remove additional email ' + (i+1));
    });
  }
  add.onclick = () => {
    const row = document.createElement('fieldset');
    row.innerHTML = `<label></label><div><input class="form-control" type="email">
      <button type="button" class="gbp-auth-x"></button></div><span class="error" aria-live="polite"></span>`;
    row.querySelector('button').onclick = () => { row.remove(); numberEmails(); add.focus(); };
    add.before(row);
    numberEmails();
    row.querySelector('input').focus();
  };
  // Wait for the built-in Dropzone to initialise before replacing its trigger.
  $(function () {
    primerPicture(find,base + '/register',true,null,submit,'gbp-auth-device-camera');
    const upload = find('.gbp-auth-device-camera');
    if (upload) {
      upload.id = 'gbp-picture-upload';
      picture.querySelector('label').htmlFor = upload.id;
    }
  });
}
