// Keep GitBucket's forms, validation, redirect hash and optional authentication providers intact.
(() => {
  const form = document.querySelector('.main-center form:is([action$="/signin"],[action$="/register"])');
  const registering = form?.action.endsWith('/register');
  const logo = document.querySelector('.main-header a.logo');
  if (!form || !logo) return;
  const root = registering ? document.createElement('div') : form.closest('.signin-form');
  if (registering) {
    form.parentNode.querySelector('h2')?.remove();
    form.before(root);
    root.classList.add('gbp-register');
    root.append(form);
    primerRegister(form);
  }
  primerAuth(root,registering ? 'Create your GitBucket account' : 'Sign in to GitBucket',form);
  root.querySelector('.panel-heading')?.remove();
  const register = root.querySelector('.panel a[href$="/register"]');
  if (register) register.before('New to GitBucket? ');
  const reset = form.querySelector('a[href$="/reset"]');
  if (reset) form.querySelector('label[for=password]').after(reset);

  form.removeAttribute('autocomplete');
  const user = form.elements.userName;
  const password = form.elements.password;
  user.autocomplete = 'username';
  user.autocapitalize = 'none';
  user.spellcheck = false;
  password.autocomplete = registering ? 'new-password' : 'current-password';
  if (!registering) {
    for (const field of [user,password]) {
      const label = form.querySelector('label[for="' + field.id + '"]');
      label.textContent = label.textContent.trim().replace(/:$/, '');
      field.after(form.querySelector('#error-' + field.id));
    }
  }
  if (registering && document.activeElement === document.body) user.focus({preventScroll:true});
})();

function primerPassword(password,label = 'password') {
  const wrap = document.createElement('div');
  wrap.className = 'gbp-password';
  const toggle = document.createElement('button');
  toggle.type = 'button';
  function visibility(show) {
    password.type = show ? 'text' : 'password';
    toggle.className = show ? 'gbp-auth-eye-closed' : 'gbp-auth-eye';
    toggle.setAttribute('aria-label',(show ? 'Hide ' : 'Show ') + label);
  }
  toggle.setAttribute('aria-controls',password.id);
  visibility(false);
  toggle.onclick = () => visibility(password.type === 'password');
  password.before(wrap);
  wrap.append(password,toggle);
}

function primerAuth(root,heading,form) {
  primerStandalone(root,heading);
  document.body.classList.add('gbp-auth');
  if (!form) return;
  const failure = root.querySelector(':scope > .alert-danger');
  // Drop the server-rendered default after rejection, leaving browser autofill alone.
  if (failure) form.elements.password?.removeAttribute('value');
  $(form).on('submit', () => {
    if (form.querySelector('[type=submit]').disabled && !$(form).data('validated')) return false;
    failure?.remove();
  });
}
