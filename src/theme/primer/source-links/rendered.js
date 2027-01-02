// Enhance rendered content only. The same markup arrives through AJAX in previews.
$(function () {
  const alerts = {
    NOTE: ['Note','info'], TIP: ['Tip','light-bulb'], IMPORTANT: ['Important','report'],
    WARNING: ['Warning','alert'], CAUTION: ['Caution','stop']
  };
  function decorateQuote(quote) {
    // An inline review lives inside the diff table, outside the Markdown boundary.
    const parent = quote.parentElement.closest('blockquote,li,table,.markdown-body');
    if (!parent?.matches('.markdown-body') || quote.classList.contains('gbp-render-callout')) return;
    // GitBucket can coalesce consecutive quotes and flatten soft line breaks.
    let current = quote;
    for (const child of [...quote.children]) {
      const text = child.firstChild;
      const marker = child.matches('p') && text?.nodeType === Node.TEXT_NODE &&
        text.data.match(/^\s*\[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION)\](?:\s+|$)/i);
      if (marker) {
        if (child !== quote.firstElementChild) {
          const next = document.createElement('blockquote');
          current.after(next);
          current = next;
        }
        const kind = marker[1].toUpperCase();
        const [label,icon] = alerts[kind];
        current.classList.add('gbp-render-callout','gbp-render-'+kind.toLowerCase()+'-box');
        const title = document.createElement('div');
        title.className = 'gbp-render-title gbp-render-'+icon;
        title.textContent = label;
        current.prepend(title);
        text.deleteData(0,marker[0].length);
        if (!text.length) text.remove();
        if (child.firstChild?.nodeName === 'BR') child.firstChild.remove();
        if (!child.hasChildNodes()) { child.remove(); continue; }
      }
      if (current !== quote) current.append(child);
    }
  }

  function heading(h) {
    if (h.closest('.tab-pane,.gbp-mf-preview,#preview,form') || h.querySelector('.gbp-render-link')) return;
    const base = h.id || h.textContent.trim().toLowerCase().replace(/\s+/g,'-') || 'section';
    let id = base;
    for (let i=1; document.getElementById(id) && document.getElementById(id)!==h; i++) id = base+'-'+i;
    h.id = id;
    const link = h.querySelector(':scope > a.markdown-anchor-link') || document.createElement('a');
    link.replaceChildren();
    link.className = 'gbp-render-link';
    link.href = '#' + encodeURIComponent(id);
    link.ariaLabel = 'Link to ' + h.textContent.trim();
    h.prepend(link);
  }
  const mode = matchMedia('(prefers-color-scheme: dark)');
  const diagrams = new WeakMap();
  let ready, sequence=0;
  const pending=new Map();
  function renderer() {
    if (!ready) ready=new Promise(resolve=>{
      const frame=document.createElement('iframe');
      frame.setAttribute('sandbox','allow-scripts');
      frame.title='Markdown renderer';
      frame.className='gbp-render-frame';
      frame.tabIndex=-1;
      frame.setAttribute('aria-hidden','true');
      frame.onload=()=>{
        const {port1,port2}=new MessageChannel();
        port1.onmessage=({data})=>{
          pending.get(data.id)?.(data);
          pending.delete(data.id);
        };
        frame.contentWindow.postMessage('connect','*',[port2]);
        resolve(port1);
      };
      frame.src='/assets/theme/markdown-frame.html';
      document.body.append(frame);
    });
    return ready;
  }
  // Reconstruct only presentation MathML. Unknown elements fall back to TeX alt text.
  const mathTags=new Set('math mi mn mo mtext mspace ms mrow mfrac msqrt mroot mstyle mpadded mphantom menclose msub msup msubsup munder mover munderover mmultiscripts mprescripts none mtable mtr mlabeledtr mtd'.split(' '));
  const mathAttrs=new Set('display mathvariant stretchy fence separator accent accentunder largeop movablelimits notation columnalign rowalign linethickness displaystyle'.split(' '));
  function accessibleMath(tree) {
    if (typeof tree==='string') return document.createTextNode(tree);
    if (!mathTags.has(tree.tag)) return null;
    const el=document.createElementNS('http://www.w3.org/1998/Math/MathML',tree.tag);
    for (const [key,value] of tree.attrs) if(mathAttrs.has(key)) el.setAttribute(key,value);
    for (const item of tree.children) {
      const child=accessibleMath(item);
      if(!child) return null;
      el.append(child);
    }
    return el;
  }
  function graphic(node) {
    if (diagrams.has(node)) return;
    const isCode=node.matches('pre');
    const kind=node.matches('.lang-mermaid')?'mermaid':node.matches('.gbp-math-inline')?'inline':'math';
    const source=node.textContent;
    const box=document.createElement(isCode?'div':'span');
    box.className='gbp-graphic gbp-'+kind;
    node.before(box);
    const img=new Image();
    img.alt=kind==='mermaid'?'Mermaid diagram':source;
    img.hidden=true;
    const message=document.createElement('span');
    message.className='gbp-graphic-status';
    message.setAttribute('role','status');
    const output=document.createElement('span');
    output.className='gbp-graphic-output';
    if (kind!=='inline') {
      output.tabIndex=0;
      output.setAttribute('role','region');
      output.setAttribute('aria-label',kind==='math'?'Formula':'Mermaid diagram');
    }
    output.append(img);
    const viewer=kind==='inline'?null:primerGraphicViewer(box,node,output,img,message,source,kind);
    if (!viewer) box.append(message,output,node);
    function update(data) {
      output.querySelector('.gbp-assistive')?.remove();
      const math=data?.math && accessibleMath(data.math);
      if (math) {
        // Firefox does not clip overflow reliably on MathML roots.
        const wrapper=document.createElement('span');
        wrapper.className='gbp-assistive';
        wrapper.append(math);
        output.append(wrapper);
      }
      if (kind!=='mermaid') img.alt=math?'':source;
      if (viewer) return viewer(data);
      node.hidden=Boolean(data);
      img.hidden=output.hidden=!data;
    }
    let latest;
    function draw() {
      const id=latest=++sequence;
      const style=getComputedStyle(box);
      const token=name=>style.getPropertyValue('--'+name).trim();
      function fail() {
        if (latest!==id) return;
        img.removeAttribute('src');
        message.textContent=kind==='mermaid'?'Cannot render diagram. Check Mermaid syntax.':kind==='inline'?'Invalid TeX':'Cannot render formula. Check the LaTeX syntax.';
        update();
      }
      if (source.length>(kind==='mermaid'?30000:8192)) return fail();
      const timeout=setTimeout(()=>{pending.delete(id);fail();},30000);
      pending.set(id,data=>{
        clearTimeout(timeout);
        if (id!==latest || !box.isConnected) return;
        if (data.error) return fail();
        img.onload=()=>{message.textContent='';update(data);};
        img.onerror=fail;
        if (!viewer) img.style.width=data.width;
        if (kind==='inline') output.style.verticalAlign=data.baseline;
        // Image context keeps SVG scripts and external references inactive.
        img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(data.image);
      });
      renderer().then(port=>port.postMessage({id,kind,source,dark:mode.matches,fg:style.color,
        palette:['accent','success','done','attention','danger'].map(name=>token('fgColor-'+name)),
        line:token('fgColor-muted'),strong:token('borderColor-emphasis'),
        bg:token('bgColor-default'),border:token('borderColor-default'),muted:token('bgColor-muted'),accent:token('bgColor-accent-muted')}));
    }
    diagrams.set(node,draw);
    draw();
  }
  const special='pre.lang-mermaid,pre.lang-math,.gbp-math-inline,.gbp-math-block';
  mode.addEventListener('change',()=>document.querySelectorAll(special).forEach(node=>diagrams.get(node)?.()));
  function swatch(code) {
    if (code.closest('pre,kbd') || code.querySelector('.gbp-swatch')) return;
    const value=code.textContent;
    if (!/^(?:#(?:[a-f0-9]{3}|[a-f0-9]{6})|(?:rgb|hsl)\([\d.,% ]+\))$/i.test(value) || !CSS.supports('color',value)) return;
    const dot=document.createElement('span');
    dot.className='gbp-swatch';
    dot.style.backgroundColor=value;
    code.append(dot);
  }
  function notes(article) {
    for (const list of article.querySelectorAll('.gbp-footnotes:not([data-linked])')) {
      list.dataset.linked='true';
      const links=[...article.querySelectorAll('.gbp-footnote a,.gbp-foot-back')];
      for (const target of article.querySelectorAll('.gbp-footnote a[id],.gbp-footnotes li[id]')) {
        const old=target.id;
        if (document.getElementById(old)===target) continue;
        target.id=old+'-note-'+(++sequence);
        for(const a of links) if(a.getAttribute('href')==='#'+old) a.href='#'+target.id;
      }
    }
  }


  // Native selection keeps the canvas menu usable on touch devices and in modal dialogs.
  function canvasPicker(parent,output,initial='auto') {
    const label=graphicElement('label','gbp-mm-button gbp-mm-paintbrush gbp-canvas');
    const picker=graphicElement('select','gbp-canvas-select');
    picker.setAttribute('aria-label','Image background');
    for(const [key,text] of Object.entries({auto:'Automatic',light:'White',dark:'Black',grid:'Checkerboard'}))
      picker.add(new Option(text,key));
    picker.value=initial;
    picker.onchange=()=>{
      output.dataset.canvas=picker.value;
      label.title='Image background · '+picker.selectedOptions[0].text;
    };
    label.append(picker);
    parent.append(label);
    picker.onchange();
  }

  function imageActions(parent,address,getUrl,svg) {
    let timer;
    const copy=graphicControl(parent,'copy','Copy image address',async()=>{
      const url=getUrl();
      try {
        await navigator.clipboard.writeText(url);
        graphicIcon(copy,'check','Copied');
        clearTimeout(timer);
        timer=setTimeout(()=>graphicIcon(copy,'copy','Copy image address'),1500);
      } catch {
        address.value=url;
        address.hidden=false;
        address.select();
      }
    });
    address.readOnly=true;
    address.hidden=true;
    address.setAttribute('aria-label','Image address');
    const download=graphicControl(parent,'download',svg?'Download SVG preview':'Download original',()=>{
      const url=new URL(getUrl());
      if(url.origin!==location.origin) return;
      const link=document.createElement('a');
      link.href=url.href;
      link.download=decodeURIComponent(url.pathname.split('/').pop()) || 'image';
      link.click();
    });
    return download;
  }

  function viewPicture(original,canvas='auto',pinned=null) {
    const dialog=graphicElement('dialog','gbp-mm-dialog gbp-photo');
    const header=graphicElement('div','gbp-mm-header');
    const title=graphicElement('strong','');
    title.textContent=original.alt || 'Image';
    dialog.setAttribute('aria-label',title.textContent);
    header.append(title);
    const output=graphicElement('div','gbp-photo-output');
    output.tabIndex=0;
    output.setAttribute('role','region');
    output.setAttribute('aria-label','Image viewport');
    const image=new Image();
    image.alt=original.alt;
    image.draggable=false;
    output.append(image);
    const dimensions=graphicElement('span','gbp-photo-size');
    dimensions.setAttribute('role','status');
    const nav=graphicElement('div','gbp-mm-nav');
    dialog.append(header,output,dimensions,nav);
    const viewport=graphicViewport(output,image,nav,dialog,'image',()=>image.complete && image.naturalWidth>0);
    canvasPicker(header,output,canvas);
    const address=graphicElement('input','gbp-photo-address');
    header.after(address);
    const download=imageActions(header,address,()=>pinned || image.src,original.currentSrc.includes('/_svg/'));
    graphicControl(header,'x','Close dialog',()=>dialog.close());
    function sync() {
      if(!original.currentSrc || !original.naturalWidth) return dialog.close();
      image.src=original.currentSrc;
      address.value=pinned || image.src;
      download.hidden=new URL(image.src).origin!==location.origin;
    }
    image.onload=()=>{
      dimensions.textContent=image.naturalWidth+' × '+image.naturalHeight+' px';
      viewport.contain();
    };
    image.onerror=()=>dialog.close();
    const resize=new ResizeObserver(()=>viewport.resize());
    dialog.onclose=()=>{
      resize.disconnect();
      original.removeEventListener('load',sync);
      original.removeEventListener('error',sync);
      dialog.remove();
    };
    document.body.append(dialog);
    dialog.showModal();
    output.focus({preventScroll:true});
    resize.observe(output);
    original.addEventListener('load',sync);
    original.addEventListener('error',sync);
    sync();
  }

  // The header's Raw URL pins copy and download to the displayed commit.
  function imageFile() {
    const match=location.pathname.match(/\/blob\/.+\.(png|apng|jpe?g|gif|webp|avif|bmp|ico|svg)$/i);
    if(!match) return;
    const format=match[1].toUpperCase().replace(/^JPG$/,'JPEG');
    const svg=format==='SVG';
    const file=document.querySelector(svg?'.box-content-bottom > pre.blob.no-renderable':'.box-content-bottom > img');
    if(!file) return;
    const header=file.parentElement.previousElementSibling;
    const raw=header?.querySelector('a[href*="/raw/"]');
    if(!raw || raw.origin!==location.origin) return;
    const route=raw.pathname.match(/^(.*?)(\/[^/]+\/[^/]+\/raw\/.+)$/);
    if(!route) return;
    const preview=graphicElement('div','gbp-image-preview'+(svg?' gbp-svg-preview':''));
    const image=svg?new Image():file;
    image.alt=decodeURIComponent(raw.pathname.split('/').pop());
    image.draggable=false;
    const output=graphicElement('div','gbp-photo-output');
    output.tabIndex=0;
    output.setAttribute('role','region');
    output.setAttribute('aria-label',format+' image');
    const tools=graphicElement('div','gbp-image-tools');
    const nav=graphicElement('div','gbp-mm-nav');
    const dimensions=graphicElement('span','gbp-photo-size');
    const status=graphicElement('span','gbp-photo-size');
    status.textContent='Loading preview…';
    status.setAttribute('role','status');
    const address=graphicElement('input','gbp-photo-address');
    preview.append(address,status,output,tools);
    tools.append(dimensions,nav);
    tools.hidden=output.hidden=true;
    const viewport=graphicViewport(output,image,nav,{open:false},'image',()=>!preview.hidden && image.naturalWidth>0);
    canvasPicker(tools,output);
    const expand=graphicControl(tools,'screen-full','Expand image',()=>viewPicture(image,output.dataset.canvas,svg?null:raw.href));
    expand.setAttribute('aria-haspopup','dialog');
    if(svg) {
      imageActions(tools,address,()=>image.src,true);
      svgTabs(file,preview,viewport);
    } else {
      const group=raw.closest('.btn-group');
      const actions=graphicElement('div','gbp-file-actions gbp-image-actions');
      group.before(actions);
      imageActions(actions,address,()=>raw.href,false);
      actions.append(group);
      file.before(preview);
    }
    output.append(image);
    const resize=new ResizeObserver(()=>viewport.resize());
    resize.observe(output);
    function loaded() {
      if(!image.naturalWidth) {
        status.textContent=svg?'Preview unavailable. Open Source to inspect the SVG.':'Image preview unavailable. Use Raw to open the original file.';
        return;
      }
      status.hidden=true;
      output.hidden=tools.hidden=false;
      dimensions.textContent=image.naturalWidth+' × '+image.naturalHeight+' px · '+format;
      viewport.contain();
    }
    if(svg) image.src=route[1]+'/_svg'+route[2];
    if(image.complete) loaded();
    else {
      image.onload=loaded;
      image.onerror=loaded;
    }
  }

  function svgTabs(pre,preview,viewport) {
    const bar=graphicElement('div','gbp-svg-tabs');
    bar.setAttribute('role','tablist');
    bar.setAttribute('aria-label','SVG file');
    let source=/^#L\d+/.test(location.hash);
    const panels=[preview,pre];
    const tabs=panels.map((panel,index)=>{
      const id=index?'source':'preview';
      const tab=graphicElement('button',index?'gbp-mm-code':'gbp-mm-eye');
      tab.type='button';
      tab.textContent=index?'Source':'Preview';
      tab.id='svg-tab-'+id;
      panel.id='svg-panel-'+id;
      tab.setAttribute('role','tab');
      panel.setAttribute('role','tabpanel');
      tab.setAttribute('aria-controls',panel.id);
      panel.setAttribute('aria-labelledby',tab.id);
      tab.onclick=()=>select(index===1);
      tab.onkeydown=e=>{
        if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key)) return;
        e.preventDefault();
        select(e.key==='Home'?false:e.key==='End'?true:!source);
        tabs[Number(source)].focus();
      };
      bar.append(tab);
      return tab;
    });
    function select(next) {
      source=next;
      panels.forEach((panel,i)=>{
        const active=i===Number(source);
        panel.hidden=!active;
        tabs[i].tabIndex=active?0:-1;
        tabs[i].setAttribute('aria-selected',String(active));
      });
      if(!source) viewport.resize();
    }
    // GitBucket toggles Blame in place and measures the visible source rows.
    pre.parentElement.previousElementSibling.querySelector('.blame-action')?.addEventListener('click',()=>select(true),true);
    pre.before(bar,preview);
    select(source);
    window.addEventListener('hashchange',()=>{ if(/^#L\d+/.test(location.hash)) select(true); });
  }
  imageFile();

  const pictures=new WeakSet();
  function picture(img) {
    if(pictures.has(img) || img.closest('.gbp-graphic,.emoji,.avatar,button,pre,code,summary') || !img.hasAttribute('src')) return;
    pictures.add(img);
    const target=img.closest('picture') || img;
    let frame, error;
    function unwrap() {
      if(!frame) return;
      const old=frame;
      frame=null;
      old.before(target);
      old.remove();
    }
    function update() {
      if (!img.complete) return;
      if (!img.naturalWidth) {
        unwrap();
        img.hidden=true;
        if(img.alt && !error) {
          error=graphicElement('span','gbp-photo-error');
          error.textContent=img.alt;
          target.after(error);
        }
        return;
      }
      error?.remove();
      error=null;
      img.hidden=false;
      if(target.closest('a') || (img.alt==='' && img.hasAttribute('alt'))) return;
      const ratio=img.naturalWidth/img.naturalHeight;
      const requestedHeight=Number(img.getAttribute('height'));
      const width=Number(img.getAttribute('width')) || requestedHeight*ratio || img.naturalWidth;
      // Give viewBox-only drawings a size inside the shrink-to-fit frame.
      if(!img.hasAttribute('width')) img.style.width=requestedHeight || img.currentSrc.includes('/_svg/') ? width+'px' : '';
      // Leave icons and thin status badges in the normal text flow.
      const height=width/ratio;
      if(Math.max(width,height)<160 || Math.min(width,height)<60) return unwrap();
      if(frame) return;
      frame=graphicElement('span','gbp-photo-frame');
      target.before(frame);
      frame.append(target);
      const expand=graphicControl(frame,'screen-full','Expand image: '+(img.alt || 'Image'),()=>viewPicture(img));
      expand.setAttribute('aria-haspopup','dialog');
    }
    img.addEventListener('click',()=>{ if(frame) viewPicture(img); });
    img.addEventListener('load',update);
    img.addEventListener('error',update);
    update();
  }

  const targets = special+',img,table:not(.table),blockquote,pre,h1,h2,h3,h4,h5,h6,code,.gbp-footnotes';
  function render(article) {
    if (!article.isConnected || article.closest('interlis-viewer') || article.querySelector('interlis-viewer')) return;
    if (article.closest('.wiki-main,.gbp-w-form')) article.classList.add('gbp-w-markdown');
    notes(article);
    const discussion=/^\/[^/]+\/[^/]+\/(issues|pull|compare)(?:\/|$)/.test(location.pathname);
    for (const el of article.querySelectorAll(targets)) {
      if (el.matches("img")) { picture(el); continue; }
      if (el.matches(special)) { graphic(el); continue; }
      if (el.matches("table")) { primerMarkdownTable(el); continue; }
      if (el.matches('.gbp-footnotes')) continue;
      if (el.matches('code')) { if(discussion) swatch(el); continue; }
      if (el.matches('blockquote')) decorateQuote(el);
      else if (el.matches('pre')) primerCodeBlock(el);
      else heading(el);
    }
  }
  function scan(nodes) {
    const articles = new Set();
    for (const node of nodes) {
      if (node.nodeType !== Node.ELEMENT_NODE || !node.isConnected || node.parentElement?.closest('pre,interlis-viewer,.ace_editor')) continue;
      if (node.matches('.markdown-body')) articles.add(node);
      else if (node.matches(targets) || node.querySelector(targets)) {
        const parent = node.closest('.markdown-body');
        if (parent) articles.add(parent);
      }
      node.querySelectorAll('.markdown-body').forEach(el=>articles.add(el));
    }
    articles.forEach(render);
  }
  // Let GitBucket create its built-in anchors and the README navigation first.
  setTimeout(()=>{
    document.querySelectorAll('.markdown-body').forEach(render);
    new MutationObserver(records=>scan(records.flatMap(r=>[...r.addedNodes])))
      .observe(document.body,{subtree:true,childList:true});
  },0);
});
