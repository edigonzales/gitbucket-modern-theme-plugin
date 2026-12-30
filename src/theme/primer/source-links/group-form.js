// Preserve GitBucket's validation, member lookup, upload fields and delete confirmation.
function primerGroupForm(content, base, creating, title) {
  const form = content.querySelector('#form');
  const find = selector => form.querySelector(selector);
  const make = (tag, cls, text = '') => {
    const node = document.createElement(tag);
    node.className = cls;
    node.textContent = text;
    return node;
  };
  content.querySelector(':scope > h2')?.remove();
  title.textContent = creating ? 'Create group' : 'Edit group';
  const row = find('.row');
  const fields = row.firstElementChild;
  const picture = find('#avatar').closest('fieldset');
  const list = find('#member-list');
  const members = list.closest('fieldset');
  const name = find('#groupName');
  row.classList.add('gbp-group-profile');
  row.before(make('h2','','Group profile'));
  row.after(members);
  row.replaceChildren(fields, picture);
  for (const [id,label] of Object.entries({groupName:creating ? 'Group name *' : 'Group name',url:'Website',description:'Description',avatar:'Group picture'})) {
    find('label[for="' + id + '"]').textContent = label;
  }
  const hint = make('p','help-block');
  hint.id = 'group-name-help';
  name.setAttribute('aria-describedby',hint.id);
  name.after(hint);
  if (creating) {
    name.required = true;
    const initial = make('span','gbp-initial');
    initial.setAttribute('aria-hidden','true');
    find('#avatar').append(initial);
    function preview() {
      const value = name.value.trim();
      hint.textContent = location.origin + base + (value ? encodeURIComponent(value) : 'group-name');
      initial.textContent = Array.from(value)[0]?.toUpperCase() || '?';
    }
    name.addEventListener('input',preview);
    preview();
  } else hint.textContent = 'Group names cannot be changed.';

  const heading = make('h2','','Members ');
  const count = make('span','gbp-group-count');
  heading.append(count);
  members.querySelector('label.strong').replaceWith(heading);
  const user = find('#memberName');
  const add = find('#addMember');
  const tools = make('div','gbp-member-search');
  user.placeholder = 'Find a user…';
  user.setAttribute('aria-label','Find a user');
  user.removeAttribute('style');
  const button = make('button','btn btn-default gbp-account-person-add');
  button.type = 'button';
  button.setAttribute('aria-label','Add member');
  button.append(make('span','','Add member'));
  add.hidden = true;
  tools.append(user.parentElement, button);
  list.before(tools);
  const warning = make('div','gbp-manager-warning','Keep at least one manager to manage this group.');
  warning.setAttribute('role','alert');
  list.after(warning);
  const error = find('#error-members');
  error.setAttribute('role','alert');
  const roles = new WeakMap();
  function refresh() {
    const rows = [...list.children];
    for (const item of rows) {
      if (roles.has(item)) continue;
      const link = item.querySelector('a:not(.remove)');
      const original = item.querySelector('.is_manager');
      const remove = item.querySelector('.remove');
      const img = make('img','');
      img.alt = '';
      img.src = link.pathname + '/_avatar';
      link.prepend(img);
      const select = make('select','form-control');
      select.setAttribute('aria-label','Role for ' + link.textContent);
      select.add(new Option('Member','false'));
      select.add(new Option('Manager','true'));
      select.value = original.querySelector('label.active input').value;
      original.hidden = true;
      link.after(select);
      roles.set(item,select);
      select.addEventListener('change', () => {
        // The native submit handler reads the active radio label.
        for (const input of original.querySelectorAll('input')) {
          input.checked = input.value === select.value;
          input.parentElement.classList.toggle('active',input.checked);
        }
        refresh();
      });
      remove.replaceChildren();
      remove.classList.add('gbp-account-x');
      remove.setAttribute('aria-label','Remove ' + link.textContent);
      remove.addEventListener('click', e => e.preventDefault());
    }
    count.textContent = rows.length;
    warning.hidden = rows.some(item => roles.get(item).value === 'true');
    find('#members').value = rows.map(item => $(item).data('name') + ':' + roles.get(item).value).join(',');
  }
  refresh();
  new MutationObserver(refresh).observe(list,{childList:true});
  function validateManagers(e) {
    refresh();
    if (!warning.hidden) {
      e.preventDefault();
      e.stopImmediatePropagation();
      warning.scrollIntoView({block:'nearest'});
    }
  }
  // GitBucket starts validation from the submit button's click handler.
  find('[type=submit]').addEventListener('click',validateManagers,true);
  form.addEventListener('submit',validateManagers,true);
  function addUser() {
    user.value = user.value.trim();
    if ([...list.children].some(item => String($(item).data('name')).toLowerCase() === user.value.toLowerCase())) {
      error.textContent = 'This user is already a member.';
      return;
    }
    add.click();
  }
  button.addEventListener('click',addUser);
  user.addEventListener('input', () => { error.textContent = ''; });
  user.addEventListener('keydown', e => {
    if (e.key !== 'Enter' || e.isComposing) return;
    e.preventDefault();
    if (e.repeat) return;
    const suggestions = $(user).data('typeahead');
    if (suggestions?.shown) suggestions.select();
    addUser();
  });
  const actions = find('fieldset.border-top');
  actions.classList.add('gbp-group-actions');
  const cancel = make('a','btn btn-default','Cancel');
  cancel.href = base;
  actions.append(cancel);
  const del = find('#delete');
  if (del) {
    const danger = make('section','gbp-group-danger');
    const message = make('div','');
    message.append(make('strong','','Delete this group'),make('p','','This action cannot be undone.'));
    const holder = del.parentElement;
    danger.append(message,del);
    holder.remove();
    actions.after(make('h2','','Danger Zone'),danger);
  }
}
