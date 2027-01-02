function primerStandalone(root,heading) {
  const logo = document.querySelector('.main-header a.logo');
  root.classList.add('gbp-standalone-content');
  const home = document.createElement('a');
  home.className = 'gbp-standalone-home';
  home.href = logo.href;
  home.setAttribute('aria-label','GitBucket home');
  const title = document.createElement('h1');
  title.textContent = heading;
  root.prepend(home,title);
  root.setAttribute('role','main');
  document.body.classList.add('gbp-standalone');
  return title;
}
