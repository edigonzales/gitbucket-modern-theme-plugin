// Both GitBucket webhook editors use the same form and list markup.
function primerWebhookSettings(content, title) {
  const find = selector => content.querySelector(selector);
  const all = selector => content.querySelectorAll(selector);
  const add = find('a[href$="/hooks/new"], a[href$="/_hooks/new"]');
  if (add) {
    add.classList.add('gbp-rs-plus');
    title.append(add);
    for (const link of all('td .btn')) link.ariaLabel = link.classList.contains('btn-danger') ? 'Delete webhook' : 'Edit webhook';
    for (const link of all('td > a.css-truncate')) link.classList.add('gbp-rs-webhook');
  } else if (find('#ctype')) {
    title.textContent = location.pathname.endsWith('/new') ? 'New webhook' : 'Edit webhook';
    find('.panel-heading').hidden = true;
  }
}
