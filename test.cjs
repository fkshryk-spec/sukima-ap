'use strict';
const {test} = require('node:test');
const a = require('node:assert/strict');
const {Script}=require('node:vm');
const {bank,groups,writing} = require('./questions.js');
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
test('Portable build has one stylesheet and three syntactically valid inline scripts',async()=>{
  const {build}=await import('./bundle.mjs');
  const output=build();
  a.doesNotMatch(output,/<script[^>]*\bsrc=|<link[^>]*stylesheet|\bhttps?:\/\//i);
  a.match(output,/MIT License/);
  a.equal((output.match(/<style>/g)||[]).length,1);
  const scripts=[...output.matchAll(/<script>([\s\S]*?)<\/script>/g)];
  a.equal(scripts.length,3);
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
