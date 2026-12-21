'use strict';
// node pack.cjs [file.jsonl | --standard] [out.tsv | out.json]
// Only creates a new local file. No network or AI API is used.
const fs=require('node:fs');
const {Lessons,cards}=require('./catalog.js');
const [input='sample.jsonl',out]=process.argv.slice(2);
try{
  let list=cards;
  if(input!=='--standard'){
    if(!input.endsWith('.jsonl')||fs.statSync(input).size>1000000)throw Error('Use a UTF-8 .jsonl file below 1 MB.');
    list=Lessons.compile(Lessons.parse(fs.readFileSync(input,'utf8'))).cards;
  }
  if(out){
    if(!/\.(?:tsv|json)$/.test(out))throw Error('Choose a new .tsv or .json file.');
    fs.writeFileSync(out,out.endsWith('.tsv')?Lessons.tsv(list):JSON.stringify(list,null,2)+'\n',{flag:'wx'});
  }
  console.log(list.length+' cards, '+list.length*2+' multiple-choice prompts. Format checked. Review the content before sharing.');
}catch(err){
  console.error(err.message);process.exitCode=1;
}
