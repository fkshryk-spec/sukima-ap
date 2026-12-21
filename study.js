'use strict';

// One day is a calendar date in the learner's time zone, including across DST.
function dayKey(now = new Date()) {
  return [now.getFullYear(), now.getMonth()+1, now.getDate()].map(n=>String(n).padStart(2,'0')).join('-');
}
function plusDays(day, count) {
  const date = new Date(day+'T00:00:00Z');
  date.setUTCDate(date.getUTCDate()+count);
  return date.toISOString().slice(0,10);
}
function latest(log) {
  return new Map(log.map(entry => [entry.id, entry]));
}

// An early success does not promote the interval. Failed recalls always return tomorrow.
function grade(q, pick, prev, day, seconds) {
  if (!Number.isInteger(pick) || !q.choices[pick]) throw new Error('Unknown choice');
  const ok = pick === q.correct;
  const due = !!prev && prev.due <= day;
  const tested = due && prev.ok ? prev.interval : 0;
  const early = !!prev && !due && ok && prev.ok;
  const interval = early ? prev.interval : ok && tested ? (tested === 1 ? 7 : 30) : 1;
  return {id:q.id, day, pick, ok, seconds: Math.max(0,Math.round(seconds)),
    interval, due: early ? prev.due : plusDays(day, interval), tested,
    gap: tested ? Math.round((Date.parse(day)-Date.parse(prev.day))/86400000) : 0};
}

// Mix categories on first exposure. Within each bucket, put the least recently
// answered items first, including when many items have the same calendar date.
function plan(questions, log, day, kind = 'mix', marks = []) {
  const last = latest(log);
  const position = new Map(log.map((entry,i)=>[entry.id,i]));
  const preferences = ['alg-01','sec-01','db-01','net-01','biz-01','sys-01','pm-01'];
  const chosen = questions.filter(q => {
    const e = last.get(q.id);
    if (kind === 'due') return e && e.due <= day;
    if (kind === 'miss') return e && !e.ok;
    if (kind === 'new') return !e;
    if (kind === 'saved') return marks.includes(q.id);
    return kind === 'mix' || kind === q.group;
  });
  function rank(q) {
    const prev = last.get(q.id);
    if (!prev) {
      const first = preferences.indexOf(q.id);
      return [1,'', first >= 0 ? first : (Number(q.id.split('-')[1]) || 1) * 100];
    }
    return [prev.due <= day ? 0 : !prev.ok ? 2 : 3, prev.due, position.get(q.id)];
  }
  return chosen.sort((a,b)=>{
    const A=rank(a), B=rank(b);
    return A[0]-B[0] || A[1].localeCompare(B[1]) || A[2]-B[2];
  }).map(q=>q.id);
}

function makeRound(ids, random = Math.random) {
  if (!ids.length || new Set(ids).size !== ids.length) throw new Error('Expected unique questions');
  return { index:0, items:ids.map(id=>{
    const order = [0,1,2,3];
    for (let i=3;i>0;i--) {
      const j = Math.floor(random()*(i+1));
      [order[i],order[j]]=[order[j],order[i]];
    }
    return {id, order, pick:null, seconds:0};
  })};
}
function answer(state, question, pick, day, seconds) {
  const cur = state.round?.items[state.round.index];
  if (!cur || question.id !== cur.id || cur.pick !== null) return false;
  const entry = grade(question,pick,latest(state.log).get(cur.id),day,seconds);
  Object.assign(cur,{pick,seconds:entry.seconds,ok:entry.ok});
  state.log.push(entry);
  return true;
}
function summary(log) {
  const n = log.length, ok = log.filter(e=>e.ok).length;
  return {n, ok, percent:n ? Math.round(ok*100/n)+'%' : '—', seconds:log.reduce((s,e)=>s+e.seconds,0)};
}
function newState() {
  return {version:1, marks:[], log:[], round:null, notes:{}, count:5};
}

function validState(s, qs, cases) {
  const ids = new Set(qs.map(q=>q.id));
  const isDay = x => typeof x==='string' && /^\d{4}-\d\d-\d\d$/.test(x) && Number.isFinite(Date.parse(x));
  const validChoice = x => [0,1,2,3].includes(x);
  const validSec = n => Number.isFinite(n) && n>=0;
  if (!s || s.version!==1 || ![3,5,10,999].includes(s.count) || !Array.isArray(s.marks)
    || !s.marks.every(x=>ids.has(x)) || !Array.isArray(s.log) || !s.log.every(e=>e && ids.has(e.id)
    && isDay(e.day) && isDay(e.due) && validChoice(e.pick) && typeof e.ok==='boolean'
    && (!e.tested||Number.isFinite(e.gap)) && [1,7,30].includes(e.interval) && [0,1,7,30].includes(e.tested) && validSec(e.seconds))) return false;
  if (!s.notes || typeof s.notes !=='object' || Array.isArray(s.notes)
    || !Object.entries(s.notes).every(([key,n])=>cases.some(w=>w.id===key) && n && typeof n.draft==='string'
      && Array.isArray(n.checks) && n.checks.length===2 && n.checks.every(c=>typeof c==='boolean'))) return false;
  const checker=typeof module!=='undefined'?require('./coach.js'):Coach;
  if(!checker.valid(s,qs))return false;
  const r=s.round;
  return r===null || !!(r && Array.isArray(r.items) && r.items.length<=ids.size && new Set(r.items.map(i=>i?.id)).size===r.items.length && Number.isInteger(r.index) && r.index>=0 && r.index<r.items.length
    && r.items.every((i,j)=>i && ids.has(i.id) && Array.isArray(i.order) && [...i.order].sort().join(',')==='0,1,2,3'
      && i.order.every(validChoice) && validSec(i.seconds) && (i.pick===null ? j>=r.index : j<=r.index && validChoice(i.pick) && typeof i.ok==='boolean')));
}

function csv(log) {
  const header='日付,問題ID,正解(1)不正解(0),解答秒数,復習間隔の区分(日・0は対象外),前回からの実日数(復習時),次回予定日';
  return '\uFEFF'+[header,...log.map(e=>[e.day,e.id,+e.ok,e.seconds,e.tested,e.tested ? Number(e.gap) : '',e.due].join(','))].join('\r\n');
}
if (typeof module !== 'undefined') module.exports = {dayKey, plusDays, latest, grade, plan, makeRound, answer, summary, newState, validState, csv};
