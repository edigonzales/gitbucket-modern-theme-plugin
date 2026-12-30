// Preserve GitBucket's selected checkmarks, branch URLs and merge check handlers.
(() => {
  const edit = document.querySelector('#compare-edit');
  const info = edit?.closest('.pullreq-info');
  const content = info?.closest('.content');
  const page = content?.parentElement;
  if (!page) return;
  const form = page.querySelector('#pull-request-form');
  const heading = document.createElement('h1');
  heading.className = 'gbp-compare-title';
  heading.textContent = form ? 'Open a pull request' : 'Compare changes';
  info.before(heading);
  info.classList.add('gbp-compare');
  const groups = edit.querySelectorAll(':scope > .btn-group');
  if (groups.length === 4) {
    const [baseRepo, base, headRepo, head] = groups;
    const name = group => group.querySelector('button .strong')?.textContent.trim();
    const left = name(baseRepo);
    const right = name(headRepo);
    const same = left && left === right;
    for (const node of [...edit.childNodes]) {
      if (node.nodeType === Node.TEXT_NODE && node.data.trim() === '...') node.remove();
    }
    const arrow = document.createElement('span');
    arrow.className = 'gbp-compare-arrow';
    arrow.setAttribute('role', 'img');
    arrow.setAttribute('aria-label', 'Merge into base');
    headRepo.before(arrow);
    for (const [repo, branch] of [[baseRepo, base], [headRepo, head]]) {
      const pair = document.createElement('div');
      pair.className = 'gbp-branch-pair';
      repo.before(pair);
      const error = branch.nextElementSibling;
      pair.append(repo, branch);
      if (error?.matches('.error')) pair.append(error);
    }
    edit.classList.toggle('gbp-expanded', !same);
    if (same) {
      const more = document.createElement('button');
      more.type = 'button';
      more.className = 'gbp-forks';
      const show = expanded => {
        edit.classList.toggle('gbp-expanded', expanded);
        baseRepo.hidden = headRepo.hidden = !expanded;
        more.setAttribute('aria-expanded', String(expanded));
        more.textContent = expanded ? 'Hide fork selectors' : 'Compare across forks';
      };
      more.addEventListener('click', () => show(baseRepo.hidden));
      show(false);
      info.append(more);
      if (name(base) && name(base) === name(head) && !form) info.classList.add('gbp-identical');
    }
  }

  const check = content.querySelector('#check-conflict-button');
  const result = content.querySelector('.check-conflict');
  if (check && result) {
    const status = document.createElement('div');
    status.className = 'gbp-merge-state';
    result.setAttribute('role', 'status');
    check.classList.replace('btn-primary', 'btn-default');
    const holder = check.parentElement;
    status.append(result, check);
    if (!holder.childElementCount) holder.remove();
    const state = content.querySelector('#compare-state')?.dataset;
    if (state?.canAutoMergecheck === 'false' && state.quickLoad === 'false') check.remove();
    info.append(status);
  }

  // Compare renders the form, summary, history and files as siblings of .content.
  const stats = page.querySelector(':scope > .panel:has(table.fill-width .octicon-commit)');
  if (stats) {
    stats.classList.add('gbp-compare-stats');
    const commits = stats.nextElementSibling;
    if (commits?.matches('div:has(> .muted + table)')) commits.classList.add('gbp-compare-commits');
  }
  const actions = page.querySelector(':scope > .pull-right:has(#btn-unified)');
  if (actions && page.querySelector(':scope > table.diff-outside')) {
    const files = document.createElement('div');
    files.className = 'gbp-compare-files';
    actions.before(files);
    const prefix = page.querySelector('#toggle-file-list')?.previousSibling;
    if (prefix?.nodeType === Node.TEXT_NODE && prefix.data.trim() === 'Showing') prefix.remove();
    files.append(actions, ...page.querySelectorAll(':scope > :is(#toggle-file-list,#commit-file-list,a[name^="diff-"],table.diff-outside)'));
  }
})();
