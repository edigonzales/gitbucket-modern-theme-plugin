// Opaque-origin sandbox. Only the parent gets a private port. Never process
// messages from the page as markup or pass live SVG nodes into GitBucket.
window.addEventListener('message', function connect(event) {
  if (parent === window || event.source !== parent || !event.ports[0]) return;
  window.removeEventListener('message',connect);
  const port = event.ports[0];
  const libs = new Map();
  function load(path) {
    if (!libs.has(path)) libs.set(path,new Promise((resolve,reject)=>{
      const script=document.createElement('script');
      script.onload=resolve;
      script.onerror=reject;
      script.src='/assets/markdown/'+path;
      document.head.append(script);
    }));
    return libs.get(path);
  }
  window.MathJax = {
    startup:{typeset:false}, options:{enableMenu:false},
    tex:{packages:['base','ams'],maxBuffer:8192,maxMacros:500},
    svg:{fontCache:'none'}
  };
  function skin(svg,{bg,fg,line,muted,strong,border,palette}) {
    const [blue,green,purple,,red]=palette;
    // Image contexts cannot inherit CSS variables from the host document.
    const style=document.createElementNS(svg.namespaceURI,'style');
    style.textContent=`
      #diagram text,#diagram tspan {fill:${fg};font-family:system-ui,sans-serif}
      #diagram .node .label-container,#diagram .actor-box,#diagram .outer-path {
        fill:${muted}!important;stroke:${strong}!important;stroke-width:1px!important;filter:none!important}
      #diagram .divider,#diagram .actor-line,#diagram .grid .tick line {stroke:${border}!important}
      #diagram .commit-label,#diagram .taskTextOutsideLeft,#diagram .taskTextOutsideRight {fill:${fg}!important}
      #diagram .edgeLabel text,#diagram .edgeTerminals text,#diagram .messageText,#diagram .noteText,
      #diagram .legend text,#diagram .commit-label {font-size:13px!important}
      #diagram .edgeLabel rect,#diagram .edgeTerminals rect,#diagram .commit-label-bkg {fill:${bg}!important}
      #diagram .label-group tspan,#diagram .name tspan,#diagram text.actor,#diagram .pieTitleText {font-weight:600!important}
      #diagram .members-group tspan,#diagram .methods-group tspan,#diagram .attribute-type tspan,
      #diagram .attribute-name tspan,#diagram .attribute-keys tspan {font:12px ui-monospace,monospace!important}
      #diagram .row-rect-odd {fill:${bg}!important}
      #diagram .row-rect-even {opacity:1!important}
      #diagram .row-rect-even,#diagram .note {fill:${muted}!important}
      #diagram .note {stroke:${strong}!important}
      #diagram .flowchart-link,#diagram .relation,#diagram .relationshipLine,#diagram .transition,
      #diagram .messageLine0,#diagram .messageLine1 {stroke:${line}!important;stroke-width:1.5px!important}
      #diagram .arrowMarkerPath,#diagram #arrowhead path {fill:${line}!important;stroke:${line}!important}
      #diagram .section {fill:${muted}!important}
      #diagram .task,#diagram .activation0 {fill:${blue}!important;stroke:none!important}
      #diagram .task[class*="done"] {fill:${green}!important}
      #diagram .task[class*="crit"] {fill:${red}!important}
      #diagram .task[class*="active"] {fill:${purple}!important}
      #diagram .slice,#diagram .taskText,#diagram .branchLabel text,#diagram .branchLabel tspan {
        fill:${bg}!important;font-size:13px!important;font-weight:600}
      #diagram .pieOuterCircle {stroke:${bg}!important}
      #diagram .pieCircle {opacity:1!important;stroke:${bg}!important}
    `;
    svg.append(style);
    // Mermaid centres cardinalities a few pixels from the edge. Anchor longer
    // labels on their inner side when the adjacent segment runs vertically.
    const ends=[];
    for (const path of svg.querySelectorAll('path.relation')) {
      const length=path.getTotalLength();
      for (const at of [0,length]) {
        const end=path.getPointAtLength(at);
        const near=path.getPointAtLength(at ? Math.max(0,length-6) : Math.min(6,length));
        if (Math.abs(end.x-near.x)<1) ends.push(end);
      }
    }
    for (const label of svg.querySelectorAll('.edgeTerminals')) {
      if (label.textContent.trim().length<3) continue;
      const pos=label.transform.baseVal.consolidate()?.matrix;
      if (!pos) continue;
      const edge=ends.find(pt=>Math.abs(pos.e-pt.x)<=16 && Math.abs(pos.f-pt.y)<25);
      if (edge) {
        for (const text of label.querySelectorAll('[text-anchor]'))
          text.setAttribute('text-anchor',pos.e<edge.x?'end':'start');
      }
    }
    for (const rect of svg.querySelectorAll('rect.label-container,rect.actor-box,rect.task')) {
      rect.setAttribute('rx','4'); rect.setAttribute('ry','4');
    }
  }

  // Rebuild downloads from passive SVG primitives. Retain local marker and
  // gradient references, never links, active HTML or external resources.
  const tags=new Set('svg g title desc text tspan rect path circle ellipse line polyline polygon defs marker clipPath symbol linearGradient radialGradient stop pattern use'.split(' '));
  const attrs=new Set('id class viewBox preserveAspectRatio x y dx dy x1 y1 x2 y2 cx cy r rx ry width height d points transform markerWidth markerHeight markerUnits refX refY orient gradientUnits gradientTransform offset clipPathUnits patternUnits patternTransform textLength lengthAdjust'.split(' '));
  const paint=new Set('stroke stroke-width stroke-opacity stroke-dasharray stroke-dashoffset stroke-linecap stroke-linejoin stroke-miterlimit fill fill-rule fill-opacity color opacity visibility display font font-family font-size font-weight font-style text-anchor text-decoration dominant-baseline alignment-baseline letter-spacing white-space marker-start marker-mid marker-end clip-path clip-rule stop-color stop-opacity transform transform-origin rx ry'.split(' '));
  function passive(name,value) {
    if (!paint.has(name)) return false;
    if (/^url\(["']?#[\w:.-]+["']?\)$/.test(value)) return true;
    return !/url|var\(|[\\@<>]|\/\*/i.test(value);
  }
  function declarations(style) {
    return Array.from(style).filter(key=>passive(key,style.getPropertyValue(key))).map(key=>
      key+':'+style.getPropertyValue(key)+(style.getPropertyPriority(key)?'!important':'')).join(';');
  }
  function standalone(svg,bg) {
    const ns='http://www.w3.org/2000/svg';
    function copy(el) {
      if(el.nodeType===3) return document.createTextNode(el.data);
      if(el.namespaceURI!==ns) return null;
      if(el.localName==='style') {
        const sheet=new CSSStyleSheet();
        sheet.replaceSync(el.textContent);
        const style=document.createElementNS(ns,'style');
        style.textContent=Array.from(sheet.cssRules).filter(rule=>rule.type===1).map(rule=>
          rule.selectorText+'{'+declarations(rule.style)+'}').join('\n');
        return style;
      }
      if(!tags.has(el.localName)) return null;
      const out=document.createElementNS(ns,el.localName);
      for(const {name,value} of el.attributes) {
        if(attrs.has(name)||passive(name,value)) out.setAttribute(name,value);
        else if(name==='style') out.setAttribute(name,declarations(el.style));
        else if(name==='href' && /^#[\w:.-]+$/.test(value)) out.setAttribute(name,value);
      }
      for(const child of el.childNodes) {
        const safe=copy(child);
        if(safe) out.append(safe);
      }
      return out;
    }
    const clean=copy(svg);
    const backdrop=document.createElementNS(ns,'rect');
    const dims=svg.getAttribute('viewBox').trim().split(/\s+/);
    ['x','y','width','height'].forEach((key,i)=>backdrop.setAttribute(key,dims[i]));
    backdrop.setAttribute('fill',bg);
    clean.prepend(backdrop);
    return new XMLSerializer().serializeToString(clean);
  }

  // Send a tree, never HTML, across the sandbox boundary.
  function mathTree(el) {
    return el.nodeType===3 ? el.data : {
      tag:el.localName, attrs:Array.from(el.attributes,a=>[a.name,a.value]),
      children:Array.from(el.childNodes,mathTree)
    };
  }

  async function draw(data) {
    let math;
    const {kind,source,dark,fg,bg,strong,line,muted,accent,palette}=data;
    let svg;
    if (kind==='mermaid') {
      // Exclude embedded configuration and directives, including front matter.
      if (/^\s*---|%%\s*\{/.test(source)) throw Error();
      await load('mermaid/dist/mermaid.min.js');
      mermaid.initialize({startOnLoad:false,securityLevel:'strict',suppressErrorRendering:true,
        theme:'base',htmlLabels:false,maxEdges:300,maxTextSize:30000,
        flowchart:{htmlLabels:false,useMaxWidth:false},
        themeVariables:{darkMode:dark,background:bg,primaryColor:muted,primaryTextColor:fg,
          primaryBorderColor:strong,lineColor:line,fontSize:'14px',actorBkg:muted,actorBorder:strong,actorTextColor:fg,signalColor:line,signalTextColor:fg,activationBkgColor:accent,noteBkgColor:muted,noteTextColor:fg,
          ...Object.fromEntries(palette.flatMap((color,i)=>[['pie'+(i+1),color],['git'+i,color],['gitBranchLabel'+i,bg]])),
          pieOpacity:1,pieLegendTextColor:fg,pieTitleTextColor:fg,edgeLabelBackground:bg,secondaryColor:accent,
          tertiaryColor:muted,fontFamily:'system-ui, sans-serif'}});
      const result=await mermaid.render('diagram',source);
      svg=new DOMParser().parseFromString(result.svg,'image/svg+xml').documentElement;
    } else {
      await load('mathjax/es5/tex-svg.js');
      await MathJax.startup.promise;
      MathJax.texReset();
      const node=await MathJax.tex2svgPromise(source,{display:kind==='math'});
      if (node.querySelector('[data-mml-node="merror"]')) throw Error();
      const assistive=node.querySelector('mjx-assistive-mml math');
      if (assistive) math=mathTree(assistive);
      svg=node.querySelector('svg');
      svg.style.color=fg;
    }
    if (svg?.localName!=='svg' || !svg.getAttribute('viewBox')) throw Error();
    const [, ,w,h]=svg.getAttribute('viewBox').trim().split(/\s+/).map(Number);
    if (!(w>0 && h>0)) throw Error();
    const width=svg.getAttribute('width');
    const baseline=svg.style.verticalAlign;
    svg.style.maxWidth='none';
    const scale=kind==='mermaid'?1:0.032;
    svg.setAttribute('width',w*scale);
    svg.setAttribute('height',h*scale);
    if (kind==='mermaid') skin(svg,data);
    return {math,download:kind==='inline'?null:standalone(svg,bg),
      image:new XMLSerializer().serializeToString(svg),width:kind==='mermaid'? w+'px':width,baseline};
  }
  let pending=Promise.resolve();
  port.onmessage=({data})=>{
    pending=pending.then(()=>draw(data)).then(result=>port.postMessage({id:data.id,...result}),
      ()=>port.postMessage({id:data.id,error:true}));
  };
});
