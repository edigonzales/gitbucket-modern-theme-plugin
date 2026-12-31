function setupPrimerAce(host, editor) {
  host.classList.add("gbp-ace");
  editor.setOptions({showPrintMargin:false, fontSize:'12px', fontFamily:getComputedStyle(host).getPropertyValue('--fontStack-monospace')});
  editor.renderer.updateFontSize();
  const resize = new ResizeObserver(() => editor.resize());
  resize.observe(host);
  editor.on('destroy', () => resize.disconnect());
}
