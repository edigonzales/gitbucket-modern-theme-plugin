// GitBucket renders the completion page on POST /reset/form and uses a native
// 404 for invalid links. Keep both responses and the original token untouched.
(() => {
  const content = document.querySelector('.main-center > .content');
  const logo = document.querySelector('.main-header a.logo');
  if (!content || !logo) return;
  const base = logo.pathname.replace(/\/$/,'');
  const route = location.pathname.slice(base.length).replace(/\/$/,'');
  const form = content.querySelector('form[action$="/reset"],form[action$="/reset/form"]');
  const invalid = /^\/reset\/form(?:\/[^/]+)?$/.test(route) &&
    content.querySelector('h1')?.textContent.trim() === 'Not Found';
  if (!invalid && content.querySelector('h2')?.textContent.trim() !== 'Reset your password') return;

  const root = document.createElement('div');
  root.className = 'gbp-reset';
  function link(path,label,primary = false) {
    const a = document.createElement('a');
    a.href = base + path;
    a.textContent = label;
    if (primary) a.className = 'btn btn-success';
    const line = document.createElement('p');
    line.append(a);
    root.append(line);
  }
  function status(icon,title,description,action,path) {
    primerAuth(root,title);
    document.title = title;
    const mark = document.createElement('i');
    mark.className = 'gbp-reset-icon gbp-reset-' + icon;
    mark.setAttribute('aria-hidden','true');
    root.querySelector('h1').before(mark);
    const message = document.createElement('p');
    message.textContent = description;
    root.append(message);
    link(path,action,true);
  }
  if (invalid) {
    status('alert','This link is no longer valid','The password reset link is invalid or has expired.',
      'Request a new link','/reset');
    link('/signin','Back to sign in');
  } else if (route === '/reset/sent') {
    status('mail','Check your email',
      'If an account matches that email address, you’ll receive a password reset link. Check your spam folder if you don’t see it.',
      'Return to sign in','/signin');
    link('/reset','Request another link');
  } else if (route === '/reset/form' && !form && content.querySelector('a[href$="/signin"]')) {
    status('check-circle','Password updated','Your password has been changed. Sign in with your new password.',
      'Sign in','/signin');
  } else if (form) {
    const email = form.elements.mailAddress;
    const password = form.elements.password;
    const input = email || password;
    const submit = form.querySelector('[type=submit]');
    const field = input?.closest('fieldset');
    if (!field || !submit) return;
    root.append(form);
    form.removeAttribute('autocomplete');
    field.classList.remove('form-group');
    input.style.removeProperty('max-width');
    input.required = true;
    const label = document.createElement('label');
    label.htmlFor = input.id;
    label.textContent = email ? 'Email address' : 'New password';
    field.replaceChildren(label,input,field.querySelector('.error'));
    if (email) {
      email.type = 'email';
      email.autocomplete = 'email';
      email.placeholder = 'name@example.com';
      const description = document.createElement('p');
      description.textContent = 'Enter the email address for your account to request a password reset link.';
      form.before(description);
      submit.value = 'Send password reset email';
    } else {
      password.autocomplete = 'new-password';
      primerPassword(password,'new password');
      const hint = document.createElement('small');
      hint.id = 'password-hint';
      hint.textContent = 'Maximum 40 characters.';
      password.setAttribute('aria-describedby',hint.id);
      field.append(hint);

      // Confirmation stays in the browser. Only GitBucket's original controls are posted.
      const second = document.createElement('fieldset');
      second.innerHTML = `<label for="confirmPassword">Confirm new password</label>
        <input id="confirmPassword" type="password" class="form-control" autocomplete="new-password"
          required aria-describedby="confirm-error">
        <span id="confirm-error" class="error" aria-live="polite"></span>`;
      field.after(second);
      const confirm = second.querySelector('input');
      primerPassword(confirm,'password confirmation');
      const error = second.querySelector('span');
      function check() {
        const matches = password.value === confirm.value;
        error.textContent = matches ? '' : 'Passwords do not match.';
        confirm.setAttribute('aria-invalid',String(!matches));
        return matches;
      }
      form.addEventListener('input', () => { if (error.textContent) check(); });
      $(form).on('submit', () => {
        if (!check()) { confirm.focus(); return false; }
      });
      submit.value = 'Reset password';
    }
    document.title = email ? 'Reset your password' : 'Choose a new password';
    primerAuth(root,document.title,form);
    link('/signin','Back to sign in');
  } else return;
  content.replaceChildren(root);
})();
