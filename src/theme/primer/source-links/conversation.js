// Only the PR conversation supplies both the sidebar and the async merge guide.
(() => {
  const tab = document.querySelector('#pullreq-tab + .tab-content');
  const comments = tab?.querySelector('#comment-list');
  if (!comments) return;

  const labels = tab.querySelector('.col-md-3 > .label-list');
  if (labels) {
    const syncLabels = () => {
      const colors = new Map(Array.from(labels.querySelectorAll('.issue-label'),
        label => [label.textContent.trim(), label.style]));
      for (const code of comments.querySelectorAll('.discussion-item-add-label > .discussion-item-header > code')) {
        const style = colors.get(code.textContent.trim());
        code.classList.toggle('gbp-event-label', Boolean(style?.backgroundColor));
        code.style.backgroundColor = style?.backgroundColor || '';
        code.style.color = style?.color || '';
      }
    };
    syncLabels();
    const observer = new MutationObserver(syncLabels);
    observer.observe(labels, { childList: true });
    observer.observe(comments, { childList: true });
  }

  // GitBucket replaces the guide after its conflict check. Preserve all
  // distinct details, including permission messages and links.
  const guide = tab.querySelector('.check-conflict');
  if (!guide) return;
  const checkSummary = () => {
    const title = guide.querySelector('#merge-pull-request .merge-indicator-success + .strong');
    const detail = title?.nextElementSibling;
    if (detail?.matches('.small') && !detail.childElementCount &&
        title.textContent.trim() === detail.textContent.trim()) detail.hidden = true;
  };
  checkSummary();
  new MutationObserver(checkSummary).observe(guide, { childList: true });
})();
