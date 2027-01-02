// Only serialize visible cell content, never the viewer controls or assistive MathML.
function primerTableData(table,format) {
  const markdown=format==='md';
  function inline(node) {
    if(node.nodeType===3) {
      // jsoup pretty-prints around <br>. Only an actual break starts a new line.
      let text=node.data.replace(/[ \t\r\n]+/g,' ');
      if(node.previousSibling?.nodeName==='BR') text=text.trimStart();
      if(node.nextSibling?.nodeName==='BR') text=text.trimEnd();
      return markdown?text.replace(/[\\*_[\]~<>$]/g,'\\$&'):text;
    }
    if(node.nodeType!==1) return '';
    if(node.matches('.gbp-inline,.gbp-math')) {
      const tex=node.querySelector('.gbp-math-inline,.gbp-math-block,pre')?.textContent || '';
      return markdown?'$'+tex+'$':tex;
    }
    if(node.matches('br')) return markdown?'<br>':'\n';
    if(node.matches('img')) return markdown?'!['+node.alt+'](<'+node.getAttribute('src')+'>)':node.alt;
    if(markdown && node.matches('code')) {
      const fence='`'.repeat(1+Math.max(0,...(node.textContent.match(/`+/g)||[]).map(run=>run.length)));
      const pad=node.textContent.includes('`')?' ':'';
      return fence+pad+node.textContent+pad+fence;
    }
    const content=Array.from(node.childNodes,inline).join('');
    if(!markdown) return content;
    if(node.matches('a[href]')) return '['+content+'](<'+node.getAttribute('href')+'>)';
    if(node.matches('kbd,sub,sup,ins')) return '<'+node.localName+'>'+content+'</'+node.localName+'>';
    const mark={strong:'**',b:'**',em:'*',i:'*',del:'~~',s:'~~'}[node.localName]||'';
    return mark+content+mark;
  }
  function cell(el) {
    let text=inline(el).trim();
    if(markdown) return text.replace(/\r?\n/g,' ').replace(/\|/g,'\\|');
    // Keep ordinary signed numbers numeric, but never export a spreadsheet formula.
    if(/^[=+@\-＝＋＠－]/.test(text) && !/^[+-]?\d+(?:[.,]\d+)?(?:e[+-]?\d+)?$/i.test(text)) text="'"+text;
    return format==='csv'?'"'+text.replace(/\r?\n/g,'\r\n').replace(/"/g,'""')+'"':text.replace(/[\r\n\t]+/g,' ');
  }
  const rows=Array.from(table.rows,row=>Array.from(row.cells,cell));
  if(markdown) {
    rows.splice(1,0,Array.from(table.rows[0].cells,c=>
      ({left:':---',center:':---:',right:'---:'})[c.style.textAlign||c.align]||'---'));
    return rows.map(r=>'| '+r.join(' | ')+' |').join('\n');
  }
  return rows.map(r=>r.join(format==='csv'?',':'\t')).join('\r\n');
}

function primerMarkdownTable(table) {
  if(!table.tHead || !table.rows.length || table.closest('.gbp-md-table')) return;
  function make(tag,cls) {
    const el=document.createElement(tag);
    el.className=cls;
    return el;
  }
  function icon(btn,name,label) {
    btn.className='gbp-mm-button gbp-mm-'+name;
    btn.setAttribute('aria-label',label);
  }
  function button(parent,name,label,click) {
    const btn=make('button','');
    btn.type='button';
    icon(btn,name,label);
    btn.onclick=click;
    parent.append(btn);
    return btn;
  }
  const box=make('div','gbp-md-table');
  const frame=make('div','gbp-table-frame');
  const scroll=make('div','gbp-table-scroll');
  const actions=make('div','gbp-mm-actions');
  const status=make('span','gbp-table-status');
  status.setAttribute('role','status');
  const dialog=make('dialog','gbp-mm-dialog gbp-table-dialog');
  const header=make('div','gbp-mm-header');
  const title=make('strong','');
  title.textContent='Table';
  header.append(title);
  dialog.setAttribute('aria-label','Table');
  dialog.append(header);
  table.before(box,dialog);
  const menu=button(box,'kebab-horizontal','Table actions',()=>disclose(menu.getAttribute('aria-expanded')!=='true'));
  function disclose(open) {
    menu.setAttribute('aria-expanded',String(open));
    if(open) document.addEventListener('pointerdown',outside,true);
    else document.removeEventListener('pointerdown',outside,true);
  }
  disclose(false);
  box.append(actions,status,frame);
  frame.append(scroll);
  scroll.append(table);
  // Keep a single disclosure open even on touch browsers that do not focus buttons.
  function outside(event) {
    if(!box.contains(event.target)) disclose(false);
  }
  box.addEventListener('focusout',e=>{
    if(e.relatedTarget && !box.contains(e.relatedTarget)) disclose(false);
  });
  box.addEventListener('keydown',e=>{
    if(e.key==='Escape' && menu.getAttribute('aria-expanded')==='true'){
      disclose(false);
      menu.focus();
      e.stopPropagation();
    }
  });
  let timer;
  function copy(name,label,format) {
    const btn=button(actions,name,label,async()=>{
      clearTimeout(timer);
      try {
        await navigator.clipboard.writeText(primerTableData(table,format));
        icon(btn,'check','Copied');
        status.textContent='Copied';
        setTimeout(()=>icon(btn,name,label),1500);
      } catch {
        status.textContent='Clipboard unavailable. Select and copy the table manually.';
        window.getSelection().selectAllChildren(table);
      }
      timer=setTimeout(()=>status.textContent='',3000);
    });
  }
  copy('copy','Copy table as TSV','tsv');
  copy('code','Copy as Markdown','md');
  button(actions,'download','Download CSV',()=>{
    const url=URL.createObjectURL(new Blob(['\uFEFF',primerTableData(table,'csv'),'\r\n'],{type:'text/csv;charset=utf-8'}));
    const link=document.createElement('a');
    link.href=url;
    link.download='table.csv';
    link.click();
    setTimeout(()=>URL.revokeObjectURL(url),30000);
  });
  let left=0;
  const expand=button(actions,'screen-full','Expand table',()=>{
    left=scroll.scrollLeft;
    disclose(false);
    dialog.append(box);
    dialog.showModal();
    update();
    scroll.focus({preventScroll:true});
  });
  const pin=button(header,'pin','Pin first column',()=>{
    pin.setAttribute('aria-pressed',String(frame.classList.toggle('pinned')));
  });
  pin.setAttribute('aria-pressed','false');
  button(header,'x','Close dialog',()=>dialog.close());
  dialog.onclose=()=>{
    dialog.before(box);
    scroll.scrollTo(left,0);
    update();
    (menu.offsetWidth?menu:expand).focus({preventScroll:true});
  };
  function shadows() {
    frame.classList.toggle('more-left',scroll.scrollLeft>1);
    frame.classList.toggle('more-right',scroll.scrollWidth-scroll.clientWidth-scroll.scrollLeft>1);
  }
  function update() {
    const wide=scroll.scrollWidth>scroll.clientWidth+1;
    const size=table.rows[0]?.cells[0]?.offsetWidth || 0;
    pin.hidden=!wide || size>scroll.clientWidth*.45;
    frame.classList.toggle('can-pin',!pin.hidden && dialog.open);
    box.classList.toggle('room',box.clientWidth-table.offsetWidth>= (menu.offsetWidth?48:150));
    if(wide || dialog.open) {
      scroll.tabIndex=0;
      scroll.setAttribute('role','region');
      scroll.setAttribute('aria-label','Table starting with '+table.rows[0].cells[0].textContent.trim().slice(0,80));
    } else {
      for(const key of ['tabindex','role','aria-label']) scroll.removeAttribute(key);
    }
    shadows();
  }
  scroll.addEventListener('keydown',event=>{
    if(event.target!==scroll || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    const step={ArrowRight:64,ArrowLeft:-64}[event.key];
    if(!step || scroll.scrollWidth<=scroll.clientWidth) return;
    event.preventDefault();
    scroll.scrollLeft+=step;
  });
  scroll.addEventListener('scroll',shadows,{passive:true});
  const observer=new ResizeObserver(update);
  observer.observe(scroll);
  observer.observe(table);
  update();
}
