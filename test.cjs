'use strict';
const {test} = require('node:test');
const a = require('node:assert/strict');
const {Script}=require('node:vm');
const {bank,groups,writing} = require('./catalog.js');
const {dayKey,plusDays,grade,plan,makeRound,answer,summary,newState,validState,csv}=require('./study.js');
const q=bank[0], day='2026-12-21';
const right=(prev,d=day)=>grade(q,q.correct,prev,d,12);
const wrong=(prev,d=day)=>grade(q,(q.correct+1)%4,prev,d,9);
const valid=s=>validState(s,bank,writing);

test('IDs, four distinct options, explanations and figures',()=>{
  a.equal(new Set(bank.map(i=>i.id)).size,bank.length);
  a.equal(new Set(bank.map(i=>i.prompt)).size,bank.length);
  for(const g of Object.keys(groups)) a.ok(bank.some(i=>i.group===g));
  for(const i of bank) {
    a.match(i.id,/^[a-z]+-\d{2,}$/); a.ok(groups[i.group] && i.topic && i.tip);
    a.equal(i.choices.length,4);
    a.equal(new Set(i.choices.map(c=>c[0])).size,4);
    a.ok(i.choices.every(c=>c.length===2 && c[0].trim() && c[1].trim()));
    a.ok(Number.isInteger(i.correct) && i.correct>=0 && i.correct<4);
    if(i.figure) a.ok(['cells','flow','code'].includes(i.figure[0]));
  }
});
test('Short answers fit the limit and have two self-checks',()=>{
  a.equal(new Set(writing.map(w=>w.id)).size,writing.length);
  for(const w of writing) {
    a.ok([...w.sample].length<=w.max && w.note && w.prompt);
    a.equal(w.checks.length,2);
  }
});
test('Numerical keys against independent calculations',()=>{
  const value=id=>{const item=bank.find(i=>i.id===id);return parseFloat(item.choices[item.correct][0].replace('−','-'));};
  a.equal(value('alg-02'),parseInt('11110100',2)-256);
  a.equal(value('alg-04'),40/(40+10)*100);
  a.equal(value('alg-06'),1-0.2**2);
  a.equal(value('sys-01'),5+0.1*60);
  a.equal(value('sys-03'),1-0.1*0.2);
  a.equal(value('sys-04'),5+8-1);
  a.equal(value('sys-05'),(4-1)*2);
  a.equal(value('sys-06'),(6-3)/10*100);
  a.equal(value('net-02'),45*8/(80*.75));
  a.equal(value('net-04'),2**(32-27)-2);
  a.equal(value('net-06'),1500*8/100);
  a.equal(value('db-01'),[2,0,1].reduce((s,n)=>s+Math.max(n,1),0));
  a.equal(value('pm-01'),2+Math.max(5,4)+2);
  a.equal(value('pm-02'),400/500);
  a.equal(value('pm-03'),(20-5)-8);
  a.equal(value('biz-01'),240000/(2000-1200));
  a.equal(value('biz-04'),Math.round(121/1.1-100));
  a.equal(value('biz-05'),12*5+20);
});
test('Local dates, leap days and year boundaries',()=>{
  a.equal(dayKey(new Date(2026,0,2,0,1)),'2026-01-02');
  a.equal(plusDays('2028-02-28',1),'2028-02-29');
  a.equal(plusDays('2026-12-31',1),'2027-01-01');
});
test('Same-day success cannot advance a learner through the intervals',()=>{
  const first=right();
  a.equal(first.due,'2026-12-22');a.equal(first.tested,0);
  const again=right(first);a.equal(again.due,first.due);a.equal(again.tested,0);
  const week=right(again,again.due);a.equal(week.due,'2026-12-29');a.equal(week.tested,1);
  const early=right(week,'2026-12-27');a.equal(early.due,week.due);a.equal(early.tested,0);
  const month=right(early,week.due);a.equal(month.due,'2027-01-28');a.equal(month.gap,2);a.equal(month.tested,7);
  const late=right(month,'2027-01-30');a.equal(late.gap,32);a.equal(late.tested,30);a.equal(late.interval,30);
});
test('A miss shortens the interval and a repeat is not a scheduled recall',()=>{
  const prev=right(right(),'2026-12-22');
  const miss=wrong(prev,'2026-12-29');
  a.equal(miss.tested,7); a.equal(miss.due,'2026-12-30');
  a.equal(right(miss,miss.due).tested,0);
  a.equal(wrong(prev,'2026-12-24').due,'2026-12-25');
});
test('Daily, bookmark, category and latest-miss filters',()=>{
  const z=wrong(), k=right(z);
  a.equal(new Set(plan(bank,[],day)).size,bank.length);
  a.equal(plan(bank,[z],day,'due').length,0);
  a.deepEqual(plan(bank,[z],z.due,'due'),[q.id]);
  a.equal(plan(bank,[z],z.due)[0],q.id);
  a.deepEqual(plan(bank,[z],day,'miss'),[q.id]);
  a.deepEqual(plan(bank,[z,k],day,'miss'),[]);
  a.deepEqual(plan(bank,[],day,'saved',[q.id]),[q.id]);
  a.ok(plan(bank,[],day,'db').every(x=>x.startsWith('db-')));
  a.ok(!plan(bank,[z],day,'new').includes(q.id));
});
test('Every choice scores once, including after serialisation',()=>{
  for (const question of bank) {
    for (let n=0;n<4;n++){
      const s=newState();s.round=makeRound([question.id],()=>0.42);
      a.equal(new Set(s.round.items[0].order).size,4);
      a.ok(answer(s,question,n,day,12));
      const t=JSON.parse(JSON.stringify(s));
      a.ok(valid(t)); a.equal(t.log[0].ok,question.correct===n);
      a.equal(answer(t,question,n,day,14),false);
      a.equal(t.log.length,1);
    }
  }
});
test('Entire bank can be completed and resumed, without duplicate questions',()=>{
  const s=newState();s.round=makeRound(plan(bank,s.log,day));
  for(const [j,i] of s.round.items.entries()){
    s.round.index=j;
    const item=bank.find(b=>b.id===i.id);
    a.ok(answer(s,item,item.correct,day,3));a.ok(valid(s));
  }
  a.equal(summary(s.log).percent,'100%');
  a.equal(plan(bank,s.log,plusDays(day,1),'due').length,bank.length);
});
test('Invalid records are rejected before restore',()=>{
  for (const x of [null,{},[],{...newState(),count:-1},{...newState(),log:[{id:'bad'}]},
    {...newState(),marks:['?']},{...newState(),notes:{w1:{draft:4}}},
    {...newState(),round:{index:10,items:[]}}]) a.equal(valid(x),false);
  const s=newState(); s.round=makeRound([q.id]);
  s.round.items[0].order=[1,1,1,1]; a.equal(valid(s),false);
});
test('CSV contains only numeric, date and question ID fields',()=>{
  const logs=[wrong(),right()];
  a.deepEqual(summary(logs),{n:2,ok:1,percent:'50%',seconds:21});
  a.equal(summary([]).percent,'—');
  const rows=csv(logs).split('\r\n');
  a.equal(rows.length,3); a.ok(rows.every(row=>row.split(',').length===7));
  a.match(rows[1],/^2026-12-21,alg-01,0,9,0,,2026-12-22$/);
});
test('Portable build has one stylesheet and the expected inline scripts',async()=>{
  const {build}=await import('./bundle.mjs');
  const output=build();
  a.doesNotMatch(output,/<script[^>]*\bsrc=|<link[^>]*stylesheet|\bhttps?:\/\//i);
  a.match(output,/MIT License/);
  a.equal((output.match(/<style>/g)||[]).length,1);
  const scripts=[...output.matchAll(/<script>([\s\S]*?)<\/script>/g)];
  a.equal(scripts.length,9);
  new Script(scripts.map(m=>m[1]).join('\n'));
});
test('Restore a synthetic File via the app import handler with simulated storage',async()=>{
  const {build}=await import('./bundle.mjs');
  const code=[...build().matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m=>m[1]).join('\n');
  const handlers={}, nodes=new Map(), storage=new Map();
  const document={
    addEventListener:(name,fn)=>{handlers[name]=fn;},
    querySelector:sel=>{
      if(!nodes.has(sel)) nodes.set(sel,{innerHTML:'',focus(){},addEventListener(){},
        showModal(){this.open=true;},close(){this.open=false;}});
      return nodes.get(sel);
    }
  };
  const win={addEventListener(){},scrollTo(){}};
  const localStorage={getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)};
  const s=newState();
  s.round=makeRound([q.id]); answer(s,q,q.correct,day,8);
  s.marks=[q.id];s.notes.w1={draft:'復元試験',checks:[true,false]};
  const file=new File([JSON.stringify(s)],'practice.json',{type:'application/json'});
  const task=new Script(code+'\nreadBackup(testFile)');
  await task.runInNewContext({window:win,document,localStorage,testFile:file,setTimeout(){},clearTimeout(){}});
  a.ok(document.querySelector('#modal').open);
  a.equal(storage.size,0);
  handlers.click({target:{closest:()=>({dataset:{act:'apply'}})}});
  a.deepEqual(JSON.parse(storage.get('sukima-ap:1')),s);
  a.match(document.querySelector('#app').innerHTML,/最後の解説から再開/);
});


const Coach=require('./coach.js');
const {Lessons,cards}=require('./catalog.js');
const fs=require('node:fs');
const path=require('node:path');
const sample=fs.readFileSync(path.join(__dirname,'sample.jsonl'),'utf8');
test('Published course sizes, cross-references and practice IDs',()=>{
  a.equal(bank.length,300);a.equal(writing.length,30);a.equal(cards.length,84);
  for(const [id,n] of [['ap',300],['fe',249],['ip',126]]){
    const qs=bank.filter(q=>Lessons.track(q,id));
    a.equal(qs.length,n);a.equal(new Set(qs.map(q=>q.group)).size,7);
    for(const q of qs){
      const path=Coach.remedy(q,qs);
      a.equal(path.at(-1),q.id);a.equal(path.length,new Set(path).size);
      a.ok(path.every(i=>qs.some(x=>x.id===i)));
    }
  }
  for(const q of bank)a.ok(bank.some(x=>x.id===q.base));
  for(const c of cards){
    a.notEqual(c.term,c.title);
    for(const id of [c.id,c.twin]){
      const q=bank.find(x=>x.id===id);
      a.equal(q.choices[q.correct][0],c.term);
      a.ok(!q.prompt.toLowerCase().includes(c.term.toLowerCase()));
    }
  }
});
test('Answer key check for every worked problem, grouped by skill',()=>{
  const expected={
    alg:[37,69,133,4,7,10,5,6,7,55,65,75,20,30,42,15,28,45],
    sys:[128,256,384,30,60,90,20,30,40,54,63,72,8,16,24],
    net:[3,6,9,29,61,125,90,120,150,5,6,7],
    db:[5,7,9,5,6,7,12,15,18,100,120,140],
    sec:[12,15,18,13,12,11,60,75,90],
    pm:[13,15,17,6,7,8,-10,-20,-30,30,60,90],
    biz:[240,260,280,5,6,7,40,50,60,3,4,5]
  };
  for(const [g,values] of Object.entries(expected)){
    const set=bank.filter(i=>i.group===g&&i.kind==='work');
    a.deepEqual(set.map(i=>parseFloat(i.choices[i.correct][0])),values);
    a.ok(set.every(i=>i.choices.every(([v])=>!/\d\.\d{7}|NaN|Infinity/.test(v))));
  }
});
test('Card intervals, prioritised review and an early second attempt',()=>{
  const first=Coach.schedule(null,2,day,plusDays);
  a.equal(first.due,'2026-12-22');
  a.equal(Coach.schedule(first,2,first.due,plusDays).gap,4);
  a.equal(Coach.schedule(first,1,first.due,plusDays).gap,1);
  a.equal(Coach.schedule(null,3,day,plusDays).gap,7);
  const again=Coach.schedule(first,0,day,plusDays);
  a.equal(again.due,day);
  const consider=Coach.available(cards,{[cards[4].id]:again,[cards[1].id]:first},day);
  a.equal(consider.old.length,1);a.equal(consider.all[0].id,cards[4].id);a.equal(consider.fresh.length,82);
});
test('A miss leads from concept to example to original, then clears',()=>{
  const miss=wrong();
  a.deepEqual(Coach.focus(bank,[miss]).ids,['alg-07','alg-11','alg-01']);
  a.equal(Coach.focus(bank,[miss,right(miss)]),null);
  const days=Coach.days([miss,right(miss)],{[day]:2},[{day,items:[{},{}]}],day,plusDays);
  a.equal(days.length,35);a.deepEqual(days.at(-1),{day,n:2,ok:1,cards:2,exam:2});
});
test('Timed exams survive backup and grade blanks and expiry',()=>{
  const now=3450000, map=new Map(bank.map(q=>[q.id,q]));
  for(const n of [5,10,20,80]){
    const s=newState();
    s.exam=Coach.start(bank,n,now,'ap',()=>.3);
    const e=s.exam;
    a.equal(new Set(e.items.map(i=>i.id)).size,n);
    a.equal(e.end-e.start,Coach.tests[n]*60000);
    e.items[0].pick=map.get(e.items[0].id).correct;
    e.items[1].flag=true;
    a.ok(valid(JSON.parse(JSON.stringify(s))));
    const f=Coach.finish(e,map,day,e.end+9000);
    a.equal(f.timeout,true);a.equal(f.seconds,Coach.tests[n]*60);
    a.equal(summary(f.items).ok,1);a.equal(f.items.filter(i=>i.pick===null).length,n-1);
    s.exams=[f];s.exam=null;a.ok(valid(s));a.equal(s.log.length,0);
    f.items[1].ok=true;a.equal(valid(s),false);
  }
});
test('Version 1 records load; malformed learning and timer data fail closed',()=>{
  a.ok(valid({version:1,marks:[],log:[],round:null,notes:{},count:5}));
  for(const invalid of [{memory:{bad:1}},{exam:{}},{exams:[1]},{course:'bad'},{cardDays:{'2026-02-31':7}}])
    a.equal(valid({...newState(),...invalid}),false);
  const e=Coach.start(bank,5,1000,'ip');
  e.items[0].order=[1,1,2,3];a.equal(valid({...newState(),exam:e}),false);
});
test('JSONL to card and multiple choice, Anki TSV tags, no progress or code',()=>{
  const pack=Lessons.compile(Lessons.parse(sample));
  a.equal(pack.cards.length,4);a.equal(pack.questions.length,8);
  a.equal(Lessons.compile(require('./units.js')).cards.length,84);
  const rows=Lessons.tsv(cards).trim().split('\n');
  a.deepEqual(rows.slice(0,3),['#separator:Tab','#html:false','#tags column:3']);
  a.equal(rows.length,87);
  for(const [i,row] of rows.slice(3).entries()){
    const [front,back,tag]=row.split('\t');
    a.equal(front,cards[i].cue);a.ok(back.startsWith(cards[i].term));a.equal(tag,'sukima::'+cards[i].group);
  }
  const unit=JSON.parse(sample);
  for(const bad of ['',sample+sample,'{}','not-json','<script>',JSON.stringify({...unit,group:'x'}),JSON.stringify({...unit,cards:unit.cards.slice(1)})])a.throws(()=>Lessons.parse(bad));
  for(const text of ['<img>','=1+1',unit.cards[0][0]+'が答え','\t']){
    const copy=structuredClone(unit);copy.cards[0][1]=text;
    a.throws(()=>Lessons.parse(JSON.stringify(copy)));
  }
});
