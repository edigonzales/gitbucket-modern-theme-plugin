// Local, on-demand Prism worker. Keep plain text usable while it loads or on failure.
const primerCodeBlock=(()=>{
  const languages={
    javascript:['JavaScript','js'],typescript:['TypeScript','ts'],java:['Java','java'],
    scala:['Scala','scala'],python:['Python','py'],sql:['SQL','sql'],json:['JSON','json'],
    yaml:['YAML','yaml'],markup:['HTML','html'],xml:['XML','xml'],css:['CSS','css'],
    bash:['Bash','sh'],docker:['Dockerfile',''],diff:['Diff','diff'],interlis:['INTERLIS','ili'],
    c:['C','c'],cpp:['C++','cpp'],csharp:['C#','cs'],ruby:['Ruby','rb'],go:['Go','go'],
    rust:['Rust','rs'],kotlin:['Kotlin','kt'],ini:['INI','ini'],properties:['Properties','properties']
  };
  const aliases={js:'javascript',ts:'typescript',py:'python',yml:'yaml',html:'markup',sh:'bash',
    shell:'bash',dockerfile:'docker',patch:'diff',ili:'interlis','c++':'cpp',cs:'csharp',rb:'ruby',rs:'rust',kt:'kotlin'};
  const queue=[];
  let worker,busy=false;
  function next(){
    if(busy || !queue.length) return;
    const {pre,source,language,paint}=queue.shift();
    if(!pre.isConnected) return queueMicrotask(next);
    busy=true;
    const timeout=setTimeout(()=>finish(null),3000);
    function finish(tokens){
      clearTimeout(timeout);
      if(!tokens) { worker?.terminate(); worker=null; }
      busy=false;
      if(tokens && pre.isConnected) paint(tokens);
      next();
    }
    try {
      worker ||= new Worker('/assets/theme/vendor/prism/worker.js');
      worker.onmessage=e=>finish(e.data);
      worker.onerror=()=>finish(null);
      worker.postMessage({source,language});
    } catch { finish(null); }
  }

  function element(tag,cls){
    const el=document.createElement(tag);
    el.className=cls;
    return el;
  }
  function button(parent,name,label,click){
    const el=element('button','gbp-mm-button gbp-mm-'+name);
    el.type='button';
    el.setAttribute('aria-label',label);
    el.onclick=click;
    parent.append(el);
    return el;
  }
  function draw(pre,tokens,lines){
    const fragment=document.createDocumentFragment();
    let row=fragment;
    function line(){
      row=element('span','gbp-code-line');
      fragment.append(row);
    }
    if(lines) line();
    for(const [type,text] of tokens){
      const parts=lines?text.split('\n'):[text];
      parts.forEach((part,i)=>{
        if(i) line();
        if(!part) return;
        if(!type) return row.append(part);
        const span=element('span','gbp-token-'+type+(type==='keyword'?' kwd':''));
        span.textContent=part;
        row.append(span);
      });
    }
    if(lines && !row.hasChildNodes() && fragment.childElementCount>1) row.remove();
    pre.replaceChildren(fragment);
  }

  return function(pre){
    if(pre.closest('.gbp-render-code,.gbp-code-dialog,.linenums,.ace_editor,.gbp-graphic')) return;
    const lang=Array.from(pre.classList).find(c=>c.startsWith('lang-'))?.slice(5).toLowerCase()||'';
    const language=Object.hasOwn(aliases,lang)?aliases[lang]:lang;
    const known=Object.hasOwn(languages,language);
    const [name,ext]=known?languages[language]:['Plain text','txt'];
    // GitBucket's initial Prettify pass strips one terminal LF from a fenced payload.
    const source=pre.textContent+(pre.matches('.prettyprinted') && pre.querySelector(':scope > code')?'\n':'');
    pre.classList.remove('prettyprint','prettyprinted');
    let tokens=[['',source]];
    const box=element('div','gbp-render-code');
    pre.before(box);
    const tools=element('div','gbp-code-tools');
    const menu=element('div','gbp-code-menu');
    menu.popover='auto';
    box.append(tools,menu,pre);
    pre.tabIndex=0;
    pre.setAttribute('aria-label',name+' code');
    function copyButton(parent,target){
      let timer;
      const copy=button(parent,'copy','Copy code',async()=>{
        try{
          await navigator.clipboard.writeText(source);
          copy.classList.replace('gbp-mm-copy','gbp-mm-check');
          copy.setAttribute('aria-label','Copied!');
          clearTimeout(timer);
          timer=setTimeout(()=>{
            copy.classList.replace('gbp-mm-check','gbp-mm-copy');
            copy.setAttribute('aria-label','Copy code');
          },1500);
        } catch {
          window.getSelection().selectAllChildren(target);
          copy.setAttribute('aria-label','Code selected. Copy manually.');
        }
      });
    }
    copyButton(tools,pre);
    const more=button(tools,'kebab-horizontal','Code actions',()=>{
      if(menu.matches(':popover-open')) return menu.hidePopover();
      menu.showPopover();
      place();
      menu.firstElementChild.focus({preventScroll:true});
    });
    more.setAttribute('aria-expanded','false');
    function place(){
      const r=more.getBoundingClientRect();
      const h=menu.offsetHeight;
      menu.style.left=Math.max(6,Math.min(innerWidth-menu.offsetWidth-6,r.right-menu.offsetWidth))+'px';
      menu.style.top=Math.max(6,r.bottom+h+6>innerHeight?r.top-h-4:r.bottom+4)+'px';
    }
    menu.addEventListener('toggle',()=>{
      const open=menu.matches(':popover-open');
      more.setAttribute('aria-expanded',String(open));
      if(open){
        window.addEventListener('scroll',place,true);
        window.addEventListener('resize',place);
      } else {
        window.removeEventListener('scroll',place,true);
        window.removeEventListener('resize',place);
      }
    });
    menu.onkeydown=e=>{
      if(e.key==='Escape'){menu.hidePopover();more.focus();e.preventDefault();}
      if(['ArrowDown','ArrowUp'].includes(e.key)){
        const items=Array.from(menu.children);
        items[(items.indexOf(e.target)+(e.key==='ArrowDown'?1:-1)+items.length)%items.length].focus();
        e.preventDefault();
      }
    };
    menu.onfocusout=e=>{if(e.relatedTarget && !menu.contains(e.relatedTarget) && e.relatedTarget!==more) menu.hidePopover();};
    function item(icon,label,action){
      const el=button(menu,icon,label,()=>{
        menu.hidePopover();
        more.focus({preventScroll:true});
        action();
      });
      el.textContent=label;
      return el;
    }
    function download(){
      const link=document.createElement('a');
      link.download=ext?'example.'+ext:'Dockerfile';
      link.href=URL.createObjectURL(new Blob([source],{type:ext?'text/plain;charset=utf-8':'application/octet-stream'}));
      link.click();
      setTimeout(()=>URL.revokeObjectURL(link.href),30000);
    }
    const wrap=item('wrap','Wrap lines',()=>{
      wrap.setAttribute('aria-pressed',String(pre.classList.toggle('wrapped')));
      update();
    });
    wrap.setAttribute('aria-pressed','false');
    item('download','Download code',download);
    let expanded;
    item('screen-full','Expand code',()=>{
      const dialog=element('dialog','gbp-mm-dialog gbp-code-dialog');
      dialog.setAttribute('aria-label',name+' code');
      const header=element('div','gbp-mm-header');
      const title=element('strong','');
      title.textContent=name;
      header.append(title);
      const view=expanded=element('pre','gbp-code-view');
      view.tabIndex=0;
      view.classList.toggle('wrapped',pre.classList.contains('wrapped'));
      const numbers=button(header,'number','Line numbers',()=>{
        numbers.setAttribute('aria-pressed',String(view.classList.toggle('numbered')));
      });
      numbers.setAttribute('aria-pressed','false');
      const toggle=button(header,'wrap','Wrap lines',()=>{
        toggle.setAttribute('aria-pressed',String(view.classList.toggle('wrapped')));
      });
      toggle.setAttribute('aria-pressed',String(view.classList.contains('wrapped')));
      copyButton(header,view);
      button(header,'download','Download code',download);
      button(header,'x','Close dialog',()=>dialog.close());
      dialog.append(header,view);
      box.after(dialog);
      draw(view,tokens,true);
      dialog.onclose=()=>{expanded=null;dialog.remove();more.focus({preventScroll:true});};
      dialog.showModal();
      view.focus({preventScroll:true});
    });
    function edges(){
      box.classList.toggle('more-left',pre.scrollLeft>1);
      box.classList.toggle('more-right',pre.scrollWidth>pre.clientWidth+pre.scrollLeft+1);
    }
    function update(){
      edges();
      // Reserve a row only if an action could obscure the first line.
      const range=document.createRange();
      range.selectNodeContents(pre);
      const rects=range.getClientRects();
      const rect=rects[0];
      const bounds=pre.getBoundingClientRect();
      const room=bounds.right-tools.offsetWidth-18;
      const collides=pre.scrollWidth>pre.clientWidth+1 || (rect && Array.from(rects)
        .some(r=>r.top<rect.top+22 && r.right>room));
      box.classList.toggle('gbp-code-above',Boolean(collides));
    }
    pre.addEventListener('scroll',edges,{passive:true});
    new ResizeObserver(update).observe(pre);
    function paint(result){
      tokens=result;
      draw(pre,tokens,false);
      if(expanded) draw(expanded,tokens,true);
      update();
    }
    paint(tokens);
    if(known && source.length<=100000){ queue.push({pre,source,language,paint}); next(); }
  };
})();
