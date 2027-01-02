// Keep role checks on the server and derive all paths from the signed-in header.
$(function () {
  const header = document.querySelector('.main-header');
  const host = header?.querySelector('.navbar-custom-menu img.avatar-mini')?.closest('li');
  const settings = host?.querySelector('a[href$="/_edit"]');
  const logout = host?.querySelector('a[href$="/signout"]');
  if (!settings || !logout || !window.HTMLDialogElement) return;
  const base = logout.pathname.slice(0,-'/signout'.length);
  const profile = settings.pathname.slice(0,-'/_edit'.length);
  const handle = decodeURIComponent(profile.slice(base.length + 1));
  const admin = host.querySelector('a[href$="/admin/users"]');
  const snippets = [...header.querySelectorAll('a[href]')].find(a => a.pathname === base + '/gist');
  const trigger = document.createElement('button');
  trigger.type = 'button';
  trigger.className = 'gbp-user-trigger';
  trigger.title = 'Open user navigation menu';
  trigger.setAttribute('aria-label',trigger.title + ' for ' + handle);
  trigger.setAttribute('aria-haspopup','dialog');
  trigger.setAttribute('aria-expanded','false');
  trigger.setAttribute('aria-controls','gbp-user-panel');
  const avatar = host.querySelector('img.avatar-mini');
  avatar.removeAttribute('style');
  avatar.alt = '';
  trigger.append(avatar);

  const panel = document.createElement('dialog');
  panel.id = 'gbp-user-panel';
  panel.setAttribute('aria-label','User navigation');
  panel.innerHTML = `
    <header><div><strong></strong><span></span></div>
      <button type="button" aria-label="Close"><i class="gbp-user-x" aria-hidden="true"></i></button>
    </header>
    <nav aria-label="Personal navigation"><ul></ul><ul></ul><ul></ul></nav>`;
  panel.querySelector('header').prepend(avatar.cloneNode());
  panel.querySelector('strong').textContent = handle;
  const [personal,account,session] = panel.querySelectorAll('ul');
  function link(section,href,icon,label) {
    const item = document.createElement('li');
    const anchor = document.createElement('a');
    anchor.href = href;
    const glyph = document.createElement('i');
    glyph.className = 'gbp-user-' + icon;
    glyph.setAttribute('aria-hidden','true');
    anchor.append(glyph,label);
    item.append(anchor);
    section.append(item);
  }
  link(personal,profile,'person','Your profile');
  link(personal,profile + '?tab=repositories','repo','Your repositories');
  link(personal,profile + '?tab=activity','pulse','Your activity');
  if (snippets) link(personal,snippets.pathname + profile.slice(base.length) + '/_profile','code','Your snippets');
  link(account,settings.pathname,'gear','Settings');
  link(account,profile + '/_notifications','bell','Notifications');
  if (admin) link(account,admin.pathname,'tools','Site administration');
  link(session,logout.pathname,'sign-out','Sign out');
  host.className = 'gbp-user';
  host.replaceChildren(trigger,panel);

  // The native avatar only carries the handle. Resolve the optional display name once.
  let requested = false;
  async function displayName() {
    if (requested) return;
    requested = true;
    try {
      const response = await fetch(profile,{mode:'same-origin'});
      if (!response.ok) return;
      const template = document.createElement('template');
      template.innerHTML = await response.text();
      const info = template.content.querySelector('.user-panel .info');
      if (info?.querySelector('p')?.textContent.trim() !== handle) return;
      info.querySelector('p').remove();
      const name = info.textContent.trim();
      if (name !== handle) panel.querySelector('header span').textContent = name;
    } catch { /* The handle is sufficient when the profile is unavailable. */ }
  }
  const close = panel.querySelector('button');
  const links = [...panel.querySelectorAll('a')];
  const {open} = bindPrimerDialog({host,trigger,panel,close,modal:true}, last => {
    displayName();
    links[last ? links.length - 1 : 0].focus();
  });
  trigger.onkeydown = e => {
    if (!['ArrowDown','ArrowUp'].includes(e.key)) return;
    e.preventDefault();
    open(e.key === 'ArrowUp');
  };
  panel.onkeydown = e => {
    const i = links.indexOf(document.activeElement);
    const n = links.length;
    const next = {ArrowDown:(i+1)%n,ArrowUp:i <= 0 ? n-1 : i-1,Home:0,End:n-1}[e.key];
    if (typeof next === 'number') {
      e.preventDefault();
      links[next].focus();
    } else if (e.key === ' ' && i >= 0) {
      e.preventDefault();
      links[i].click();
    }
  };
});
