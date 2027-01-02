// Shared by Markdown images, Mermaid diagrams and display formulas.
function graphicElement(tag, cls) {
  const el=document.createElement(tag);
  el.className=cls;
  return el;
}
function graphicIcon(el,name,label) {
  el.className='gbp-mm-button gbp-mm-'+name;
  el.setAttribute('aria-label',label);
}
function graphicControl(parent,name,label,action) {
  const el=graphicElement('button','');
  el.type='button';
  graphicIcon(el,name,label);
  el.onclick=action;
  parent.append(el);
  return el;
}

function graphicViewport(output,image,nav,dialog,subject,enabled) {
  let scale=1, fitting=false;
  function fitScale() {
    return Math.min(1,output.clientWidth/image.naturalWidth,
      (dialog.open?output.clientHeight:Math.min(560,innerHeight*.7))/image.naturalHeight);
  }
  function zoom(value,x=output.clientWidth/2,y=output.clientHeight/2) {
    if(!enabled() || output.hidden || !output.clientWidth) return;
    const old=image.getBoundingClientRect(), r=output.getBoundingClientRect();
    const u=old.width?(x+r.left-old.left)/old.width:.5;
    const v=old.height?(y+r.top-old.top)/old.height:.5;
    // Fit may go below manual zoom range for wide models on a phone.
    scale=fitting ? value : Math.min(4,Math.max(.25,value));
    image.style.width=(image.naturalWidth*scale)+'px';
    percent.textContent=Math.max(1,Math.round(scale*100))+'%';
    less.disabled=scale<=.25;
    more.disabled=scale>=4;
    fit.setAttribute('aria-pressed',String(fitting));
    output.scrollTo(fitting?0:image.clientWidth*u-x,fitting?0:image.clientHeight*v-y);
  }
  function manual(value,x,y) { fitting=false; zoom(value,x,y); }
  function contain() { fitting=true; zoom(fitScale()); }
  const less=graphicControl(nav,'dash','Zoom out',()=>manual(scale-.25));
  const percent=graphicControl(nav,'percent','Reset to 100%',()=>manual(1));
  const more=graphicControl(nav,'plus','Zoom in',()=>manual(scale+.25));
  const fit=graphicControl(nav,'fit','Fit '+subject,contain);
  output.addEventListener('wheel',e=>{
    if(!enabled()) return;
    if(!e.ctrlKey && !e.metaKey) return;
    e.preventDefault();
    const r=output.getBoundingClientRect();
    manual(scale*Math.exp(-e.deltaY*.005),e.clientX-r.left,e.clientY-r.top);
  },{passive:false});
  output.onkeydown=e=>{
    if(!enabled()) return;
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    switch(e.key) {
      case '+': case '=': more.click(); break;
      case '-': less.click(); break;
      case '0': percent.click(); break;
      case 'f': contain(); break;
      default: return; // Native arrow-key scrolling.
    }
    e.preventDefault();
  };
  let drag;
  output.onpointerdown=e=>{
    if(e.pointerType==='touch' || e.button!==0) return;
    output.setPointerCapture(e.pointerId);
    drag=[output.scrollLeft+e.clientX,output.scrollTop+e.clientY];
  };
  output.onpointermove=e=>{if(drag) output.scrollTo(drag[0]-e.clientX,drag[1]-e.clientY);};
  output.onlostpointercapture=()=>{drag=null;};
  // Keep one-finger scrolling native. Take over only a two-finger gesture.
  let pinch;
  const distance=(a,b)=>Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY);
  output.addEventListener('touchstart',e=>{
    if(!enabled()) return;
    pinch=e.touches.length===2?scale/Math.max(1,distance(...e.touches)):0;
    if(pinch) e.preventDefault();
  },{passive:false});
  output.addEventListener('touchmove',e=>{
    if(!pinch || e.touches.length!==2) return;
    e.preventDefault();
    const [a,b]=e.touches,r=output.getBoundingClientRect();
    manual(distance(a,b)*pinch,(a.clientX+b.clientX)/2-r.left,(a.clientY+b.clientY)/2-r.top);
  },{passive:false});
  return {
    state:()=>({scale,fitting}),
    restore:state=>{ ({scale,fitting}=state); },
    refresh:()=>zoom(fitting?fitScale():scale),
    resize:()=>{ if(fitting && !output.hidden) contain(); },
    contain
  };
}

// The sandbox supplies an inert image. Manipulate only its viewport here.
function primerGraphicViewer(box, node, output, image, message, source, kind) {
  const math=kind==='math';
  const subject=math?'formula':'diagram';
  const copyLabel=math?'Copy LaTeX':'Copy Mermaid code';
  const actions=graphicElement('div','gbp-mm-actions');
  const nav=graphicElement('div','gbp-mm-nav');
  const dialog=graphicElement('dialog','gbp-mm-dialog');
  const header=graphicElement('div','gbp-mm-header');
  const heading=graphicElement('strong','');
  heading.textContent=math?'Formula':'Mermaid diagram';
  header.append(heading);
  dialog.setAttribute('aria-label',heading.textContent);
  dialog.append(header);
  box.after(dialog);
  const home=document.createComment('diagram');
  box.before(home);
  box.append(actions,message,output,node,nav);
  // On small screens reveal the controls on demand, above the equation.
  let menu;
  function disclose(open) {
    menu.setAttribute('aria-expanded',String(open));
    if (!open && actions.contains(document.activeElement)) menu.focus();
  }
  if(math) {
    menu=graphicControl(box,'kebab-horizontal','Formula actions',()=>disclose(menu.getAttribute('aria-expanded')!=='true'));
    actions.before(menu);
    disclose(false);
    box.addEventListener('focusout',e=>{
      if(!box.contains(e.relatedTarget)) menu.setAttribute('aria-expanded','false');
    });
    box.addEventListener('keydown',e=>{
      if(e.key==='Escape' && menu.getAttribute('aria-expanded')==='true') {
        e.stopPropagation();
        disclose(false);
        menu.focus();
      }
    });
  }
  image.draggable=false;
  let width, showSource=false, available=false, previous, savedSvg;
  const viewport=graphicViewport(output,image,nav,dialog,subject,()=>available && (!math || dialog.open));
  function refresh() {
    node.hidden=available && !showSource;
    output.hidden=nav.hidden=!node.hidden;
    image.hidden=output.hidden;
    download.disabled=toggle.disabled=!available;
    graphicIcon(toggle,showSource?'eye':'code',showSource?'Show '+subject:'Show source');
    if(math && !dialog.open) {
      nav.hidden=true;
      image.style.width=width || '';
      return;
    }
    if (!output.hidden) viewport.refresh();
  }
  const toggle=graphicControl(actions,'code','Show source',()=>{showSource=!showSource;refresh();});
  let timer;
  const copy=graphicControl(actions,'copy',copyLabel,async()=>{
    try {
      await navigator.clipboard.writeText(source);
      graphicIcon(copy,'check','Copied');
      clearTimeout(timer);
      timer=setTimeout(()=>graphicIcon(copy,'copy',copyLabel),1600);
    } catch {
      showSource=true;
      refresh();
      window.getSelection().selectAllChildren(node);
    }
  });
  const download=graphicControl(actions,'download','Download SVG',()=>{
    if (!savedSvg) return;
    const url=URL.createObjectURL(new Blob([savedSvg],{type:'image/svg+xml;charset=utf-8'}));
    const a=document.createElement('a');
    a.download=math?'formula.svg':'mermaid-'+source.trim().split(/\s/)[0].replace(/[^a-z0-9-]/gi,'').slice(0,40)+'.svg';
    a.href=url;
    a.click();
    setTimeout(()=>URL.revokeObjectURL(url),30000);
  });
  const expand=graphicControl(actions,'screen-full','Expand '+subject,()=>{
    if(math) disclose(false);
    previous={...viewport.state(),left:output.scrollLeft,top:output.scrollTop};
    expand.hidden=true;
    dialog.append(box);
    dialog.showModal();
    viewport.restore({fitting:true,scale:1});
    refresh();
    if (!output.hidden) output.focus({preventScroll:true});
  });
  if(document.fullscreenEnabled) {
    const full=graphicControl(header,'screen-full','Full screen',async()=>{
      try {
        if(document.fullscreenElement) await document.exitFullscreen();
        else await box.requestFullscreen();
      } catch { message.textContent='Full screen unavailable.'; }
    });
    // Browsers do not allow requesting fullscreen on a dialog itself.
    box.onfullscreenchange=()=>{
      const active=document.fullscreenElement===box;
      (active?actions:header).insertBefore(full,active?null:header.lastElementChild);
      graphicIcon(full,active?'screen-normal':'screen-full',active?'Exit full screen':'Full screen');
      full.focus();
    };
  }
  graphicControl(header,'x','Close dialog',()=>dialog.close());
  dialog.onclose=()=>{
    home.after(box);
    expand.hidden=false;
    viewport.restore(previous);
    refresh();
    output.scrollTo(previous.left,previous.top);
    (menu?.offsetWidth?menu:expand).focus({preventScroll:true});
  };

  const resize=new ResizeObserver(()=>{
    if (math && !dialog.open) {
      // Only place actions beside the equation if both halves have room.
      const space=box.clientWidth-image.clientWidth;
      box.classList.toggle('gbp-math-room',!output.hidden && space>=280);
      box.classList.toggle('gbp-math-wide',!output.hidden && space<86);
    } else viewport.resize();
  });
  if(math) { resize.observe(image); resize.observe(box); }
  resize.observe(output);
  refresh();
  return (data)=>{
    available=Boolean(data);
    width=data?.width;
    savedSvg=data?.download;
    refresh();
  };
}
