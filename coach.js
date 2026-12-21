'use strict';
// Pure scheduling, selection, reporting and timed-practice functions.
const Coach=(()=>{
  const modes={ap:'応用情報',fe:'基本情報の基礎',ip:'ITパスポートの基礎'};
  const tests={5:6,10:15,20:30,80:150};
  const ratings=['もう一度','難しい','覚えた','余裕'];
  function schedule(prev,level,today,add){
    const span=prev?.gap||0;
    const days=level===0?0:level===1?1:level===2?
      (span<1?1:span<4?4:span<10?10:30):span<7?7:span<14?14:30;
    return {gap:days,day:today,due:add(today,days),level};
  }
  function available(cards,memory,day){
    const old=cards.filter(c=>memory[c.id]?.due<=day).sort((a,b)=>memory[a.id].due.localeCompare(memory[b.id].due));
    const fresh=cards.filter(c=>!memory[c.id]);
    return {old,fresh,all:[...old,...fresh]};
  }
  function remedy(q,pool){
    const find=id=>pool.find(i=>i.id===id);
    const p=find(q.base), alt=find(q.twin)||find(p?.twin);
    return [...new Set([p,alt].filter(x=>x&&x.id!==q.id).map(x=>x.id)),q.id];
  }
  function focus(pool,log){
    const last=new Map(log.map(e=>[e.id,e]));
    const set=new Map(pool.map(q=>[q.id,q]));
    const seen=new Set(), miss=[];
    for(let i=log.length-1;i>=0;i--){
      const {id}=log[i];
      if(!set.has(id)||seen.has(id))continue;
      seen.add(id);
      if(!last.get(id).ok)miss.push(set.get(id));
    }
    if(!miss.length)return null;
    const counts={};
    for(const q of miss)counts[q.group]=(counts[q.group]||0)+1;
    const q=miss.sort((a,b)=>counts[b.group]-counts[a.group])[0];
    return {q,count:counts[q.group],ids:remedy(q,pool)};
  }
  function days(log,memory,exams,today,add){
    const days=Array.from({length:35},(_,i)=>({day:add(today,i-34),n:0,ok:0,cards:0,exam:0}));
    const m=new Map(days.map(d=>[d.day,d]));
    for(const e of log){const d=m.get(e.day);if(d){d.n++;if(e.ok)d.ok++;}}
    for(const [date,num] of Object.entries(memory))if(m.has(date))m.get(date).cards+=num;
    for(const e of exams)if(m.has(e.day))m.get(e.day).exam+=e.items.length;
    return days;
  }
  function mix(values,rng){
    const list=values.slice();
    for(let i=list.length-1;i>0;i--){
      const j=Math.floor(rng()*(i+1)); [list[i],list[j]]=[list[j],list[i]];
    }
    return list;
  }
  function start(pool,n,now,course,rng=Math.random){
    if(!tests[n]||n>pool.length)throw Error('Invalid exam size');
    const buckets=new Map();
    for(const q of mix(pool,rng)){
      if(!buckets.has(q.group))buckets.set(q.group,[]);
      buckets.get(q.group).push(q);
    }
    const items=[];
    while(items.length<n){
      for(const bucket of mix([...buckets.values()],rng)){
        if(!bucket.length||items.length>=n)continue;
        const q=bucket.pop();
        items.push({id:q.id,order:mix([0,1,2,3],rng),pick:null,flag:false});
      }
    }
    return {items,course,index:0,start:now,end:now+tests[n]*60000};
  }
  function finish(exam,map,day,now){
    return {day,course:exam.course,items:exam.items.map(({id,pick})=>({id,pick,ok:pick===map.get(id).correct})),
      seconds:Math.max(0,Math.min(tests[exam.items.length]*60,Math.ceil((now-exam.start)/1000))),timeout:now>=exam.end};
  }
  function valid(s,pool){
    const ids=new Map(pool.map(q=>[q.id,q]));
    const num=n=>Number.isSafeInteger(n)&&n>=0;
    const validDay=d=>typeof d==='string'&&/^\d{4}-\d\d-\d\d$/.test(d)&&Number.isFinite(Date.parse(d))&&new Date(d).toISOString().slice(0,10)===d;
    const pick=n=>[0,1,2,3].includes(n);
    const obj=n=>n&&typeof n==='object'&&!Array.isArray(n);
    const items=x=>obj(x)&&Object.hasOwn(modes,x.course)&&Array.isArray(x.items)&&Object.hasOwn(tests,x.items.length)&&
      x.items.every(i=>obj(i)&&ids.has(i.id)&&(i.pick===null||pick(i.pick)))&&new Set(x.items.map(i=>i.id)).size===x.items.length;
    if(s.course!==undefined&&!Object.hasOwn(modes,s.course))return false;
    const mem=s.memory??{}, counts=s.cardDays??{};
    if(!obj(mem)||!Object.entries(mem).every(([id,e])=>ids.get(id)?.kind==='term'&&obj(e)&&validDay(e.day)&&validDay(e.due)&&
      [0,1,4,7,10,14,30].includes(e.gap)&&pick(e.level)))return false;
    if(!obj(counts)||!Object.entries(counts).every(([d,n])=>validDay(d)&&num(n)))return false;
    if(s.exams!==undefined&&(!Array.isArray(s.exams)||s.exams.length>10||!s.exams.every(e=>items(e)&&validDay(e.day)&&num(e.seconds)
      &&typeof e.timeout==='boolean'&&e.items.every(i=>i.ok===(i.pick===ids.get(i.id).correct)))))return false;
    const e=s.exam;
    return e==null||items(e)&&num(e.index)&&e.index<e.items.length&&num(e.start)&&num(e.end)&&e.end-e.start===tests[e.items.length]*60000&&
      e.items.every(i=>typeof i.flag==='boolean'&&Array.isArray(i.order)&&i.order.length===4&&i.order.every(pick)&&new Set(i.order).size===4);
  }
  return {modes,tests,ratings,schedule,available,remedy,focus,days,start,finish,valid};
})();
if(typeof module!=='undefined')module.exports=Coach;
