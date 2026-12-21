'use strict';
// Public course data plus a small dependency-free lesson compiler.
// The browser runs classic scripts so that opening index.html also works offline.
const Lessons = (()=>{
  const keys=['alg','sys','net','db','sec','pm','biz'];
  const clean = (value,max=240)=>typeof value==='string' && value===value.trim() && value.length>0 &&
    value.length<=max && !/[\u0000-\u001f\u007f<>]/u.test(value) && !/^[=+@#"'＃\-＝＋＠]/u.test(value);
  function validate(items){
    if(!Array.isArray(items)||!items.length||items.length>60) throw Error('1〜60単元にしてください。');
    const seen=new Set();
    return items.map((x,i)=>{
      function check(pass,msg){if(!pass)throw Error((i+1)+'単元目　'+msg);}
      check(x && Object.keys(x).sort().join(',')==='cards,contrast,group,title','項目は group / title / contrast / cards です。');
      check(keys.includes(x.group)&&clean(x.title,48)&&clean(x.contrast),'分野または見出し・比較を確認してください。');
      check(Array.isArray(x.cards)&&x.cards.length===4,'1単元は4枚です。');
      for(const triple of x.cards){
        check(Array.isArray(triple)&&triple.length===3&&triple.every(t=>clean(t))&&clean(triple[0],64),'カードを [用語, 定義, 事例] にしてください。制御文字とHTMLは使えません。');
        const [term,cue,scene]=triple;
        check(![cue,scene].some(s=>s.toLowerCase().includes(term.toLowerCase())),'定義か事例に答えが入っています。');
        for(const t of triple){
          const id=t.normalize('NFKC').toLowerCase().replace(/\s+/g,'');
          check(!seen.has(id),'用語・定義・事例に重複があります。');
          seen.add(id);
        }
      }
      return x;
    });
  }
  function parse(text){
    if(typeof text!=='string'||text.length>250000)throw Error('25万文字までです。');
    return validate(text.trim().split(/\r?\n/).filter(x=>x.trim()).map((x,i)=>{
      try{return JSON.parse(x);}catch{throw Error((i+1)+'行目のJSONを確認してください。1単元を1行にします。');}
    }));
  }
  const idFor=(g,n)=>g+'-'+String(n).padStart(2,'0');
  function compile(items){
    const counts={},cards=[],questions=[];
    for(const u of validate(items)){
      const g=u.group, start=counts[g]||7;
      counts[g]=start+8;
      u.cards.forEach(([term,cue,scene],j)=>{
        const id=idFor(g,start+j);
        const twin=idFor(g,start+4+j);
        cards.push({id,group:g,title:u.title,term,cue,scene,contrast:u.contrast,twin});
        for(const applied of [false,true]){
          const prompt=applied?scene:cue;
          const choices=u.cards.map(([word,meaning,example],k)=>[
            word,k===j?(applied?meaning:'使用例　'+example):meaning
          ]);
          questions.push({id:applied?twin:id, group:g,topic:u.title,prompt,correct:j,choices,tip:u.contrast,
            kind:applied?'scene':'term',base:id,twin:applied?id:twin});
        }
      });
    }
    return {cards,questions};
  }
  function tsv(cards) {
    const safe=t=>t.includes('"')?'"'+t.replaceAll('"','""')+'"':t;
    return ['#separator:Tab','#html:false','#tags column:3',...cards.map(c=>
      [safe(c.cue),safe(c.term+'　｜　'+c.scene+'　｜　'+c.contrast),'sukima::'+c.group].join('\t'))].join('\n')+'\n';
  }
  function build(original,topics,calc,cases){
    const {cards,questions}=compile(topics);
    const all=[...original.bank,...questions,...calc];
    const writing=[...original.writing,...cases.map(w=>({...w,topic:original.groups[w.group]}))];
    // Hints for the 42 individually authored items. A map entry identifies
    // a related prerequisite, never a claim about the cause of a mistake.
    const links={
      alg:[7,31,16,23,43,6], sys:[8,25,40,4,43,6], net:[25,31,8,34,7,37],
      db:[10,17,7,8,25,6], sec:[1,25,17,18,5,10], pm:[9,37,3,15,5,6], biz:[23,15,17,40,9,6]
    };
    const enriched=all.map(q=>{
      if(q.kind==='work'){
        const num=Number(q.id.split('-')[1]);
        const sibling=idFor(q.group,(num-31)%3===0?num+1:num-1);
        const match={'alg-34':'alg-08','alg-37':'alg-16','alg-40':'alg-24','sys-43':'sec-26',
          'db-31':'db-10','db-34':'db-01','db-40':'db-07','sec-31':'sec-24','sec-34':'sec-17',
          'biz-31':'biz-23','net-31':'net-02','net-34':'net-04','pm-37':'pm-02'};
        return {...q,base:match[idFor(q.group,num-((num-31)%3))]||sibling,twin:sibling};
      }
      if(q.kind)return q;
      return {...q,kind:'original',base:idFor(q.group,links[q.group][Number(q.id.split('-')[1])-1])};
    });
    return {bank:enriched,writing,groups:original.groups,cards};
  }
  function track(q,course){
    if(course==='ip')return q.kind==='term'||(q.kind==='scene'&&['biz','pm','sec'].includes(q.group))||
      ['biz-01','biz-02','sec-02','net-05','sys-05','pm-04'].includes(q.id);
    if(course==='fe')return ['term','scene'].includes(q.kind)||['alg','net','db','sys'].includes(q.group);
    return true;
  }
  return {validate,parse,compile,build,track,tsv};
})();
if(typeof module!=='undefined'){
  module.exports={Lessons,...Lessons.build(require('./questions.js'),require('./units.js'),require('./exercises.js')(),require('./cases.js'))};
} else {
  const expanded=Lessons.build({bank,writing,groups},units,workedProblems(),newCases);
  bank.splice(0,bank.length,...expanded.bank);
  writing.splice(0,writing.length,...expanded.writing);
}
