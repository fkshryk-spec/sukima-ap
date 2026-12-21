'use strict';

const $ = selector => document.querySelector(selector);
const app = $('#app'), modal = $('#modal');
const key = 'sukima-ap:1';
const byId = new Map(bank.map(q=>[q.id,q]));
const label = {mix:'おまかせ',miss:'前回の間違い',due:'今日の復習',saved:'保存した問題',new:'未回答',...groups};
const letters = [...'アイウエ'];
let storeOK = true, state = newState();
let page='home', currentCase=writing[0], showModel=false, result=null, pending=null, stage=null;
let filter='mix', area='mix', term='', timer=0, started=null;
const icons = {
  home:'M3 10 12 3l9 7v11h-6v-7H9v7H3Z',
  book:'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14',
  stats:'M4 20V10h4v10zm6 0V4h4v16zm6 0v-7h4v7z',
  help:'M12 22a10 10 0 1 1 0-20 10 10 0 0 1 0 20ZM9 9a3 3 0 1 1 5 2c-2 1-2 2-2 3m0 3h.01',
  arrow:'M4 12h15m-6-6 6 6-6 6', right:'m9 6 6 6-6 6', back:'m10 6-6 6 6 6M4 12h16',
  save:'M6 3h12v18l-6-4-6 4Z', yes:'m4 12 5 5L20 6', no:'M6 6l12 12M6 18 18 6',
  due:'M5 5h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2V7q0-2 2-2Zm2-2v4m10-4v4M3 10h18M8 15l3 3 5-5',
  miss:'M3 5v6h6M3 11a9 9 0 1 1 2 7m7-10v5l3 2',
  alg:'M8 5 2 12l6 7m8-14 6 7-6 7M14 3l-4 18',
  sys:'M6 6h12v12H6zM9 9h6v6H9zm-6 0h3m-3 6h3m12-6h3m-3 6h3M9 3v3m6-3v3m-6 12v3m6-3v3',
  net:'M9 2h6v6H9zM2 16h7v6H2zm13 0h7v6h-7zM12 8v4m-7 4v-4h14v4',
  db:'M4 6a8 3.5 0 1 0 16 0A8 3.5 0 1 0 4 6Zm0 0v12a8 3.5 0 1 0 16 0V6M4 12a8 3.5 0 1 0 16 0',
  sec:'M12 2q4 3 8 3v7q-1 7-8 10-7-3-8-10V5q4 0 8-3Zm-4 10 3 3 5-6',
  pm:'M8 4H5q-2 0-2 2v14q0 2 2 2h14q2 0 2-2V6q0-2-2-2h-3M8 2h8v5H8zm-1 9h2m3 0h5m-10 5h2m3 0h5',
  biz:'M3 18l6-6 4 3 8-10m-7 0h7v7',
  write:'M3 20l1-5L17 2l5 5-13 13-6 1zm11-15 5 5M13 21h8',
  sound:'M3 9h4l5-5v16l-5-5H3zm13-1q4 4 0 8m3-11q7 7 0 14',
  download:'M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5',
  up:'M12 15V3M7 8l5-5 5 5M4 16v5h16v-5',
  clock:'M12 22a10 10 0 1 1 0-20 10 10 0 0 1 0 20ZM12 6v6l4 2',
  bulb:'M9 18q0-2-2-4a7 7 0 1 1 10 0q-2 2-2 4zm0 3h6',
  list:'M4 6h1m4 0h11M4 12h1m4 0h11M4 18h1m4 0h11'
};
const icon=(name,size=20,fill=false)=>`<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="${fill?'currentColor':'none'}" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${icons[name]}"/></svg>`;
const esc = text=>String(text).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const button = (act,html,cls='soft',value='')=>`<button class="${cls}" data-act="${act}" data-value="${esc(value)}">${html}</button>`;
const chip = (k,sz=23)=>`<span class="badge ${k}">${icon(k,sz)}</span>`;
const ratio = (n,d)=>`<progress max="${d||1}" value="${n}" aria-label="${d}問中${n}問"></progress>`;
const duration = sec=>sec<60 ? sec+'秒' : Math.floor(sec/60)+'分'+(sec%60?sec%60+'秒':'');
const choose = kind=>plan(pool(),state.log,dayKey(),kind,state.marks);
const isDone = id=>state.notes[id]?.draft.trim() && [...state.notes[id].draft].length<=writing.find(w=>w.id===id).max && state.notes[id].checks.every(Boolean);
function toast(msg) {
  clearTimeout(timer);
  $('#toast').textContent=msg;
  timer=setTimeout(()=>$('#toast').textContent='',3300);
}
function storageError() {
  storeOK=false;
  $('#alert').hidden=false;
  $('#alert').textContent='このブラウザーで記録を保存できません。閉じる前に「学習記録」からバックアップを保存してください。';
}
try {
  const json=localStorage.getItem(key);
  if(json) {
    const old=JSON.parse(json);
    if(!validState(old,bank,writing)) throw new Error('Bad history');
    state=old;
  }
} catch { storageError(); }
function save() {
  if (!storeOK) return;
  try { localStorage.setItem(key,JSON.stringify(state)); } catch { storageError(); }
}
function stopClock(){
  if (started===null) return;
  const item=state.round?.items[state.round.index];
  if (item && item.pick===null) item.seconds+=(performance.now()-started)/1000;
  started=null;
}
function startClock(){
  if (page==='quiz' && !document.hidden && !modal.open && started===null && state.round.items[state.round.index].pick===null) started=performance.now();
}
function pause(){stopClock(); save(); stopVoice();}
document.addEventListener('visibilitychange',()=>{if(document.hidden) pause(); else {startClock(); if(page==='home') render();}});
window.addEventListener('pagehide',pause);
window.addEventListener('pageshow',startClock);
function go(next) {
  pause(); page=next;
  render();
  window.scrollTo(0,0);
  app.focus({preventScroll:true});
  startClock();
}
function render() {
  const main = ['quiz','result','cards','flash','coach','lab','trial','exams','paper','report'].includes(page) ? 'home' : page==='case' ? 'writing' : page;
  $('#nav').innerHTML=[['home','ホーム','home'],['library','問題一覧','book'],['writing','記述練習','write'],['stats','学習記録','stats']].map(([id,name,ic])=>
    `<button data-go="${id}" ${id===main?'aria-current="page"':''}>${icon(ic,18)}${name}</button>`).join('');
  $('#help').innerHTML=icon('help',22);
  app.innerHTML=({home,library,quiz,writing:writeList,case:writeCase,stats,result:results,cards,flash,coach,lab,trial,exams,paper,report})[page]();
  if(page==='library') listItems();
  if(page==='case') $('#draft').value=state.notes[currentCase.id]?.draft||'';
}
function heading(title,sub='') {
  return `<div class="intro"><h1>${title}</h1>${sub?`<p>${sub}</p>`:''}</div>`;
}

function home() {
  const active=pool(), inTrack=new Set(active.map(q=>q.id));
  const r=state.round, prev=latest(state.log.filter(x=>inTrack.has(x.id))), daily=summary(state.log.filter(x=>x.day===dayKey()));
  const due=choose('due').length, misses=choose('miss').length, count=Math.min(state.count,active.length);
  const done = r?.items.filter(i=>i.pick!==null).length;
  const resume = r ? (done===r.items.length ? '最後の解説から再開' : '続きから再開') : '学習を始める';
  const title = r ? `<strong>${done}</strong><span> / ${r.items.length} 問</span> 解答済み` :
    `${daily.n?'次の':'まずは'}<strong>${count}</strong>問${daily.n?'へ。':'から。'}`;
  const caption = r ? '中断したところから、いつでも続けられます。' : due
    ? `復習日を迎えた ${due} 問を優先して出題します。` :
      prev.size<active.length ? '分野をまぜて、未回答の問題から出題します。' : '前回の間違いと、解いてから日がたった問題を優先します。';
  return `${courseBox()}${r?`<p class="note blocked">中断中のセットを終えるとコースを切り替えられます。${button('drop','セットを終了','linky')}</p>`:''}<section class="hero">${$('#train').innerHTML}
    <div class="copy">
      <div class="over"><i></i> ${Coach.modes[course()]}　四択演習</div>
      <h1>${title}</h1>
      <p>${caption}</p>
      <div class="actions">${button(r?'resume':'begin',resume+icon('arrow',22),'primary','mix')}
        ${r?button('choose','新しく始める','linky'):`<label class="count"><select aria-label="1回の出題数" id="length">${[3,5,10,999].map(n=>`<option value="${n}" ${n===state.count?'selected':''}>${n===999?'全':n}問</option>`).join('')}</select></label>`}
      </div>
    </div>
  </section>
  <section class="shortcuts" aria-label="復習メニュー">${[['due',due],['miss',misses],['saved',state.marks.length]].map(([k,n])=>
    button('begin',icon(k==='saved'?'save':k,21)+`<span>${label[k]}</span><b>${n}<small>問</small></b>${icon('right',16)}`,'shortcut '+k,k)).join('')}</section>
  ${modes()}<div class="between heading"><h2>分野から選ぶ</h2><span>回答済み <b>${prev.size}</b> / ${active.length} 問</span></div>
  <div class="cards">${[...Object.entries(groups),['write','ミニ記述']].map(([k,title])=>{
    const w=k==='write', qs=w?writing:active.filter(q=>q.group===k);
    const n=qs.filter(q=>w ? isDone(q.id):prev.has(q.id)).length;
    return button(w?'writing':'begin',`<div class="between">${chip(k)}${icon('right',17)}</div><h3>${title}</h3>
      <div class="meter">${ratio(n,qs.length)}<span>${n} / ${qs.length}問</span></div>`,'card '+k,k);
  }).join('')}</div>
  <div class="bottomline">${icon('clock',17)} 今日の四択　${daily.n}問 ・ ${duration(daily.seconds)}${button('stats','学習記録を見る '+icon('right',15),'linky')}</div>`;
}
function library() {
  return `${heading('問題一覧','分野やキーワードで探して、1問だけでも練習できます。')}
  <div class="filters">
    <input type="search" id="search" placeholder="キーワードで検索" aria-label="キーワードで検索" value="${esc(term)}">
    <select aria-label="分野" id="area">${['mix',...Object.keys(groups)].map(k=>`<option value="${k}" ${k===area?'selected':''}>${k==='mix'?'全分野':label[k]}</option>`).join('')}</select>
    <select aria-label="学習状況" id="filter">${['mix','new','due','miss','saved'].map(k=>`<option value="${k}" ${k===filter?'selected':''}>${k==='mix'?'全ての状態':label[k]}</option>`).join('')}</select>
  </div><div id="hits"></div>`;
}
function found() {
  const ids = new Set(choose(filter));
  return pool().filter(q=>ids.has(q.id) && (area==='mix'||area===q.group)
    && [q.id,q.prompt,q.topic,groups[q.group],q.tip,...q.choices.flat()].join(' ').toLowerCase().includes(term.trim().toLowerCase()));
}
function listItems() {
  const qs=found(), prev=latest(state.log);
  $('#hits').innerHTML=`<div class="between subhead"><b aria-live="polite">${qs.length}問</b>${qs.length?button('filtered',`この中から${Math.min(qs.length,state.count)}問 ${icon('arrow',17)}`,'primary mini'):button('clear','絞り込みを解除')}</div>
    <section class="panel stack">${qs.map(q=>{
      const e=prev.get(q.id);
      return `<div class="entry">${button('one',chip(q.group,19)+`<span><span class="status">${groups[q.group]} ・ ${e?e.ok?'前回 正解':'前回 不正解':'未回答'}${e?'　復習 '+e.due.slice(5).replace('-','/') :''}</span>
      <b>${q.topic}</b><span class="sample">${esc(q.prompt)}</span></span>`,'row',q.id)}${markButton(q.id)}</div>`;
    }).join('')||'<p class="empty">該当する問題がありません。条件を変えてみましょう。</p>'}</section>`;
}
function markButton(id) {
  const saved=state.marks.includes(id);
  return `<button class="tool mark ${saved?'marked':''}" data-act="save" data-value="${id}" aria-label="${saved?'保存を解除':'問題を保存'}" title="${saved?'保存を解除':'問題を保存'}" aria-pressed="${saved}">${icon('save',21,saved)}</button>`;
}
function show(title,body){
  modal.innerHTML=`<div class="between"><h2 id="modal-title">${title}</h2><button class="tool" aria-label="閉じる" data-act="close">${icon('no')}</button></div>${body}`;
  if(!modal.open) modal.showModal();
}
function begin(ids) {
  if(!ids.length) return;
  if(state.round) {
    pending=ids;
    show('新しく始めますか？',`<p>前のセットの続きは閉じます。解いた問題の記録と復習予定は残ります。</p>
    <div class="actions">${button('resume','続きから再開')}${button('replace','新しく始める','primary')}</div>`);
    return;
  }
  state.round=makeRound(ids);
  go('quiz');
}
function start(kind) {
  const items = choose(kind).slice(0,state.count);
  if (!items.length) {
    const next=[...latest(state.log).values()].map(e=>e.due).sort()[0];
    const msg={due:next?'次の復習日は '+next.replaceAll('-','/')+' です。':'初回の解答をすると、翌日に復習が始まります。',
      saved:'問題の右上にあるしおりを押すと、ここからまとめて復習できます。',miss:'直近の解答で間違えた問題がここに入ります。'};
    return show(label[kind]+'は0問です',`<p>${msg[kind]}</p>${button('close','閉じる','primary mini')}`);
  }
  begin(items);
}

function figure(q) {
  if(!q.figure) return '';
  const [kind,...items]=q.figure;
  if(kind==='code')return `<pre>${esc(items.join('\n'))}</pre>`;
  return `<div class="steps ${kind}">${items.map(v=>`<b>${esc(v)}</b>`).join(kind==='flow'?' → ':'')}</div>`;
}
function quiz() {
  const r=state.round, it=r.items[r.index], q=byId.get(it.id), answered=it.pick!==null;
  const last=r.index===r.items.length-1;
  return `<div class="narrow">
    <div class="between quiztop">${button('home',icon('back',18)+' 中断する','linky')}
    <span class="status">${q.id.toUpperCase()}</span><b>${r.index+1} / ${r.items.length} 問</b></div>
    ${ratio(r.index+Number(answered),r.items.length)}
    <article class="panel problem">
      <div class="between meta"><span>${chip(q.group,20)} ${groups[q.group]}</span>
      <div><button class="tool" aria-label="端末で読み上げ" title="端末で読み上げ" data-act="voice">${icon('sound',22)}</button>${markButton(q.id)}</div></div>
      <h1>${stem(q)}</h1>${figure(q)}
      <div class="options">
        ${it.order.map((n,pos)=>{
          const selected=it.pick===n, correct=q.correct===n;
          const tone=answered ? correct?'hit':selected?'wrong':'':'';
          return `<button data-act="pick" data-value="${n}" class="option ${tone}" ${answered?'disabled':''}>
          <span class="letter">${letters[pos]}</span><span>${esc(q.choices[n][0])}</span>
          ${tone?`<span class="flag">${icon(correct?'yes':'no',18)} ${correct?(selected?'正解':'正答'):'選択'}</span>`:''}</button>`;
        }).join('')}
      </div>
      ${answered?`<section id="feedback" class="feedback" tabindex="-1"><div class="between">
        <h2 class="${it.ok?'good':'bad'}">${it.ok?'正解！':'正解は '+letters[it.order.indexOf(q.correct)]}</h2>
        ${button('next',(last?'結果を見る':'次の問題')+icon('arrow'),'primary mini')}
        </div><p class="tip">${icon('bulb',22)}<span>${esc(q.tip)}</span></p>
        <h3>選択肢ごとの解説</h3><dl>${it.order.map((n,j)=>`<div class="reason"><dt class="${q.correct===n?'good':it.pick===n?'bad':''}">${letters[j]}　${esc(q.choices[n][0])}${q.correct===n?'　✓':''}</dt><dd>${esc(q.choices[n][1])}</dd></div>`).join('')}</dl>
        <div class="finish">${button('next',(last?'結果を見る':'次の問題')+icon('arrow'),'primary')}</div></section>`:
        '<p class="keyhint">1 〜 4 キーで解答　・　解答後は Enter で次へ</p>'}
    </article></div>`;
}
function pick(n) {
  stopClock(); stopVoice();
  const it=state.round.items[state.round.index];
  if(!answer(state,byId.get(it.id),n,dayKey(),it.seconds)) return;
  save(); render();
  const fb=$('#feedback');
  fb.focus({preventScroll:true});
  if(fb.getBoundingClientRect().top>window.innerHeight-165) fb.scrollIntoView({block:'start'});
}
function next(){
  const r=state.round;
  if(!r || r.items[r.index].pick===null) return;
  stopVoice();
  if (r.index+1===r.items.length) { result=r.items; state.round=null; go('result'); }
  else {r.index++;go('quiz');}
}
function results() {
  const s=summary(result), wrong=s.n-s.ok, prev=latest(state.log);
  return `<div class="narrow">
    <section class="panel score">
      <div class="over">今回の結果</div>
      <h1>${s.ok}<small> / ${s.n} 問正解</small></h1>
      <p>正答率 ${s.percent}　・　解答時間 ${duration(s.seconds)}</p>
      <div class="actions">${wrong?button('retry','間違えた'+wrong+'問を解き直す '+icon('miss'),'primary'):''}
      ${button('begin','次の'+Math.min(pool().length,state.count)+'問へ '+icon('arrow'),wrong?'soft':'primary','mix')}
      ${button('home','ホームへ','linky')}</div>
    </section>
    ${wrong?suggestion():''}<div class="between heading"><h2>振り返り</h2><span>次の復習日</span></div>
    <section class="panel stack">${result.map(i=>{
      const q=byId.get(i.id);
      return `<details><summary><span class="${i.ok?'good':'bad'}">${icon(i.ok?'yes':'no')}${i.ok?'正解':'不正解'}</span>
       <b>${q.topic}</b><span>${prev.get(i.id).due.slice(5).replace('-','/')}</span></summary>
       <div class="inside"><b>${esc(q.prompt)}</b>${figure(q)}<p>あなたの解答　${esc(q.choices[i.pick][0])}</p><p class="good">正答　${esc(q.choices[q.correct][0])}</p><p>${esc(q.choices[q.correct][1])}</p></div></details>`;
    }).join('')}</section></div>`;
}
function writeList() {
  return `<div class="narrow">${heading('ミニ記述','条件を読み取り、自分の言葉で答えます。例と照らし合わせて、二つの観点を確認しましょう。')}
    <div class="panel stack">${writing.map((w,i)=>button('case',`<span class="num">${String(i+1).padStart(2,'0')}</span><span>
       <span class="status">${w.topic}　・　${w.max}字以内</span><b>${w.title}</b></span>
       <em>${isDone(w.id)?'確認済み':state.notes[w.id]?.draft.trim()?'下書き':'未回答'}</em>${icon('right',18)}`,'row',w.id)).join('')}
    </div><p class="note">科目Bの記述に備えた短い練習です。自動採点は行いません。</p></div>`;
}
function writeCase(){
  const w=currentCase, n=state.notes[w.id], len=[...n.draft].length;
  return `<div class="narrow">${button('writing',icon('back')+' 記述一覧','linky')}
    <article class="panel problem">
      <span class="status">${w.topic}</span><h1>${w.title}</h1>
      <p class="scenario">${w.body}</p>
      <label for="draft"><b>${w.prompt}</b></label>
      <textarea id="draft" rows="3" placeholder="ここに解答を書いてください"></textarea>
      <div class="between"><span id="lengthLabel" class="${len>w.max?'bad':''}" aria-live="polite">${len} / ${w.max}字</span>
      ${button('model',showModel?'解答例を隠す':'解答例を見る','primary mini')}</div>
      ${showModel?`<section class="feedback" id="model"><h2>解答例</h2><p class="tip">${w.sample}</p><p>${w.note}</p>
        <h3>自分の解答に含めた内容</h3>${w.checks.map((c,i)=>`<label class="check"><input type="checkbox" data-check="${i}" ${n.checks[i]?'checked':''}>${c}</label>`).join('')}
        <p class="note" id="judged">${judgement()}</p>
        ${button('writing','一覧へ戻る '+icon('arrow'),'primary mini')}</section>`:''}
    </article></div>`;
}
function judgement(){
  const n=state.notes[currentCase.id];
  if(!n.draft.trim()) return '解答を書いてから確認できます。';
  if([...n.draft].length>currentCase.max) return '字数を超えています。短く言い換えてみましょう。';
  return isDone(currentCase.id)?'2項目を確認しました。':'チェックは自分の解答を見直すためのものです。';
}

function stats() {
  const s=summary(state.log), week=summary(state.log.filter(e=>e.day>=plusDays(dayKey(),-6) && e.day<=dayKey()));
  const avg=s.n?Math.round(s.seconds/s.n)+'秒':'—';
  return `${heading('学習記録','全コースの通常練習と解き直しを集計します。模試とカードの自己評価は別に記録します。')}
   <div class="counters">${[['解答数',s.n+'問'],['正答率',s.percent],['解答時間',duration(s.seconds)],['1問の平均',avg]].map(([k,v])=>`<div class="panel"><span>${k}</span><b>${v}</b></div>`).join('')}</div>
   ${calendar()}<div class="duo">
    <section class="panel pad"><h2>分野別の正答率</h2>${Object.entries(groups).map(([k,v])=>{
      const x=summary(state.log.filter(e=>byId.get(e.id).group===k));
      return `<div class="statline ${k}"><div class="between"><b>${v}</b><span>${x.ok} / ${x.n}　${x.percent}</span></div>${ratio(x.ok,x.n)}</div>`;
    }).join('')}</section>
    <div>
      <section class="panel pad"><h2>復習で解けた割合</h2>
        <p class="note">前回正解し、復習日を迎えてから解いた四択が対象です。遅れて解いた分も予定の間隔で集計します。</p>
        ${[1,7,30].map(i=>{
          const a=summary(state.log.filter(e=>e.tested===i));
          return `<div class="between recall"><b>${i}日間隔</b><span>${a.ok} / ${a.n}問</span><b>${a.percent}</b></div>`;
        }).join('')}
        <p class="note">「—」はまだ対象となる解答がない項目です。</p>
      </section>
      <section class="panel pad"><h2>直近7日間</h2><p>${week.n}問を解答　・　${week.ok}問正解　・　${duration(week.seconds)}</p><p class="note">解答時間は問題を表示してから選ぶまで。中断中、別タブの表示中、解説を読む時間は除きます。</p></section>
    </div>
   </div>
   <section class="panel pad"><h2>記録の持ち出し</h2><p>CSV は四択の分析用です。別の端末で続けるには、記述の下書きやしおりも含むバックアップを使います。</p>
    <div class="actions">${button('csv',icon('download',18)+' CSV を保存')}${button('backup',icon('download',18)+' バックアップを保存')}${button('restore',icon('up',18)+' 読み込む')}
    <input type="file" accept=".json,application/json" hidden id="restore"></div>
    <p class="note">バックアップは個人用です。公開リポジトリや不具合報告には添付しないでください。</p></section>`;
}
function help(){
  stopClock(); stopVoice();
  show('すきまAP の使い方',`<div class="explain">
    <h3>5問からスタート</h3><p>「学習を始める」で復習日が来た問題、未回答、直近の間違いの順に優先します。ホームで1回の問題数を変更できます。しおりはいつでも付け外しできます。</p>
    <h3>コースと練習方法</h3><p>応用情報の全300問から、基本情報とITパスポート向けに基礎問題を抜き出しました。記録はコース間で共有します。暗記カードは答えをめくって自己評価、苦手を補う練習では基本と事例を確かめ、模試では提出後に正誤を確認できます。記述30問は全コース共通です。</p><h3>翌日、7日後、30日後</h3><p>初回と誤答後は翌日に復習。復習日以降の正解で、次の間隔が7日、30日と延びます。30日以降は同じ間隔です。早めに解いて正解しても、予定は延びません。</p>
    <h3>手を止めても大丈夫</h3><p>「中断する」で進み具合を残して戻れます。同じブラウザー、同じ場所で開き直してください。解答は 1〜4 キー、次へ進むときは Enter キーも使えます。</p>
    <h3>記録はこのブラウザーの中に</h3><p>自動送信やアカウント登録はありません。ファイルを移動したり、ブラウザーのデータを消したりすると履歴が見えなくなる場合があります。「学習記録」でバックアップを保存できます。同時に複数のタブで使うと上書きされるので、1タブでご利用ください。</p>
    <h3>教材について</h3><p>応用情報技術者試験の学習に向けた非公式の自作教材です。試験範囲の一部を扱います。読み上げは端末内に日本語音声がある場合だけ使えます。記号や数式は画面でも確認してください。</p></div>${button('close','閉じる','primary mini')}`);
}
function download(file,content,mime) {
  const link=document.createElement('a');
  link.href=URL.createObjectURL(new Blob([content],{type:mime+';charset=utf-8'}));
  link.download=file; document.body.append(link); link.click(); link.remove();
  setTimeout(()=>URL.revokeObjectURL(link.href),30000);
}
async function readBackup(file){
  if(!file) return;
  try {
    if(file.size>10000000) throw new Error();
    const data=JSON.parse(await file.text());
    if(!validState(data,bank,writing)) throw new Error();
    stage=data;
    show('記録を置き換えますか？',`<p>今の記録（四択 ${state.log.length} 件）を、バックアップ（四択 ${stage.log.length} 件）の内容で置き換えます。今の下書きやしおりも上書きされます。</p>
      <div class="actions">${button('close','やめる')}${button('apply','置き換える','primary mini')}</div>`);
  } catch { toast('読み込めません。同じ版で作成したバックアップを選んでください。'); }
}
function stopVoice() {
  if(window.speechSynthesis?.speaking || window.speechSynthesis?.pending) window.speechSynthesis.cancel();
}
function readAloud() {
  const synth=window.speechSynthesis;
  if(synth?.speaking||synth?.pending) return stopVoice();
  const voice=synth?.getVoices().find(v=>v.localService && /^ja\b/i.test(v.lang));
  if(!voice) return toast('端末内に利用できる日本語音声が見つかりません。');
  const it=state.round.items[state.round.index],q=byId.get(it.id);
  const msg=it.pick===null ? [q.prompt,...(q.figure?.slice(1)||[]),...it.order.map((n,j)=>letters[j]+'、'+q.choices[n][0])]
    : ['正解は、'+q.choices[q.correct][0],q.choices[q.correct][1],q.tip];
  const utter=new SpeechSynthesisUtterance(msg.join('。'));
  utter.voice=voice; utter.lang='ja-JP';
  utter.onerror=e=>{if(!['canceled','interrupted'].includes(e.error)) toast('読み上げを開始できませんでした。');};
  synth.speak(utter);
}

modal.addEventListener('close',()=>{stage=null; pending=null;startClock();});
document.addEventListener('click',event=>{
  const b=event.target.closest('button');
  if(!b || b.disabled) return;
  if(b.dataset.go) return go(b.dataset.go);
  const {act,value:v}=b.dataset;
  switch(act){
    case 'help': return help();
    case 'close': return modal.close();
    case 'home': case 'stats': case 'writing': return go(act);
    case 'begin': return start(v);
    case 'choose': return start('mix');
    case 'filtered': return begin(plan(found(),state.log,dayKey()).slice(0,state.count));
    case 'one': return begin([v]);
    case 'resume': if(modal.open) modal.close(); return go('quiz');
    case 'replace': {
      const ids=pending; modal.close(); state.round=null; return begin(ids);
    }
    case 'clear': term=''; area=filter='mix'; return render();
    case 'pick': return pick(Number(v));
    case 'next': return next();
    case 'retry': return begin(result.filter(x=>!x.ok).map(x=>x.id));
    case 'save': {
      const had=state.marks.includes(v);
      state.marks=had ? state.marks.filter(id=>id!==v):[...state.marks,v];
      save();
      if(page==='library'&&filter==='saved') listItems();
      else {const parent=b.parentElement;b.outerHTML=markButton(v);parent.querySelector('.mark').focus({preventScroll:true});}
      return toast(had?'保存を解除しました':'問題を保存しました');
    }
    case 'voice': return readAloud();
    case 'case':
      currentCase=writing.find(w=>w.id===v); showModel=false;
      state.notes[v]??={draft:'',checks:[false,false]};
      return go('case');
    case 'model':
      showModel=!showModel; render();
      if(showModel) $('#model').scrollIntoView({block:'nearest'});
      return;
    case 'csv': return download('sukima-log-'+dayKey()+'.csv',csv(state.log),'text/csv');
    case 'backup': return download('sukima-backup-'+dayKey()+'.json',JSON.stringify(state),'application/json');
    case 'restore': $('#restore').value='';return $('#restore').click();
    case 'apply': state=stage; modal.close(); storeOK=true; $('#alert').hidden=true; filter=area='mix';term='';go('home');watch();return toast('バックアップを読み込みました。');
    case 'drop':return show('セットを終了しますか？','<p>解答済みの記録と復習予定を残して、途中の問題セットを終了します。</p><div class="actions">'+button('close','戻る')+button('discard','終了する','primary mini')+'</div>');
    case 'discard':state.round=null;modal.close();return go('home');
    default:return extras(act,v);
  }
});
document.addEventListener('input',e=>{
  const el=e.target;
  if(el.id==='pack'){pasteText=el.value;sandboxPack=null;$('#packResult').textContent='';return;}
  if(el.id==='search'){term=el.value; return listItems();}
  if(el.id==='draft'){
    const n=state.notes[currentCase.id];
    n.draft=el.value; n.checks=[false,false];
    document.querySelectorAll('[data-check]').forEach(c=>c.checked=false);
    const len=[...el.value].length;
    $('#lengthLabel').textContent=len+' / '+currentCase.max+'字';
    $('#lengthLabel').classList.toggle('bad',len>currentCase.max);
    if(showModel) $('#judged').textContent=judgement();
    save();
  }
});
document.addEventListener('change',e=>{
  const el=e.target;
  if(el.id==='course'&&!state.round&&Object.hasOwn(Coach.modes,el.value)){state.course=el.value;filter=area='mix';term='';save();render();return;}
  if(el.id==='length'){state.count=Number(el.value);save();render();$('#length').focus({preventScroll:true});}
  if(el.id==='filter'){filter=el.value;listItems();}
  if(el.id==='area'){area=el.value;listItems();}
  if(el.id==='restore') readBackup(el.files[0]);
  if(el.hasAttribute('data-check')){
    const n=state.notes[currentCase.id];
    if(!n.draft.trim() || [...n.draft].length>currentCase.max) {el.checked=false; toast(judgement());return;}
    n.checks[Number(el.dataset.check)]=el.checked;
    $('#judged').textContent=judgement(); save();
  }
});
document.addEventListener('keydown',e=>{
  if(page!=='quiz'||modal.open||e.ctrlKey||e.altKey||e.metaKey||e.repeat||e.isComposing) return;
  const it=state.round.items[state.round.index];
  if(it.pick===null&&/^[1-4]$/.test(e.key)){e.preventDefault(); pick(it.order[Number(e.key)-1]);}
  if(it.pick!==null&&e.key==='Enter'&&!e.target.closest('button')){e.preventDefault(); next();}
});
window.speechSynthesis?.getVoices();
render();
watch();
