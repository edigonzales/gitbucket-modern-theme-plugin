// Rebuild the offline reference and the marked Markdown tables. Node 22, no network.
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
process.chdir(fileURLToPath(new URL('../', import.meta.url)));
const read = path => readFileSync(path, 'utf8');
const css = read('src/theme/modern.css');
const digest = createHash('sha256').update(css).digest('hex');
const esc = s => s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const inline = s => '`'+s+'`';
const groups = ['Typografie','Flächen und Text','Aktionen und Fokus','Kopfzeile','Status','Code und Diff','Abstände','Geometrie','Layout','Kompatibilität'];
let group = -1, offsets = 0;
const rows = [];
const values = new Map();
const contexts = new Map([
  ['column-inset','.content-wrapper · ≤ 991 px'],
  ['blame-width','.blame-container · ≤ 991 px'],
  ['input-size',':root · ≤ 767 px'],
  ['choice-size',':root · grober Zeiger']
]);
const root = css.indexOf(':root {');
const end = css.indexOf('\n}',root);
for (const [i,line] of css.split('\n').entries()) {
  const pos = offsets;
  offsets += line.length + 1;
  if (pos > root && pos < end && line.trim().startsWith('/*')) group++;
  const match = line.match(/^\s*--gbm-([\w-]+):\s*(.+);$/);
  if (!match) continue;
  const [,key,value] = match;
  const global = pos > root && pos < end;
  const scope = global ? groups[group] : key==='page-gutter' ?
    (value.endsWith('4)') ? '.content-wrapper · ≤ 767 px' : '.content-wrapper · 768–991 px') : contexts.get(key);
  if (!scope) throw Error('Unbekannter Bereich '+line);
  if (global) values.set(key,value);
  rows.push({key,value,scope,line:i+1,global});
}
if (rows.length !== [...css.matchAll(/--gbm-[\w-]+\s*:/g)].length) throw Error('Deklaration ausserhalb des Tabellenformats');
const resolve = key => values.get(key)?.replace(/var\(--gbm-([\w-]+)\)/g,(_,name)=>resolve(name));
function luminance(key) {
  const [r,g,b] = resolve(key).slice(1).match(/../g).map(h=>parseInt(h,16)/255)
    .map(c=>c<=.04045 ? c/12.92 : ((c+.055)/1.055)**2.4);
  return .2126*r+.7152*g+.0722*b;
}
const pairs = ['text surface','text-secondary surface','placeholder surface','link surface','action-fg action-bg','selection-fg selection-bg','info-fg info-bg','success-fg success-bg','warning-fg warning-bg','error-fg error-bg','danger-fg danger-bg','disabled-text disabled-bg','border-control surface','focus-ring surface','focus-ring surface-subtle'];
const ratios = pairs.map(pair=>{
  const [a,b]=pair.split(' '), x=luminance(a), y=luminance(b);
  const minimum = /^(border|focus)/.test(a)?3:4.5;
  const ratio=(Math.max(x,y)+.05)/(Math.min(x,y)+.05);
  if (ratio < minimum) throw Error(pair+' unter Zielwert');
  return {a,b,ratio:ratio.toFixed(2),minimum};
});
function output(path,content) {
  if (process.argv.includes('--check')) {
    if (read(path)!==content) throw Error(path+' ist veraltet. node scripts/design-system.mjs ausführen.');
  } else writeFileSync(path,content);
}
function table(name,lines) {
  const path='docs/'+name+'.md', src=read(path);
  const start='<!-- auto:start -->', stop='<!-- auto:end -->';
  const i=src.indexOf(start), j=src.indexOf(stop);
  if (i<0 || j<=i) throw Error('Markierungen fehlen in '+name);
  output(path,src.slice(0,i+start.length)+'\n\n'+lines.join('\n')+'\n\n'+src.slice(j));
}
table('DESIGN_SYSTEM_GITBUCKET',[
  'CSS-SHA-256 '+inline(digest)+'.',
  '',
  values.size+' globale Namen auf '+inline(':root')+', '+(new Set(rows.map(r=>r.key)).size-values.size)+' lokale Namen, '+rows.length+' Deklarationen mit Überschreibungen. Die Zeilen verweisen auf die lokale CSS-Datei. Bei einem Export den Git-Stand mitliefern.',
  '',
  '| Bereich | Eigenschaft | Deklarierter Wert | CSS |','|---|---|---|---|',
  ...rows.map(r=>'| '+r.scope+' | '+inline('--gbm-'+r.key)+' | '+inline(r.value)+' | [L'+r.line+'](../src/theme/modern.css#L'+r.line+') |')
]);
table('DESIGN_SYSTEM',[
  '| Vordergrund | Hintergrund | Verhältnis | Ziel |','|---|---|---:|---:|',
  ...ratios.map(({a,b,ratio,minimum})=>'| '+a+' '+inline(resolve(a))+' | '+b+' '+inline(resolve(b))+' | '+ratio.replace('.',',')+' ∶ 1 | '+String(minimum).replace('.',',')+' ∶ 1 |')
]);
// No GitBucket logo in the standalone guide. Keep the actual component rules.
const embed = css.replace('mask: url(/assets/common/images/gitbucket.svg) center / contain no-repeat;', 'mask: none;')
  .replace(/url\("\.\/fonts\/([^"]+)"\)/g,(_,file)=>{
    const bytes=readFileSync('src/theme/fonts/'+file);
    return 'url(data:font/'+file.split('.').pop()+';base64,'+bytes.toString('base64')+')';
  });
const data = {
  THEME:embed, HASH:digest.slice(0,12), COUNT:String(new Set(rows.map(r=>r.key)).size),
  TOKENS:rows.map(r=>'<tr><td><code>--gbm-'+r.key+'</code></td><td>'+esc(r.value)+'</td><td>'+r.scope+'</td><td>'+r.line+'</td></tr>').join('\n'),
  COLORS:['action-bg','action-bg-hover','action-bg-pressed','focus-ring','selection-bg','text','text-secondary','placeholder','border-control','border-subtle','surface-subtle','surface'].map(k=>'<div><i style="background:var(--gbm-'+k+')"></i><b>'+k+'</b><code>'+resolve(k)+'</code></div>').join(''),
  RATIOS:ratios.map(({a,b,ratio})=>'<tr><td><span class="pair" style="background:'+resolve(b)+';color:'+resolve(a)+'">Aa</span>'+a+'</td><td>'+b+'</td><td>'+ratio.replace('.',',')+' ∶ 1</td></tr>').join(''),
  LICENSES:['Inter','OpenMono'].map(f=>'<details><summary>'+f+' · SIL Open Font License</summary><pre>'+esc(read('src/theme/fonts/'+f+'-OFL.txt'))+'</pre></details>').join('')
};
output('docs/design-system.html',read('scripts/design-system.template.html').replace(/@@([A-Z]+)@@/g,(_,key)=>data[key]));
console.log(values.size+' global, '+rows.length+' declarations, '+ratios.length+' contrast pairs');
