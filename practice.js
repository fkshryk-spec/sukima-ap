'use strict';
const flashCards=Lessons.compile(units).cards;
const course=()=>state.course||'ap';
const pool=()=>bank.filter(q=>Lessons.track(q,course()));
const shownCards=()=>flashCards.filter(c=>Lessons.track(byId.get(c.id),course()));
const activity=()=>Coach.available(shownCards(),state.memory||{},dayKey());
let deckRun=null, sandboxPack=null, viewedExam=0, alarm=null;
const noteFor=q=>q.kind==='term'?'この説明に合う用語はどれか。':q.kind==='scene'?'この場面に最もよく当てはまるものはどれか。':'';
const stem=q=>esc(q.prompt)+(noteFor(q)?'<small class="task">'+noteFor(q)+'</small>':'');
const courseBox=()=>`<div class="between track"><label for="course">学習コース</label>
  <select id="course" ${state.round?'disabled':''}>${Object.entries(Coach.modes).map(([id,v])=>`<option value="${id}" ${id===course()?'selected':''}>${v}　${bank.filter(q=>Lessons.track(q,id)).length}問</option>`).join('')}</select></div>`;
function modes(){
  const due=activity().old.length;
  const options=[['cards','book','暗記カード',due?`復習 ${due}枚`:'めくって確認'],['coach','bulb','苦手を補う','基本から再挑戦'],['exams','clock','模擬試験',state.exam?'続きから':'5〜80問']];
  return `<section class="modes" aria-label="学習モード">${options.map(([act,ic,name,sub])=>button(act,`<span>${icon(ic,21)}</span><b>${name}</b><small>${sub}</small>`,'mode '+act+'-mode')).join('')}</section>`;
}
function suggestion(){
  const f=Coach.focus(pool(),state.log);
  if(!f)return `<article class="panel pad"><h2>まずは各分野を1問ずつ</h2><p>このコースで直近の解答が誤りの問題はありません。7問の結果から、戻って確認する内容を選べます。</p>${button('diagnose','7分野を試す '+icon('arrow'),'primary mini')}</article>`;
  const {q,ids,count}=f;
  return `<article class="panel pad"><div class="over">${groups[q.group]}　直近の誤答 ${count}問</div><h2>${esc(q.topic)}をおさらい</h2>
    <p>${esc(q.tip)}</p><ol class="route">${ids.map((id,j)=>`<li><b>${id===q.id?'再挑戦':j?'使ってみる':'基本を確認'}</b> ${esc(byId.get(id).topic)}　<small>${id.toUpperCase()}</small></li>`).join('')}</ol>
    ${button('path',ids.length+'問で確かめる '+icon('arrow'),'primary mini',q.id)}</article>`;
}
function coach(){
  const last=latest(state.log), all=pool();
  return `<div class="narrow">${heading('苦手を補う','最後に間違えた問題が多い分野から、いちばん最近の誤答を取り上げます。')}
    ${suggestion()}<div class="heading between"><h2>分野ごとの現在地</h2><span>正解 / 解いた問題</span></div>
    <section class="panel stack">${Object.entries(groups).map(([g,name])=>{
      const qs=all.filter(q=>q.group===g&&last.has(q.id)),wrong=qs.filter(q=>!last.get(q.id).ok);
      return button(wrong.length?'weak':'begin',`${chip(g)}<span><b>${name}</b><span class="status">${wrong.length?'前回の誤答 '+wrong.length+'問を練習':qs.length?'この分野の問題へ':'未回答の分野を試す'}</span></span><em>${qs.length-wrong.length} / ${qs.length}</em>${icon('right',15)}`,'row',g);
    }).join('')}</section><p class="note">四択の通常練習が対象です。各問題の最後の解答だけを数えます。模試は結果から練習へ進めます。</p></div>`;
}
function calendar(){
  const days=Coach.days(state.log,state.cardDays||{},state.exams||[],dayKey(),plusDays);
  const sum=d=>d.n+d.cards+d.exam;
  const n=days.filter(d=>sum(d)>0).length;
  const fmt=d=>Number(d.slice(5,7))+'月'+Number(d.slice(-2))+'日';
  return `<section class="panel pad diary"><div class="between"><h2>学習カレンダー</h2><b>${n} / 35日</b></div>
    <p class="note">${fmt(days[0].day)}から今日まで。日付を選ぶと内訳を表示します。</p>
    <div class="weeks">${days.slice(0,7).map(d=>`<b>${'日月火水木金土'[new Date(d.day+'T00:00:00').getDay()]}</b>`).join('')}
      ${days.map(d=>`<button data-act="detail" data-value="${d.day}" class="cal c${sum(d)>=10?3:sum(d)>=5?2:sum(d)?1:0}" aria-label="${fmt(d.day)}　計${sum(d)}件">${Number(d.day.slice(-2))}</button>`).join('')}</div>
    <p class="note">色の濃さは練習量。四択、カードの自己評価、直近10回の模試の出題数を合計します。記述は含みません。</p></section>`;
}
function cards(){
  const a=activity();
  return `<div class="narrow">${heading('暗記カード','説明を読んで、用語を思い出してから裏返します。')}
    <section class="panel pad">
      <div class="over">今日のカード　全${shownCards().length}枚</div><h2>復習 ${a.old.length}枚　未学習 ${a.fresh.length}枚</h2>
      <p>復習日を迎えたカードを優先します。「もう一度」を選んだカードはこのセットの後ろでもう一度出ます。</p>
      <div class="actions">${a.all.length?button('deck','今日の'+Math.min(5,a.all.length)+'枚 '+icon('arrow'),'primary','today'):'<b>今日の予定は完了です</b>'}${button('anki','Anki用 TSV '+icon('download',16))}</div>
      <p class="note">TSVには標準のカードだけが入ります。点数や下書きは含みません。</p>
    </section>
    ${button('lab','自分の教材を試す・AI用ひな形 '+icon('right',16),'linky lab-link')}
    <div class="heading between"><h2>単元を選ぶ</h2><span>各4枚</span></div>
    <section class="panel stack">${units.map((u,i)=>button('deck',`${chip(u.group)}<span><b>${u.title}</b><span class="status">${groups[u.group]}</span></span>${icon('right',18)}`,'row',i)).join('')}</section></div>`;
}
function runCards(list,privateOnly=false){
  deckRun={queue:list.slice(),total:list.length,reveal:false,privateOnly,again:new Set()};
  go('flash');
}
function flash(){
  const r=deckRun,c=r.queue[0];
  const back=r.privateOnly?'lab':'cards';
  if(!c)return `<div class="narrow"><section class="panel score"><div class="over">今回のカード</div><h1>${r.total}枚を確認</h1>
    <p>${r.privateOnly?'試用分は記録に入りません。':'今日の復習と次のカードは「暗記カード」で確認できます。'}</p>
    <div class="actions">${button(back,'一覧へ戻る','primary') }${button('home','ホームへ')}</div></section></div>`;
  const rating=(level)=>{
    const s=Coach.schedule(state.memory?.[c.id],level,dayKey(),plusDays);
    return button('rate',`<b>${Coach.ratings[level]}</b><small>${r.privateOnly?level===0?'再出題':'次へ':level===0?r.again.has(c.id)?'今日':'セットの最後':s.gap+'日後'}</small>`,'rate r'+level,level);
  };
  return `<div class="narrow"><div class="between quiztop">${button(back,icon('back',16)+' 一覧へ','linky')}<span>${r.privateOnly?'試用中':c.id.toUpperCase()}</span><b>残り ${r.queue.length} 枚</b></div>
    <article class="panel problem flip"><div class="over">${esc(c.title)}</div><h1>${esc(c.cue)}</h1>
    ${r.reveal?`<div class="flipAnswer"><h2>${esc(c.term)}</h2><h3>使う場面</h3><p>${esc(c.scene)}</p>
    <h3>見分けるポイント</h3><p>${esc(c.contrast)}</p></div>
    <div class="ratings">${Coach.ratings.map((_,i)=>rating(i)).join('')}</div>`:button('turn','答えを見る '+icon('arrow'),'primary')}
    </article></div>`;
}
function rateCard(level){
  const r=deckRun;
  if(!r?.reveal||!r.queue.length)return;
  const c=r.queue.shift(),day=dayKey();
  if(!r.privateOnly){
    state.memory??={}; state.cardDays??={};
    state.memory[c.id]=Coach.schedule(state.memory[c.id],level,day,plusDays);
    state.cardDays[day]=(state.cardDays[day]||0)+1;
  }
  if(level===0&&!r.again.has(c.id)){r.again.add(c.id);r.queue.push(c);}
  r.reveal=false; go('flash');
}
const lessonExample={group:'alg',title:'集合の操作',contrast:'どちらか、両方、片方だけ、左だけを小さな集合で試す。',cards:[
  ['和集合','少なくとも一方の集合に入る要素を集める。','講座Aと講座Bのどちらかに登録した人全員に案内する。'],
  ['積集合','二つの集合の両方に含まれる要素を集める。','英語と数学の両方を受ける人だけを数える。'],
  ['差集合','左側の集合のうち右側にない要素を残す。','招待客の一覧から既に返信した人を除いて連絡する。'],
  ['対称差','二つの集合の片方だけに含まれる要素を集める。','二つの名簿を比較し、どちらか一方にしか載っていない人を調べる。']
]};
const authorPrompt='次の例と同じJSONL形式で、新しい単元を1行で作ってください。groupはalg/sys/net/db/sec/pm/biz。cardsには混同しやすい用語を4組、[用語, 答えを含まない定義, 用語を伏せた利用場面] の順で書いてください。各場面は正解が一つに絞れるようにし、contrastには見分けるポイントを記載。原文転載・HTML・個人情報・コードフェンスは禁止。不確かな項目は出力しないでください。例\n'+JSON.stringify(lessonExample);
let pasteText='';
function lab(){
  return `<div class="narrow">${heading('自分の教材を試す','AIや自分で作ったJSONLを、カードと四択に変換できます。端末から送信しません。')}
    <article class="panel pad"><h2>1　ひな形を使う</h2><p>1行で4枚のカードと8問を作ります。書籍や個人情報を入れず、自作の文を使ってください。</p>
    <div class="actions">${button('example','例を入れる')}${button('prompt','AI用の依頼文を表示')}</div>
    <label for="pack"><b>2　JSONLを貼り付ける</b></label>
    <textarea id="pack" rows="6" spellcheck="false" placeholder="1行につき1単元。まず「例を入れる」で試せます。">${esc(pasteText)}</textarea>
    <div class="actions">${button('parse','内容を確認','primary mini')}${button('empty','入力を消す','linky')}</div>
    <p class="note">ページを再読み込みすると入力と試用記録は消えます。形式を検査します。正誤や教材の利用条件は別途確認してください。</p>
    <div id="packResult" role="status">${sandboxPack?packSummary():''}</div></article></div>`;
}
function packSummary(){
  return `<div class="flipAnswer"><h2>${sandboxPack.cards.length}枚・${sandboxPack.questions.length}問</h2>
    <p>${esc(sandboxPack.cards[0].title)} ほか　標準の成績には含めません。</p>
    <div class="actions">${button('demo','カードで試す','primary mini')}${button('trial','四択で試す')}${button('savepack','Anki用 TSV')}</div></div>`;
}
let trialRound=null;
function trial(){
  const {index,items}=trialRound;
  const i=items[index];
  if(!i)return `<section class="panel score"><h1>試用結果　${items.filter(t=>t.ok).length} / ${items.length}</h1>${button('lab','教材に戻る','primary mini')}</section>`;
  const q=sandboxPack.questions[index];
  return `<div class="narrow">${button('lab','試用を終える','linky')}<div class="panel problem"><div class="over">試用　${index+1} / ${items.length}</div><h1>${stem(q)}</h1>
    <div class="options">${i.order.map((k,j)=>`<button class="option ${i.pick===null?'':q.correct===k?'hit':i.pick===k?'wrong':''}" data-act="try" data-value="${k}" ${i.pick===null?'':'disabled'}><span class="letter">${letters[j]}</span><span>${esc(q.choices[k][0])}</span></button>`).join('')}</div>
    ${i.pick===null?'':`<div class="feedback"><h2>${i.ok?'正解':'正答　'+esc(q.choices[q.correct][0])}</h2><p>${esc(q.tip)}</p>${button('trialnext','次へ','primary mini')}</div>`}</div></div>`;
}
function exams(){
  const e=state.exam;
  const history=state.exams||[];
  return `<div class="narrow">${heading('模擬試験','開始後は別の画面でも時間が進みます。提出まで選び直しや見直しができます。')}
  <section class="panel pad"><div class="over">${Coach.modes[e?.course||course()]}</div>
    ${e?`<h2>${e.items.length}問の模試を実施中</h2><p>${e.items.filter(i=>i.pick!==null).length}問回答　残り <b id="remaining">${remain()}</b></p>${button('paper','模試に戻る '+icon('arrow'),'primary')}`:
       `<h2>問題数と制限時間を選ぶ</h2><div class="testtypes">${Object.entries(Coach.tests).map(([n,min])=>button('test',`<b>${n}問</b>${min}分`,'soft',n)).join('')}</div>`}
    <p class="note">分野を混ぜた独自配分の練習です。未回答は0点。正解数と割合を表示し、通常練習の正答率や復習予定には含めません。</p>
    <p class="note">途中で閉じた場合は同じブラウザーで再開できます。期限を過ぎると次に開いたときに採点します。</p></section>
    <div class="between heading"><h2>これまでの模試</h2><span>直近10回</span></div>
    <section class="panel stack">${history.map((x,i)=>button('review',`${chip('sys')}<span><b>${x.day.slice(5).replace('-','/')}　${Coach.modes[x.course]}</b><span class="status">${duration(x.seconds)}　${x.timeout?'時間切れ':'提出済み'}</span></span><em>${summary(x.items).ok} / ${x.items.length}問</em>${icon('right',16)}`,'row',i)).join('')||'<p class="empty">提出すると結果と解説を開けます。</p>'}</section></div>`;
}
function remain(){
  const secs=Math.max(0,Math.ceil((state.exam.end-Date.now())/1000));
  return Math.floor(secs/60)+'分'+String(secs%60).padStart(2,'0')+'秒';
}
function tick(){
  const e=state.exam;
  if(!e)return;
  if(Date.now()>=e.end){
    const watching=page==='paper'||page==='exams';
    if(watching&&modal.open)modal.close();
    return submitExam(watching,true);
  }
  const clock=$('#remaining');if(clock)clock.textContent=remain();
}
function watch(){
  if(alarm!==null){clearInterval(alarm);alarm=null;}
  if(state.exam){alarm=setInterval(tick,1000);tick();}
}
function submitExam(open=true,timeout=false){
  const e=state.exam;if(!e)return;
  const time=Math.min(Date.now(),e.end);
  const exam=Coach.finish(e,byId,dayKey(new Date(time)),time);
  state.exams=[exam,...(state.exams||[])].slice(0,10);
  state.exam=null;
  watch();save();
  if(open){viewedExam=0;go('report');}
  else if(timeout){if(page==='home'||page==='stats')render();toast('模試の時間が終わりました。「模擬試験」で結果を確認できます。');}
}
function paper(){
  const e=state.exam,i=e.items[e.index],q=byId.get(i.id);
  return `<div class="narrow">
  <div class="between quiztop">${button('exams',icon('back',16)+' 一覧','linky')}<b class="clock" id="remaining">${remain()}</b><b>${e.index+1} / ${e.items.length} 問</b></div>
  ${ratio(e.items.filter(it=>it.pick!==null).length,e.items.length)}
  <section class="panel problem"><div class="between"><span class="status">${groups[q.group]}</span>${button('flag',i.flag?'★ 見直し中':'☆ 見直す','linky')}</div>
   <h1>${stem(q)}</h1>${figure(q)}<div class="options">${i.order.map((k,j)=>`<button data-act="answerTest" data-value="${k}" aria-pressed="${i.pick===k}" class="option"><span class="letter">${letters[j]}</span><span>${esc(q.choices[k][0])}</span></button>`).join('')}</div>
   <div class="between actions">${e.index?button('jump','前の問題','soft',e.index-1):'<span></span>'}
     ${e.index<e.items.length-1?button('jump','次の問題 '+icon('right',17),'primary mini',e.index+1):button('confirmExam','提出する','primary mini')}</div></section>
  <section class="panel pad"><h2>解答状況</h2><p class="note">緑は解答済み、★ は見直し。番号で移動できます。</p>
   <div class="jump">${e.items.map((it,j)=>`<button data-act="jump" data-value="${j}" class="${it.pick!==null?'answered':''}" ${j===e.index?'aria-current="step"':''} aria-label="問${j+1}　${it.pick===null?'未回答':'解答済み'}${it.flag?'　見直し':''}">${j+1}${it.flag?'★':''}</button>`).join('')}</div>
   ${button('confirmExam','解答を提出','soft')}</section></div>`;
}
function report(){
  const e=state.exams[viewedExam],s=summary(e.items);
  return `<div class="narrow">${button('exams',icon('back',16)+' 模試一覧','linky')}
  <section class="panel score"><div class="over">${Coach.modes[e.course]}　${e.timeout?'時間切れ':'模試の結果'}</div><h1>${s.ok}<small> / ${s.n} 問正解</small></h1>
  <p>正答率 ${s.percent}　・　${duration(e.seconds)}　・　未回答 ${e.items.filter(i=>i.pick===null).length}問</p>
  <div class="actions">${s.n>s.ok?button('fromExam','誤答・未回答を通常練習で解く','primary mini'):''}${button('home','ホームへ','linky')}</div></section>
  <div class="heading between"><h2>答えと解説</h2><span>タップで開く</span></div><section class="panel stack">
  ${e.items.map((i,j)=>{
    const q=byId.get(i.id);
    return `<details><summary><span class="${i.ok?'good':'bad'}">${i.pick===null?'未回答':i.ok?'正解':'不正解'}</span><b>${j+1}　${esc(q.topic)}</b><span>${q.id.toUpperCase()}</span></summary>
    <div class="inside"><b>${stem(q)}</b>${figure(q)}
    ${i.pick!==null&&!i.ok?`<p>選んだ答え　${esc(q.choices[i.pick][0])}　${esc(q.choices[i.pick][1])}</p>`:''}
    <p class="good">正答　${esc(q.choices[q.correct][0])}</p><p>${esc(q.choices[q.correct][1])}</p><p>${esc(q.tip)}</p></div></details>`;
  }).join('')}</section></div>`;
}
function extras(act,v){
  const e=state.exam;
  if(page==='paper'&&e&&Date.now()>=e.end)return tick();
  switch(act){
    case 'coach': case 'cards': case 'lab': case 'exams': case 'paper':return go(act);
    case 'weak':return begin(choose('miss').filter(id=>byId.get(id).group===v).slice(0,state.count));
    case 'diagnose':return begin(Object.keys(groups).map(g=>choose(g)[0]).filter(Boolean));
    case 'path':return begin(Coach.remedy(byId.get(v),pool()));
    case 'detail':{
      const d=Coach.days(state.log,state.cardDays||{},state.exams||[],dayKey(),plusDays).find(d=>d.day===v);
      if(d)show(v.replaceAll('-','/'),`<p>通常の四択　${d.n}問（正解${d.ok}問）<br>カードの自己評価　${d.cards}回<br>提出した模試　${d.exam}問分</p>${button('close','閉じる','primary mini')}`);
      return;
    }
    case 'deck':return runCards(v==='today'?activity().all.slice(0,5):flashCards.slice(Number(v)*4,Number(v)*4+4));
    case 'turn':deckRun.reveal=true;return render();
    case 'rate':return rateCard(Number(v));
    case 'anki':return download('sukima-cards.tsv',Lessons.tsv(shownCards()),'text/tab-separated-values');
    case 'example':case 'empty':pasteText=act==='empty'?'':JSON.stringify(lessonExample);sandboxPack=null;return render();
    case 'prompt':return show('AIに渡す依頼文',`<p>用語のテーマを加えて、必要な部分をコピーできます。個人の学習記録は入りません。</p><textarea rows="9" aria-label="依頼文" readonly>${esc(authorPrompt)}</textarea>${button('close','閉じる','primary mini')}`);
    case 'parse':{
      const out=$('#packResult');
      try{sandboxPack=Lessons.compile(Lessons.parse($('#pack').value));out.innerHTML=packSummary();}
      catch(err){sandboxPack=null;out.textContent=err.message;}
      out.scrollIntoView({block:'nearest'});return;
    }
    case 'savepack':return download('my-cards.tsv',Lessons.tsv(sandboxPack.cards),'text/tab-separated-values');
    case 'demo':return runCards(sandboxPack.cards,true);
    case 'trial':trialRound=makeRound(sandboxPack.questions.map(q=>q.id));return go('trial');
    case 'try':{
      const {items,index}=trialRound;
      items[index].pick=Number(v);items[index].ok=Number(v)===sandboxPack.questions[index].correct;return render();
    }
    case 'trialnext':trialRound.index++;return go('trial');
    case 'test':return show('模試を始めますか？',`<p>${Coach.modes[course()]}　${v}問・${Coach.tests[v]}分<br>開始すると途中で時計を止められません。</p><div class="actions">${button('launch','開始する','primary mini',v)}${button('close','やめる')}</div>`);
    case 'launch':if(!e){modal.close();state.exam=Coach.start(pool(),Number(v),Date.now(),course());go('paper');watch();}return;
    case 'jump':e.index=Number(v);return go('paper');
    case 'answerTest':e.items[e.index].pick=Number(v);save();return render();
    case 'flag':e.items[e.index].flag=!e.items[e.index].flag;save();return render();
    case 'confirmExam':return show('採点して終了しますか？',`<p>未回答 ${e.items.filter(i=>i.pick===null).length}問　見直し ${e.items.filter(i=>i.flag).length}問<br>提出後は変更できません。</p><div class="actions">${button('close','戻って見直す')}${button('handIn','提出して採点','primary mini')}</div>`);
    case 'handIn':modal.close();return submitExam();
    case 'review':viewedExam=Number(v);return go('report');
    case 'fromExam':return begin(state.exams[viewedExam].items.filter(i=>!i.ok).map(i=>i.id));
  }
}
