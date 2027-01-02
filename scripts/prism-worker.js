// Token data only. Never send HTML from the worker into the document.
self.onmessage=({data:{source,language}})=>{
  const tokens=[];
  function visit(value,kind='') {
    if(typeof value==='string') tokens.push([kind,value]);
    else if(Array.isArray(value)) value.forEach(item=>visit(item,kind));
    else visit(value.content,/^(inserted|deleted)/.test(kind)?kind:value.type);
  }
  try {
    if(!Object.hasOwn(Prism.languages,language)) throw Error();
    visit(Prism.tokenize(source,Prism.languages[language]));
    self.postMessage(tokens);
  } catch { self.postMessage(null); }
};
