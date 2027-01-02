// Keep repository colours. Choose the higher-contrast foreground using sRGB luminance.
function primerLabelContrast(badge) {
  const rgb = badge.style.backgroundColor.match(/\d+/g);
  if (!rgb || rgb.length !== 3) return;
  // Preserve the stored value for the picker, submitted data and colour dots.
  const bug = badge.textContent.trim().toLowerCase() === 'bug';
  badge.classList.toggle('gbp-bug-red', bug && rgb.join(',') === '252,41,41');
  if (bug) {
    badge.style.color = 'white';
    return;
  }
  const [r, g, b] = rgb.map(value => {
    const c = Number(value) / 255;
    return c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4;
  });
  badge.style.color = .2126 * r + .7152 * g + .0722 * b > .179 ? 'black' : 'white';
}

