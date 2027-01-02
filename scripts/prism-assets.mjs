import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
process.chdir(fileURLToPath(new URL('../',import.meta.url)));
const read=file=>readFileSync(file,'utf8');
const dir='src/theme/primer/vendor/prism';
const names='core markup css clike javascript typescript java scala python sql json yaml bash docker diff c cpp csharp ruby go rust kotlin ini properties'.split(' ');
const assets={
  'LICENSE.txt':read('node_modules/prismjs/LICENSE')+'\nINTERLIS grammar\n'+read('scripts/interlis-LICENSE.txt'),
  'worker.js':['// Prism 1.30.0 and INTERLIS. See LICENSE.txt.',
    'self.Prism={manual:true,disableWorkerMessageHandler:true};',
    ...names.map(name=>read('node_modules/prismjs/components/prism-'+name+'.min.js')),
    read('scripts/interlis.js'),read('scripts/prism-worker.js')].join('\n;\n')
};
mkdirSync(dir,{recursive:true});
for(const [name,body] of Object.entries(assets)){
  if(!process.argv.includes('--check')) writeFileSync(dir+'/'+name,body);
  else if(read(dir+'/'+name)!==body) throw Error('Stale Prism asset '+name);
}
