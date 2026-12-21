// Build one portable HTML file with just the public runtime and licence.
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';

const read = path=>readFileSync(new URL(path,import.meta.url),'utf8').replace(/\r\n/g,'\n');
export function build() {
  let html=read('index.html');
  const inline=(tag,body)=>{
    if(!html.includes(tag)) throw new Error('Missing template tag '+tag);
    html=html.replace(tag,()=>body);
  };
  inline('<link rel="stylesheet" href="style.css">','<style>\n'+read('style.css')+'\n</style>');
  for(const file of ["questions.js","study.js","units.js","exercises.js","cases.js","catalog.js","coach.js","practice.js","app.js"]) {
    const js=read(file);
    if(/<\/script/i.test(js)) throw new Error('Unexpected script terminator in '+file);
    inline('<script src="'+file+'"></script>','<script>\n'+js+'\n</script>');
  }
  return html.replace('</body>',()=>'<!--\n'+read('LICENSE')+'-->\n</body>');
}
if(process.argv[1] && resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const dest=resolve(process.argv[2]||'sukima-ap.html');
  if(!/\.html$/i.test(dest) || dest.toLowerCase()===fileURLToPath(new URL('index.html',import.meta.url)).toLowerCase())
    throw new Error('Choose a new .html filename');
  writeFileSync(dest,build(),{flag:'wx'});
  console.log('Created '+dest);
}
