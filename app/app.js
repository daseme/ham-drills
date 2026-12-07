"use strict";
/* The shared app: one exam's drills, from that exam's exam.js and data.js, with its explain.js fetched after the first screen. Loaded by each exam's index.html. */
/* Shapes the badges draw from, placed first in the page. */
document.body.insertAdjacentHTML("afterbegin",`<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>
 <g id="tower" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">
  <path d="M20 66 L32 30 L44 66"/><path d="M32 30 V22"/><path d="M27.4 44 H36.6 M24.6 52 H39.4 M22 60 H42"/><path d="M18 66 H46"/></g>
 <path id="towerx" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" d="M27.4 44 L39.4 52 M36.6 44 L24.6 52 M24.6 52 L42 60 M39.4 52 L22 60"/>
 <path id="arc1" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" d="M27.4 26.6 A6.5 6.5 0 0 1 25.6 20.9 M36.6 26.6 A6.5 6.5 0 0 0 38.4 20.9"/>
 <path id="arc2" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" d="M24.2 29.8 A11 11 0 0 1 21.2 20.1 M39.8 29.8 A11 11 0 0 0 42.8 20.1"/>
 <path id="arc3" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" d="M21.0 33.0 A15.5 15.5 0 0 1 16.6 20.4 M43.0 33.0 A15.5 15.5 0 0 0 47.4 20.4"/>
</defs></svg>`);
const $=id=>document.getElementById(id);
const esc=s=>String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
/* A deck's cheat sheet: its own text, or one the exam draws (a band chart, say). */
const cheatOf=d=>d.cheat||(window.EXAM_CONFIG.cheats||{})[d.id]||"";
/* A math question's formula box, from the deck drilled or, for a math question met in its pool section, from the
   Math deck: [formula, legend, steps?, mistakes?]. A step is [rule in words, calculation] or a heading string; the
   mistakes are keyed by the option's index in the pool's order, for the wrong options a common slip produces. */
const mathF=(d,id)=>(d.F&&d.F[id])||(DECK.math&&DECK.math.F&&DECK.math.F[id])||null;
/* The worked steps: open after a miss, behind Show the work after a right answer. */
const workBox=(steps,ok)=>{const h=steps.map(s=>typeof s==="string"?`<p class="shead">${s}</p>`:`<div class="step"><p class="rule">${s[0]}</p>${s[1]?`<p class="calc">${s[1]}</p>`:""}</div>`).join("");
  return ok?`<details class="work"><summary>Show the work</summary>${h}</details>`:`<div class="work">${h}</div>`};
/* A question is a struggle when it has been missed at least STUCK times and on at least half its tries, so a card
   missed often long ago but answered right since does not count. */
const STUCK=3;
const isStuck=r=>!!r&&(r.w||0)>=STUCK&&2*(r.w||0)>=(r.n||0);
/* On a miss of a struggling card, ways to come at it differently: explaining the answer, a memory hook written
   here, and the drill of the topic it belongs to. The explanation below opens with it. */
function stuckBox(d,id,opened){
  const r=srsOf(d.id)[id],ck=d.CON&&d.CON[id],pr=ck&&d.P&&d.P[ck],n=pr?d.Q.filter(q=>d.CON[q[0]]===ck).length:0,had=!!HOOKS[id];
  return `<div class="stuck"><p><b>Missed ${r.w} of ${r.n} tries.</b> Another pass the same way may not stick.${opened?" The explanation is open below.":""} Try one of these:</p><ul>
    <li>Say in your own words why the right answer is right, and why the one you picked is not.</li>
    <li>${had?"Your hook hasn't held yet; try a different one":"Make a hook"}: a picture, a rhyme, or a link to something you already know. <button class="linkbtn" id="writeHook">${had?"Change your hook":"Write it here"}</button> It shows after this question each time it comes back.</li>
    ${pr&&n>1?`<li><a href="#${d.id}/p/${ck}">Drill the ${n} questions on ${pr[0]}</a>, the topic this one belongs to. This leaves the current drill.</li>`:""}</ul></div>`}
/* The learner's hook under an answered card: shown with Edit, or the box to write it in. */
function hookArea(id,editing){
  const box=$("hookArea");if(!box)return;
  box.innerHTML=editing?`<div class="hookedit"><label for="hookText">Your hook for ${esc(id)}</label><textarea id="hookText" rows="2" maxlength="${HOOK_MAX}"></textarea>
    <div class="hookbtns"><button class="btn ghost" id="saveHook">Save hook</button><button class="linkbtn" id="cancelHook">Cancel</button></div></div>`
    :HOOKS[id]?`<p class="hook"><b>Your hook:</b> ${esc(HOOKS[id])} <button class="linkbtn" id="editHook">Edit</button></p>`:"";
  if(editing){const t=$("hookText");t.value=HOOKS[id]||"";t.focus();
    $("saveHook").onclick=()=>{saveHook(id,$("hookText").value);hookArea(id,false);toast(HOOKS[id]?"Hook saved.":"Hook removed.")};
    $("cancelHook").onclick=()=>hookArea(id,false)}
  else if($("editHook"))$("editHook").onclick=()=>hookArea(id,true);
}
/* A page beside the app that a deck points to, from EXAM_CONFIG.extras[deck id]: {href, text}. */
const extraOf=d=>{const x=(window.EXAM_CONFIG.extras||{})[d.id];return x?`<a href="${x.href}">${esc(x.text)}</a>`:""};
/* A flash card's drawing, if the exam draws one for that deck (a band's bar, say). */
const artOf=(d,c)=>{const a=window.EXAM_CONFIG.art;return a&&a[d.id]?a[d.id](c):""};
const IV=[0,1,3,7,16,35],MASTER=3;
const dayNum=()=>{const d=new Date();return Math.floor((d.getTime()-d.getTimezoneOffset()*60000)/86400000)};
const shuffle=a=>{a=a.slice();for(let k=a.length-1;k>0;k--){const j=Math.floor(Math.random()*(k+1));[a[k],a[j]]=[a[j],a[k]]}return a};
const DECK=Object.fromEntries(DECKS.map(d=>[d.id,d]));
const POOL=DECKS.filter(d=>d.exam>0);
/* Everything that makes this one exam's drills, from exam.js. */
const C=window.EXAM_CONFIG;
/* While an exam's sections are still being written, only the finished ones are in DECKS. */
const COMPLETE=POOL.length===C.sections;
const NUMBER=["no","one","two","three","four","five","six","seven","eight","nine","ten"];
const {FIGS,FIG_KEY}=C.figures,{plan:DEMO_PLAN,lapse:DEMO_LAPSE,seed:DEMO_SEED}=C.demo||{};

/* ---------- storage ---------- */
/* ?demo opens the app as a sample learner under its own namespace, so a visitor's own progress is never read or touched. */
const DEMO=!!C.demo&&new URLSearchParams(location.search).has("demo");
const NS=DEMO?C.demoNs:C.ns;
const get=(k,f)=>{try{const v=localStorage.getItem(NS+k);return v==null?f:JSON.parse(v)}catch(e){return f}};
const put=(k,v)=>{try{localStorage.setItem(NS+k,JSON.stringify(v))}catch(e){toast("Couldn't save progress on this device.")}};
const drop=k=>{try{localStorage.removeItem(NS+k)}catch(e){}};
const SRS={};
/* Stored records are checked the first time a deck is read: a damaged one (an old import, say) is dropped, and
   unknown ids (withdrawn questions) go with it. The deck is rewritten only when something changed. */
const srsOf=id=>SRS[id]||(SRS[id]=loadSrs(id));
function loadSrs(id){const raw=get("srs:"+id,{});if(!DECK[id]||!raw||typeof raw!=="object")return {};
  const ids=new Set(itemIds(DECK[id])),out={};let changed=false;
  for(const k in raw){const r=ids.has(k)?validRecord(raw[k]):null;if(r){out[k]=r;if(Object.keys(raw[k]).length!==Object.keys(r).length||Object.keys(r).some(f=>r[f]!==raw[k][f]))changed=true}else changed=true}
  if(changed){SRS[id]=out;saveSrs(id)}
  return out}
const saveSrs=id=>{put("srs:"+id,SRS[id]);updateBadge()};
function mergeSrs(a,b){const o={...a};for(const k in b){const x=o[k],y=b[k];if(!y)continue;const lx=x?(x.last??-1):-2,ly=y.last??-1;if(!x||ly>lx||(ly===lx&&(y.n||0)>(x.n||0)))o[k]=y}return o}
/* A record from a backup, or null if it is damaged: lv and due must be whole numbers in range, the rest the right
   kind when present (a version 1 backup has no w on a card never missed). Only these seven fields are kept, and
   due is clamped to today plus the longest interval, so a stray value cannot park a card out of reach. */
const isInt=v=>Number.isInteger(v);
function validRecord(r,t=dayNum()){
  if(!r||typeof r!=="object"||!isInt(r.lv)||r.lv<0||r.lv>=IV.length||!isInt(r.due))return null;
  const o={lv:r.lv,due:Math.min(r.due,t+IV[IV.length-1])};
  for(const k of ["last","fail"]){if(k in r){if(r[k]!==null&&!isInt(r[k]))return null;o[k]=r[k]===null?null:Math.min(r[k],t)}}
  for(const k of ["n","w"]){if(k in r){if(!isInt(r[k])||r[k]<0)return null;o[k]=r[k]}}
  if("n" in o&&"w" in o&&o.w>o.n)return null;
  if("ts" in r){if(typeof r.ts!=="number")return null;o.ts=r.ts}
  return o;
}
function importDecks(decks){let n=0,dropped=0;
  for(const id in decks){const d=DECK[id],src=decks[id];if(!d||!src||typeof src!=="object")continue;
    const ok={},ids=new Set(itemIds(d));
    for(const k in src){if(!ids.has(k))continue;const r=validRecord(src[k]);if(r)ok[k]=r;else dropped++}
    SRS[id]=mergeSrs(srsOf(id),ok);saveSrs(id);n++}
  return {decks:n,dropped}}
if(navigator.storage&&navigator.storage.persist)navigator.storage.persist().catch(()=>{});

/* ---------- drill counters ----------
   The three drills (questions, flash cards, symbols) share three lines. A session's start pool is what was due when
   it began; the live count is how many of those are still due, so a miss (due again today) keeps counting and a
   card that becomes due after midnight does not. The position counts the session's list, which grows by one
   repeat per miss; the score counts distinct items, so a repeat never moves it. */
const sessionLine=(base,left,tail)=>`${base?`${base} due today, ${left?`${left} still to get right`:"all answered right"}`:"Nothing due today"}${tail}.`;
const posLine=(noun,i,items,base)=>{const rep=items.length-base;return items.length?`${noun} ${Math.min(i+1,items.length)} of ${items.length}${rep>0?`, including ${rep} ${rep===1?"repeat":"repeats"}`:""}`:""};
const scoreLine=(noun,fr,fd)=>fd?`${fr} of ${fd} ${fd===1?noun:noun+"s"} right on the first try`:"";
const repMark=re=>re?`<p class="topic rep" id="qrep">Repeat</p>`:"";
const repLabel=(re,ids)=>`${re?"qrep ":""}${ids}`;

/* A flash card's record key is its short key when it has one, else its name; a key survives rewording. */
const cardKey=c=>c.k||c.n;
const itemIds=d=>d.S?d.S.map(s=>s.n):d.flash?d.flash.map(cardKey):d.Q.map(q=>q[0]);
const isDue=(id,k)=>{const r=srsOf(id)[k];return !r||r.due<=dayNum()};
const isMastered=(id,k)=>{const r=srsOf(id)[k];return !!r&&r.lv>=MASTER};
const isSeen=(id,k)=>!!srsOf(id)[k];
/* A miss sets due and fail to the same day; a right answer later that day moves due on. So this is "the last answer was a miss". */
const lastMissed=(id,k)=>{const r=srsOf(id)[k];return !!r&&r.lv===0&&r.fail!=null&&r.due===r.fail};
/* One answer on day t, as a new record; the scheduler itself, shared by record and the demo seed. */
function step(r0,ok,t,exam=EXAM.day){
  const r={...(r0||{lv:0,due:t,last:null,fail:null})};
  if(!ok){r.lv=0;r.due=t;r.fail=t}
  else if(r.fail===t){r.lv=0;r.due=t+1}
  else if(r.last!==t){r.lv=Math.min(r.lv+1,IV.length-1);r.due=t+capInterval(IV[r.lv],t,exam)}
  r.last=t;r.n=(r.n||0)+1;if(!ok)r.w=(r.w||0)+1;return r;
}
function record(id,k,ok,rest){
  /* The day is touched before the step, so a first answer that is the day's first touch counts as due, not done.
     With rest (the quick set), a miss waits for tomorrow at level 0, the record a miss put right the same day would
     have: the set leaves nothing behind that reads as due today. */
  const t=dayNum();touchDay(t);const s=srsOf(id);s[k]=step(s[k],ok,t);if(rest&&!ok)s[k].due=t+1;s[k].ts=Date.now();saveSrs(id);noteAnswer(t);
  if(ok)awardBadges(DECK[id]);
}
/* True if this card has ever been answered correctly; a miss on such a card gets a Lemon line instead of "Not quite."
   The two Lemon lines take turns within a visit: Jack Donaghy, then Malcolm Tucker, then Jack again. Exam day keeps to "Not quite." */
const hadRight=(id,k)=>{const r=srsOf(id)[k];return !!r&&((r.n||0)>(r.w||0)||r.lv>0)};
const LEMONS=["Good God, Lemon!","Difficult difficult, lemon difficult."];let lemonTurn=0;
const missText=lemon=>lemon&&!examToday()?LEMONS[lemonTurn++%LEMONS.length]:"Not quite.";
function stats(d){const ids=itemIds(d),t=dayNum();
  return{total:ids.length,due:ids.filter(k=>isDue(d.id,k)).length,seen:ids.filter(k=>isSeen(d.id,k)).length,
    mastered:ids.filter(k=>isMastered(d.id,k)).length,tomorrow:ids.filter(k=>{const r=srsOf(d.id)[k];return r&&r.due===t+1}).length}}
/* An unseen card counts as due, so untouched decks would swamp the home count. Home counts reviews only. */
const reviewsDue=d=>itemIds(d).filter(k=>isSeen(d.id,k)&&isDue(d.id,k)).length;
const dueTomorrow=d=>{const t=dayNum(),s=srsOf(d.id);return itemIds(d).filter(k=>s[k]&&s[k].due===t+1).length};
/* ---------- the quick set ----------
   A sitting is 20 questions, so a growing pile of reviews never reads as the day's task. The set takes the reviews
   that lose most by waiting: a card whose last answer was a miss, then the lowest level, then the longest overdue,
   with a quarter kept for the cards unseen the longest (withOldest).
   With fewer than 20 due it tops up with questions not yet met, from the first section that has any, in the order
   of their basics. So reviews come before new material, and a backlog shrinks before it can grow. With every
   question met and fewer than 20 due, the rest are cards not due yet, the weakest first and those already answered
   today last, so there is always a set to take. A short set (SHORT) is the same pick cut at 10, the day's floor. */
const QUICK=20,SHORT=10;
/* The set the learner took last, 20 or 10, is the one home is built around: its button leads, and the headline,
   the icon badge and the exam pace line use its size. So a 10-a-day learner sees a 10-a-day app, without a setting. */
let MYSET=get("set",QUICK);
const lead=()=>MYSET===SHORT?SHORT:QUICK;
/* A quarter of a set (5 of 20, 3 of 10) is kept for the cards unseen the longest, whatever their level. Without
   it, a pile bigger than the set is served weakest first every day, and a well-known card last seen weeks ago
   never reaches the front; the last week before an exam, when the date brings every card due, is all such piles.
   The rest of the set keeps its order; among cards last seen the same day, the weaker comes first. */
const oldShare=n=>Math.ceil(n/4);
function withOldest(sorted,n){if(sorted.length<=n)return sorted.slice();const k=oldShare(n);
  return sorted.slice(0,n-k).concat(sorted.slice(n-k).sort((a,b)=>(a.r.last??-1)-(b.r.last??-1)).slice(0,k))}
/* A section's unseen questions in teaching order: topic by topic as the basics run, then any with no basics. */
function freshIn(d,qs=d.Q){const ord=Object.keys(d.P||{}),at=q=>{const i=d.CON?ord.indexOf(d.CON[q[0]]):-1;return i<0?ord.length:i};
  return qs.filter(q=>!isSeen(d.id,q[0])).map((q,i)=>[at(q),i,q]).sort((a,b)=>a[0]-b[0]||a[1]-b[1]).map(x=>x[2])}
/* The exam-day set: a warm-up from what has been met, due or not, and nothing new. Cards whose last answer was a
   miss, then the most missed of those not mastered, then the lowest level; a card answered today goes last, so
   another set brings others. A quarter is the cards unseen the longest, as in any set. */
function warmUp(n){const t=dayNum(),c=[];
  for(const d of POOL){const r=srsOf(d.id);for(const q of d.Q){const x=r[q[0]];if(x)c.push({d,q,r:x,a:x.last===t?1:0,m:lastMissed(d.id,q[0])?0:1,w:x.lv>=MASTER?0:(x.w||0),i:c.length})}}
  c.sort((a,b)=>a.a-b.a||a.m-b.m||b.w-a.w||a.r.lv-b.r.lv||a.r.due-b.r.due||a.i-b.i);
  return withOldest(c,n).map(({d,q})=>({d,q}))}
function quickSet(n=QUICK){const t=dayNum(),rev=[];
  /* While the exam date is today the set is the warm-up, and is named so on home and in the drill. */
  if(EXAM.day===t){const reviews=warmUp(n);if(reviews.length)return {reviews,fresh:[],extra:[],size:reviews.length,warm:true}}
  for(const d of POOL){const r=srsOf(d.id);for(const q of d.Q){const x=r[q[0]];if(x&&x.due<=t)rev.push({d,q,r:x,m:lastMissed(d.id,q[0])?0:1,i:rev.length})}}
  rev.sort((a,b)=>a.m-b.m||a.r.lv-b.r.lv||a.r.due-b.r.due||a.i-b.i);
  const reviews=withOldest(rev,n).map(({d,q})=>({d,q})),fresh=[];
  for(const d of POOL){if(reviews.length+fresh.length>=n)break;for(const q of freshIn(d)){if(reviews.length+fresh.length>=n)break;fresh.push({d,q})}}
  const rest=[];
  if(reviews.length+fresh.length<n)for(const d of POOL){const r=srsOf(d.id);for(const q of d.Q){const x=r[q[0]];if(x&&x.due>t)rest.push({d,q,r:x,a:x.last===t?1:0,i:rest.length})}}
  rest.sort((a,b)=>a.a-b.a||a.r.lv-b.r.lv||a.r.due-b.r.due||a.i-b.i);
  const extra=rest.slice(0,n-reviews.length-fresh.length).map(({d,q})=>({d,q}));
  return {reviews,fresh,extra,size:reviews.length+fresh.length+extra.length}}

/* ---------- the week ----------
   A goal of 7 days with 2 days off in reserve, so 5 studied days make the week. Weeks run Monday to Sunday: day 0
   (1970-01-01) was a Thursday, so (day+3)%7 is the weekday with Monday 0. A day is met when a practice exam was
   finished, or when the distinct items answered reach the floor: 10, or the reviews due at the day's first touch
   when fewer (and at least one). The amount to study is the scheduler's business; the floor only marks showing up. */
const weekday=day=>(day+3)%7;
const weekStart=day=>day-weekday(day);
const dayFloor=e=>e&&e.d>=1?Math.min(10,e.d):10;
const dayMet=e=>!!e&&(!!e.x||(e.n||0)>=dayFloor(e));
/* The log, under `days`: {<day>: {d, n, x}}. d is the pool reviews due at the day's first touch, n the distinct
   items answered that day (recounted from the records' `last` and never lowered, so a section reset cannot empty
   a dot), x true once a practice exam was finished, or on the day of the real exam once the learner says how it went (satDay). Damaged entries, and days that haven't come, are dropped on load; old ones on save. */
function cleanDays(raw,t=dayNum()){const out={};if(!raw||typeof raw!=="object"||Array.isArray(raw))return out;
  for(const k in raw){const v=raw[k];if(!/^\d+$/.test(k)||+k>t||!v||typeof v!=="object"||!isInt(v.n)||v.n<0)continue;
    const e={n:v.n};if(isInt(v.d)&&v.d>=0)e.d=v.d;if(v.x===true)e.x=true;out[k]=e}
  return out}
let DAYS=cleanDays(get("days",null));
const saveDays=()=>{const old=dayNum()-400;for(const k in DAYS)if(+k<old)delete DAYS[k];put("days",DAYS)};
const poolDue=()=>POOL.reduce((a,d)=>a+reviewsDue(d),0);
const answeredOn=t=>DECKS.reduce((a,d)=>a+Object.values(srsOf(d.id)).filter(r=>r.last===t).length,0);
function touchDay(t=dayNum()){let e=DAYS[t];if(!e){e=DAYS[t]={d:poolDue(),n:0};saveDays()}return e}
const noteAnswer=(t=dayNum())=>{const e=touchDay(t);e.n=Math.max(e.n,answeredOn(t));saveDays()};
const todayMet=()=>dayMet(DAYS[dayNum()]);
/* Sitting the exam is showing up: the exam's day is met, whether or not anything was drilled and however it went. */
function satDay(day){if(!isInt(day)||day>dayNum())return;(DAYS[day]||(DAYS[day]={n:0})).x=true;saveDays()}
/* Before the log existed, the records' last days are all there is: two weeks of them become entries, once. What was
   due on such a day is unknown, so its floor is what was answered: a day the learner showed up keeps its credit.
   Runs just before the first screen, once everything it may touch (a deck's save updates the icon badge) exists. */
function backfillDays(){if(get("days",null)!=null)return;const t=dayNum();let any=false;
  for(let k=t-13;k<=t;k++){const n=answeredOn(k);if(n>0){DAYS[k]={d:n,n};any=true}}
  if(any)saveDays()}
/* A backup's log merges day by day: the larger count, an exam from either, the due count from whichever has one
   (the smaller when both do). Days the backup never logged are rebuilt from the records just imported. */
function mergeDays(src){const t=dayNum(),s=cleanDays(src);
  for(const k in s){const a=DAYS[k],b=s[k];if(!a){DAYS[k]=b;continue}
    a.n=Math.max(a.n,b.n);if(b.x)a.x=true;if(b.d!=null)a.d=a.d==null?b.d:Math.min(a.d,b.d)}
  for(let k=t-13;k<=t;k++)if(!DAYS[k]){const n=answeredOn(k);if(n>0)DAYS[k]={d:n,n}}
  saveDays()}
/* The strip: this week's seven dots and the line under them. A week is made by five met days; weeks in a row
   counts made weeks back from last week, plus this one once made; the line says which ("3 weeks in a row before this week.",
   "4 weeks in a row including this week."). Days before the log began are neither studied
   nor days off, so a learner who starts on a Thursday is not shown three days off they never took; they do use
   up the slack, since the week still needs five days. No line ever names a lost week: an unwinnable week just
   counts its days, and Monday starts fresh. */
function weekMade(ws){let n=0;for(let k=0;k<7;k++)if(dayMet(DAYS[ws+k]))n++;return n>=5}
function weeksInARow(t){let n=0,ws=weekStart(t);if(weekMade(ws))n++;for(ws-=7;weekMade(ws);ws-=7)n++;return n}
const DAY_NAMES=["Monday","Tuesday","Wednesday","Thursday","Friday","Saturday","Sunday"];
function weekState(t=dayNum()){
  const keys=Object.keys(DAYS),start=keys.length?Math.min(...keys.map(Number)):Infinity;
  const shown=Object.values(DAYS).some(e=>e.n>=1||e.x),ws=weekStart(t),todayMet=dayMet(DAYS[t]);
  let done=0,off=0,neutral=0,nth=0;const dots=[];
  for(let i=0;i<7;i++){const d=ws+i,met=dayMet(DAYS[d]);let cls="",label=DAY_NAMES[i];
    if(met){done++;nth++;cls=nth>5?"bonus":"done";label+=", studied"}
    else if(d<t){if(d>=start){off++;cls="off";label+=", day off"}else neutral++}
    if(d===t){cls=cls?cls+" now":"now";label=`${DAY_NAMES[i]}, today, ${met?"studied":"not yet"}`}
    dots.push({wd:"MTWTFSS"[i],cls,label})}
  const left=2-off-neutral,remaining=6-weekday(t)+(todayMet?0:1),winnable=done+remaining>=5,k=5-done,s=n=>n===1?"":"s";
  const made=done>=5,sofar=done?`${done} day${s(done)} this week`:"Nothing yet this week";
  const line=made?`<span class="ok">Week made,</span> ${done} days.`
    :!winnable?`${sofar}.`
    :left>0?`${sofar}, ${left} day${s(left)} off left.`
    :todayMet?`${sofar}; ${k===1?"the next one makes it.":`the next ${k} make it.`}`
    :k===1?"Today makes this week.":k===2?"Today and tomorrow make this week.":`Today and the next ${k-1} days make this week.`;
  const back=!todayMet&&![1,2,3].some(b=>dayMet(DAYS[t-b]))&&Object.values(DAYS).some(dayMet),w=weeksInARow(t);
  const small=back?"The cards waited. A missed stretch doesn't undo the spacing.":w>=2?(made?`${w} weeks in a row including this week.`:`${w} weeks in a row before this week.`):"";
  return {shown,made,dots,line,small};
}
/* The end of the session that filled today's dot says so; a session that began with the day already met says nothing. */
const todayLine=was=>!was&&todayMet()?`<p class="win">Today's in.${examToday()?"":` ${weekState().line}`}</p>`:"";
function weekBlock(){const w=weekState();if(!w.shown)return "";
  return `<div class="week"><ul class="days" aria-label="This week">${w.dots.map(d=>`<li class="d${d.cls?" "+d.cls:""}" aria-label="${d.label}"><i></i>${d.wd}</li>`).join("")}</ul>${examToday()?"":`<p class="wl">${w.line}${w.small?`<small>${w.small}</small>`:""}</p>`}</div>`}
/* ---------- app icon badge ----------
   On an installed app the icon carries the pool questions due today, never more than the learner's set (lead); once those are
   done it carries tomorrow's, so the icon still says something in the morning. With nothing coming, no badge.
   On exam day there is no badge, and on the eve none for tomorrow, so exam morning starts with a clean icon.
   iOS shows it only once notification permission is granted (asked from a tap on home); Android needs nothing. */
const badgeCount=()=>examToday()?0:Math.min(lead(),POOL.reduce((a,d)=>a+reviewsDue(d),0)||(examEve()?0:POOL.reduce((a,d)=>a+dueTomorrow(d),0)));
function updateBadge(){
  if(DEMO||!navigator.setAppBadge)return;
  const n=badgeCount();
  try{(n?navigator.setAppBadge(n):navigator.clearAppBadge()).catch(()=>{})}catch(e){}
}
const badgeAsk=()=>!DEMO&&navigator.standalone===true&&!!navigator.setAppBadge&&!!window.Notification&&Notification.permission==="default";

/* ---------- demo seed ----------
   A learner three weeks in, simulated day by day through step from a fixed seed, so every record follows the
   interval table and exam cap, badge dates are the days they were earned, and every visitor sees the same
   history dated from the day of the visit. The plan, lapses and seeds come from exam.js. A sample seeded before the
   day log existed is cleared and seeded again, so it has one. */
function seedDemo(){
  if(!DEMO||(get("seeded",false)&&get("days",null)!=null))return;
  clearDemo();for(const k in SRS)delete SRS[k];DAYS={};
  const rng=x=>()=>{x=x+0x6D2B79F5|0;let z=Math.imul(x^x>>>15,1|x);z=z+Math.imul(z^z>>>7,61|z)^z;return((z^z>>>14)>>>0)/4294967296};
  const T=dayNum(),exam=T+16,tz=new Date().getTimezoneOffset()*60000,badges={};
  const cards=Object.entries(DEMO_PLAN).flatMap(([id,[from,to,acc,part=1]])=>{const ids=itemIds(DECK[id]),n=Math.round(ids.length*part),rnd=rng(DEMO_SEED[id]);
    return ids.slice(0,n).map((k,j)=>({id,k,rnd,intro:T-from+Math.floor(j*(from-to+1)/n),...(rnd()<.07?{acc:.3,learn:.75}:{acc,learn:.35})}))});
  /* Recall improves with each right answer, slowly on the few hard cards; a miss is retried later that session, as the drill does. */
  const answer=(c,t,force)=>{const s=srsOf(c.id);let tries=0,ok;
    do{const r=s[c.k],right=r?(r.n||0)-(r.w||0):0;ok=force?false:c.rnd()<1-(1-c.acc)*Math.pow(c.learn,right);
      s[c.k]=step(r,ok,t,exam);s[c.k].ts=t*864e5+tz+(18+tries)*36e5+Math.floor(c.rnd()*36e5)}while(!ok&&!force&&++tries<3)};
  for(let t=T-21;t<T;t++){
    /* Two days were skipped; yesterday ended with the plan's lapses, which drop a silver section back to bronze. */
    const due=cards.filter(c=>{const r=srsOf(c.id)[c.k];return r&&r.due<=t}).length;
    if(t!==T-9&&t!==T-16)for(const c of cards){const r=srsOf(c.id)[c.k];if(t>=c.intro&&(!r||r.due<=t))answer(c,t)}
    if(t===T-1)cards.filter(c=>DEMO_LAPSE.includes(c.k)).forEach(c=>answer(c,t,true));
    for(const id in DEMO_PLAN){const b=badges[id]||(badges[id]={});for(let g=1;g<=tierNow(DECK[id]);g++)if(!b[g])b[g]=t}
    /* The day log, as the app would have written it: the seen cards due at the day's start, the cards answered. */
    DAYS[t]={d:due,n:cards.filter(c=>{const r=srsOf(c.id)[c.k];return r&&r.last===t}).length};
  }
  for(const id in DEMO_PLAN)saveSrs(id);
  saveDays();put("badges",badges);put("examDay",exam);put("prefs",{showDate:true});put("seeded",true);
}
const clearDemo=()=>{try{Object.keys(localStorage).filter(k=>k.startsWith(C.demoNs)).forEach(k=>localStorage.removeItem(k))}catch(e){}};
seedDemo();
/* The banner: full above the home hero, one line on every other screen. */
function demoBar(full){
  const b=$("demobar");if(!DEMO)return;b.hidden=false;b.className="demobar"+(full?"":" small");
  b.innerHTML=`<p>${full?"Sample progress, so you can look around. Your own progress is untouched.":"Sample progress."}<button class="linkbtn" id="demoExit">Exit demo</button>${full?`<button class="linkbtn" id="demoReset">Reset sample</button>`:""}</p>`;
  $("demoExit").onclick=()=>{clearDemo();location.replace(location.pathname)};
  if(full)$("demoReset").onclick=()=>{clearDemo();location.replace(location.pathname+location.search)};
}

/* ---------- exam date (optional) ----------
   With a date set, intervals are capped so nothing is scheduled past the exam, and inside the last week
   a card comes back at least once more. Without a date, intervals are the plain IV table. */
const EXAM={day:get("examDay",null)};
let editingDate=false;
const daysToExam=(t=dayNum())=>EXAM.day==null?null:EXAM.day-t;
function capInterval(iv,t,exam=EXAM.day){const D=exam==null?null:exam-t;if(D==null||D<=0)return iv;let cap=Math.max(1,D-1);if(D<=7)cap=Math.min(cap,Math.max(1,Math.floor(D/2)));return Math.min(iv,cap)}
function setExamDay(day){EXAM.day=day;if(day==null)drop("examDay");else put("examDay",day)}
const isoToDay=iso=>{const [y,m,d]=iso.split("-").map(Number);return Math.floor(Date.UTC(y,m-1,d)/86400000)};
const dayToIso=day=>new Date(day*86400000).toISOString().slice(0,10);
const dayLabel=day=>new Date(day*86400000).toLocaleDateString(undefined,{timeZone:"UTC",weekday:"short",month:"short",day:"numeric"});
/* Once the exam date is behind, home asks whether the exam was passed. Yes saves the exam's day as {day} and opens
   the celebration; the exam date is cleared either way, so the question is asked once. */
const validPassed=p=>!!p&&typeof p==="object"&&Number.isInteger(p.day)&&p.day>0;
let PASSED=(p=>validPassed(p)?{day:p.day}:null)(get("passed",null));
function setPassed(day){PASSED=day==null?null:{day};if(PASSED)put("passed",PASSED);else drop("passed")}
/* Passed: the day is kept, the exam date and its reminders go. */
/* Exam day: the date is today, or the pass was recorded today. Nothing then speaks of tomorrow: no count of what
   comes back, no icon badge, no week line, no due headline; the quick set is a warm-up (warmUp) and a miss in it
   comes back within the set. On the eve, tomorrow is the exam, so tomorrow's count is left out there too. */
const examToday=(t=dayNum())=>EXAM.day===t||(!!PASSED&&PASSED.day===t);
const examEve=(t=dayNum())=>EXAM.day===t+1;
const noTom=()=>examToday()||examEve();
const tomTail=n=>n&&!noTom()?`, ${n} coming up tomorrow`:"";
const backLine=n=>noTom()?"":` ${n} will be back tomorrow.`;
/* An empty drill's advice: rest and come back, or the other thing to do; on exam day and its eve, only the other thing. */
const restTip=(alt,spacing)=>noTom()?alt[0].toUpperCase()+alt.slice(1):`${spacing?"Spacing works best when cards rest. ":""}Come back tomorrow, or ${alt}`;
/* Set by "Say how it went" on exam day: home shows the question the day after would ask. */
let askNow=false;
/* Set by Not this time: home shows a kind word until a date is set, the note is closed or the page reloads. */
let missedNote=false;
const buzz=()=>{try{if(navigator.vibrate)navigator.vibrate([60,50,60,50,200])}catch(e){}};
/* What the learner put in, for the celebration: answers given, days studied, pool questions mastered. Zeroes are left out. */
function passTally(){
  let answers=0;for(const d of DECKS){const r=srsOf(d.id);for(const k in r)answers+=r[k].n||0}
  const days=Object.values(DAYS).filter(d=>d&&(d.n>0||d.x)).length;
  const mastered=POOL.reduce((a,d)=>a+stats(d).mastered,0);
  return [[answers,answers===1?"answer given":"answers given"],[days,days===1?"day studied":"days studied"],[mastered,mastered===1?"question mastered":"questions mastered"]].filter(x=>x[0]>0);
}
function markPassed(day=EXAM.day==null?dayNum():Math.min(EXAM.day,dayNum())){if(EXAM.day!=null)satDay(day);setPassed(day);setExamDay(null);editingDate=false;prefs.showDate=false;savePrefs()}

/* ---------- estimated score ----------
   Expected correct per section = its exam count times a weighted share of cards by state. Two weightings
   give a low and a high. Math and symbols are not exam sections; their questions already sit in the pool sections. */
const EST_W={lo:{m:.9,k:.55,s:.35,u:.25},hi:{m:1,k:.85,s:.65,u:.25}};
/* Until a tenth of the pool is seen the estimate is nearly all guesses, a failing score that says nothing, so it waits. */
const EST_MIN=.1;
function sectionShare(d,w){const srs=srsOf(d.id);let acc=0;for(const k of itemIds(d)){const r=srs[k];acc+=!r?w.u:r.lv>=MASTER?w.m:r.lv>=1?w.k:w.s}return acc/itemIds(d).length}
function estimate(){let lo=0,hi=0;const gain=[];for(const d of POOL){const l=d.exam*sectionShare(d,EST_W.lo),h=d.exam*sectionShare(d,EST_W.hi);lo+=l;hi+=h;gain.push([d,d.exam-(l+h)/2])}
  /* The nudge keeps a sum like 31.4999... (0.9 x 35 added up by section) rounding as the 31.5 it is. */
  gain.sort((a,b)=>b[1]-a[1]);return{lo:Math.round(lo+1e-9),hi:Math.round(hi+1e-9),gain:gain.filter(g=>g[1]>=0.75).slice(0,2).map(g=>g[0].code)}}

/* ---------- practice exam ----------
   The real exam draws one question from each group, so a draw is one random question per group in pool order,
   35 in all. Answers are shuffled as in the drills. Scoring never touches the review records. */
const examOrder=q=>q[2].some(o=>/^All these/.test(o))?[0,1,2,3]:shuffle([0,1,2,3]);
function examDraw(){const out=[];
  for(const d of POOL){const by={};for(const q of d.Q){const g=q[0].slice(0,3);(by[g]=by[g]||[]).push(q)}
    for(const g of Object.keys(by).sort()){const q=by[g][Math.floor(Math.random()*by[g].length)];out.push({d:d.id,id:q[0],q,order:examOrder(q)})}}
  return out}
function examScore(draw,picks){let right=0;const missed=[],bySection={};
  for(let i=0;i<draw.length;i++){const x=draw[i],g=picks[i]==null?null:picks[i],ok=g===x.q[3];
    const s=bySection[x.d]||(bySection[x.d]={asked:0,right:0});s.asked++;if(ok){right++;s.right++}else missed.push({d:x.d,id:x.id,given:g})}
  return {right,missed,bySection}}
/* The last ten practice exams: {day, right, missed:[[deck id, question id, answer given or null]...], secs, est}. */
const validExam=e=>!!e&&typeof e==="object"&&Number.isInteger(e.day)&&Number.isInteger(e.right)&&Array.isArray(e.missed)&&e.missed.every(m=>Array.isArray(m)&&typeof m[0]==="string"&&typeof m[1]==="string");
const lastExam=()=>{const x=get("exams",[]);return Array.isArray(x)&&x.length&&validExam(x[x.length-1])?x[x.length-1]:null};
function saveExam(e){const x=get("exams",[]);put("exams",(Array.isArray(x)?x:[]).concat([e]).slice(-10));touchDay(e.day).x=true;saveDays()}
const examMissed=()=>(lastExam()&&Array.isArray(lastExam().missed)?lastExam().missed:[]).map(([d,id])=>({d:DECK[d],q:DECK[d]&&DECK[d].Q.find(q=>q[0]===id)})).filter(x=>x.d&&x.q);
/* Cards missed at least twice and not yet mastered, hardest first; a math card that is also a pool card is listed once. */
function hardCards(){const by={};
  for(const d of DECKS){if(!d.Q)continue;const s=srsOf(d.id);
    for(const q of d.Q){const r=s[q[0]];if(!r||(r.w||0)<2||r.lv>=MASTER)continue;const o=by[q[0]];if(!o||r.w>o.w||(r.w===o.w&&d.exam&&!o.d.exam))by[q[0]]={d,q,w:r.w,lv:r.lv}}}
  return Object.values(by).sort((a,b)=>b.w-a.w||a.lv-b.lv)}

/* ---------- badges ----------
   Three rungs per deck, judged on every card: bronze = all seen, silver = all answered correctly at least
   once (no card sitting at level 0), gold = all mastered. A rung, once earned, is kept with the day it was
   earned; the badge dims while the deck's current standing is below its best rung. */
const TIER=["","Bronze","Silver","Gold"],TIER_WHY=["","every card seen","every card answered correctly","every card mastered"];
const BADGES=get("badges",{});
const saveBadges=()=>put("badges",BADGES);

/* ---------- hooks ----------
   A learner's own memory hook for a question, by question id (the same question in its pool section and in Math
   shares one), shown after the question each time it is answered. Written from the box a stuck card shows; travels
   in the backup. */
const HOOK_MAX=280,QIDS=new Set(DECKS.flatMap(d=>(d.Q||[]).map(q=>q[0])));
function cleanHooks(o){const out={};if(o&&typeof o==="object"&&!Array.isArray(o))for(const k in o){const v=o[k];if(QIDS.has(k)&&typeof v==="string"&&v.trim())out[k]=v.trim().slice(0,HOOK_MAX)}return out}
const HOOKS=cleanHooks(get("hooks",{}));
function saveHook(id,t){t=String(t||"").trim().slice(0,HOOK_MAX);if(t)HOOKS[id]=t;else delete HOOKS[id];put("hooks",HOOKS)}
/* An import adds the backup's hooks for questions that have none here; one written on this device is kept. */
function mergeHooks(src){const h=cleanHooks(src);let n=0;for(const k in h)if(!HOOKS[k]){HOOKS[k]=h[k];n++}if(n)put("hooks",HOOKS)}
function tierNow(d){const s=srsOf(d.id);let t=3;for(const k of itemIds(d)){const r=s[k];if(!r)return 0;if(r.lv<1)t=Math.min(t,1);else if(r.lv<MASTER)t=Math.min(t,2)}return t}
/* A deck rebuilt from different cards carries a generation number; badges earned on the old cards carry the old one
   and are dropped, since every card seen then is not every card now. */
const badgesOf=d=>{const b=BADGES[d.id];if(b&&(b.gen||0)!==(d.gen||0)){delete BADGES[d.id];saveBadges();return null}return b};
const tierEarned=d=>{const b=badgesOf(d)||{};return b[3]?3:b[2]?2:b[1]?1:0};
function awardBadges(d,quiet){
  const now=tierNow(d),b=badgesOf(d)||(BADGES[d.id]=d.gen?{gen:d.gen}:{});let top=0;
  for(let t=1;t<=now;t++)if(!b[t]){b[t]=dayNum();top=t}
  if(top){saveBadges();if(!quiet)toast(`${TIER[top]} badge: ${d.code} ${d.name}. ${TIER_WHY[top][0].toUpperCase()+TIER_WHY[top].slice(1)}.`,BADGE_TOAST_MS)}
  return top;
}
function mergeBadges(src){if(!src||typeof src!=="object")return;for(const id in src){const d=DECK[id];if(!d||!src[id]||typeof src[id]!=="object"||(src[id].gen||0)!==(d.gen||0))continue;const b=badgesOf(d)||(BADGES[id]=d.gen?{gen:d.gen}:{});for(const t of [1,2,3]){const v=src[id][t];if(Number.isInteger(v)&&v>0&&(!b[t]||v<b[t]))b[t]=v}}saveBadges()}
DECKS.forEach(d=>awardBadges(d,true));
function badgeSvg(tier,size,{lapsed=false,full=false}={}){
  const arcs=['','<use href="#arc1"/>','<use href="#arc1"/><use href="#arc2"/>','<use href="#arc1"/><use href="#arc2"/><use href="#arc3"/>'][tier];
  return `<svg class="badge t${tier}${lapsed?" lapsed":""}" width="${size}" height="${size}" viewBox="0 0 64 76" aria-hidden="true"><circle class="ring" cx="32" cy="42" r="30"/><use class="tw" href="#tower"/>${full?'<use class="tw" href="#towerx"/>':""}${arcs}</svg>`;
}
const deckBadge=(d,size,full)=>{const e=tierEarned(d);return badgeSvg(e,size,{lapsed:e>0&&tierNow(d)<e,full})};

/* Due today resets to on each time a deck opens, so one practice run never leaks into the next review. */
const prefs=Object.assign({showEst:true,showDate:false,haveFRN:false},get("prefs",{}));prefs.dueOnly=true;
["shuffleQ","shuffleA","basics"].forEach(k=>delete prefs[k]);
const keptPrefs=()=>{const {dueOnly,...keep}=prefs;return keep};
const savePrefs=()=>put("prefs",keptPrefs());
/* A backup's settings are taken only by a device that has stored none of its own: the three switches, the set size
   home is built around, and the Ohm's law page's own record (General's), which that page checks when it reads it. */
function mergeSettings(d){
  if(d.prefs&&typeof d.prefs==="object"&&get("prefs",null)==null){for(const k of ["showEst","showDate","haveFRN"])if(typeof d.prefs[k]==="boolean")prefs[k]=d.prefs[k];savePrefs()}
  if((d.set===QUICK||d.set===SHORT)&&get("set",null)==null){MYSET=d.set;put("set",MYSET)}
  if(d.ohms&&typeof d.ohms==="object"&&!Array.isArray(d.ohms)&&d.ohms.stats&&typeof d.ohms.stats==="object"&&get("ohms",null)==null&&JSON.stringify(d.ohms).length<20000)put("ohms",{stats:d.ohms.stats,slips:+d.ohms.slips||0});
}

/* In-app moves push a history entry carrying its depth from home, so the phone's Back button retraces them and
   "All sections" returns by going back, not by stacking a new home entry on top. */
const depth=()=>(history.state&&history.state.d)||0;
const go=h=>{history.pushState({d:depth()+1},"","#"+h);route()};
const goHome=()=>{const d=depth();if(d>0){history.go(-d);if(updateReady)return}else if(location.hash)history.replaceState(null,"",location.pathname+location.search);home();window.scrollTo(0,0)};
document.addEventListener("click",e=>{const a=e.target.closest&&e.target.closest('a[href^="#"]');if(!a||e.ctrlKey||e.metaKey||e.shiftKey)return;e.preventDefault();go(a.getAttribute("href").slice(1))});
function wink(top,msg){const w=document.createElement("div");w.className="wink";w.setAttribute("role","status");const t=document.createElement("b"),m=document.createElement("span");t.textContent=top;m.textContent=msg;w.append(t,m);document.body.appendChild(w);setTimeout(()=>w.remove(),4800)}
/* A toast stays long enough to be read, longer for a long message, and a tap ends it early. A badge award stays eight
   seconds, long enough to read twice or take a screenshot. */
const BADGE_TOAST_MS=8000;
function toast(msg,ms){const t=document.createElement("div");t.className="toast";t.setAttribute("role","status");t.textContent=msg;document.body.appendChild(t);const h=setTimeout(()=>t.remove(),Math.max(ms||2600,msg.length*60));t.onclick=()=>{clearTimeout(h);t.remove()}}
/* A reset takes two taps; unless the second comes within five seconds, the button goes back to how it was. */
function armReset(b,what,erase){const label=b.textContent;
  b.onclick=()=>{if(b.dataset.armed){delete b.dataset.armed;erase();b.textContent="Progress reset";return}
    b.dataset.armed="1";b.textContent=`Tap again to erase all ${what} progress`;
    setTimeout(()=>{if(b.dataset.armed){delete b.dataset.armed;b.textContent=label}},5000)}}
/* In a drill, 1 to 4 or A to D picks an answer; Enter already presses the focused Next button. */
document.addEventListener("keydown",e=>{
  if(e.ctrlKey||e.metaKey||e.altKey||e.repeat||e.key.length!==1||(e.target.closest&&e.target.closest("input,textarea,select")))return;
  const n=Math.max("1234".indexOf(e.key),"abcd".indexOf(e.key.toLowerCase())),b=n>=0&&$("ans")&&$("ans").children[n];
  if(b&&!b.disabled){e.preventDefault();b.click()}});
/* What a screen reader hears after an answer and at the end of a drill; the question itself labels the answer group. */
const say=t=>{const s=$("said");if(s)s.textContent=t};
/* After a long explanation the page can sit scrolled below the card's top; bring the next question's start into view. */
const keepInView=el=>{if(el.getBoundingClientRect().top<0)el.scrollIntoView({block:"start"})};
/* Set when a new version has taken over; the page reloads at the next safe moment (home, or the app going to the background). */
let updateReady=false;

/* ---------- router ---------- */
function route(){
  const h=location.hash.slice(1);demoBar(false);afterQ=null;
  const m=h.match(/^([a-z0-9]+)\/(study|p)(?:\/([a-z0-9_-]+))?$/);
  if(h==="due")drill({mixed:true});
  else if(h==="quick")drill({quick:QUICK});
  else if(h==="quick"+SHORT)drill({quick:SHORT});
  else if(h==="hard")drill({cards:hardCards(),title:"Hardest for you",sub:"Questions you've missed more than once and haven't mastered, hardest first, due or not. Each shows how often it's been missed."});
  else if(h==="exam"&&COMPLETE)examScreen();
  else if(h==="exam/result"&&lastExam())examResult();
  else if(h==="exam/missed"&&examMissed().length)drill({cards:examMissed(),title:"Missed on the practice exam",sub:"The questions the last practice exam caught, due or not. Answers here count as reviews."});
  else if(h==="study")study(null);
  else if(h==="about")about();
  else if(h==="passed"&&PASSED)celebrate();
  else if(m&&DECK[m[1]]&&m[2]==="study")study(DECK[m[1]]);
  else if(m&&DECK[m[1]]&&m[2]==="p"&&DECK[m[1]].P&&DECK[m[1]].P[m[3]])drill({deck:DECK[m[1]],primer:m[3]});
  else if(h==="symbols"&&DECK.symbols)symbols();
  else if(DECK[h]&&DECK[h].flash)flash(DECK[h]);
  else if(DECK[h])drill({deck:DECK[h]});
  else home();
  window.scrollTo(0,0);
}
window.addEventListener("hashchange",route);
/* ---------- moving to the new address ---------- */
/* The drills are moving from daseme.github.io/ham-drills/ to hamlearn.org. Both addresses serve the same files, but
   a browser keeps each address's progress apart, so the old one offers to carry it across: the backup rides in the
   link after the #, which is never sent to a server, and the new address asks before merging it in, as an import
   would. Merging keeps the more recent answer card by card, so a second move, or a move onto progress already made
   at the new address, loses nothing. The offer shows at the old address while `open` is true; with it false, adding
   ?move to the old address still shows it, as it did for the trial before learners saw it. */
const MOVE={from:"daseme.github.io",to:"https://hamlearn.org/",open:true};
const moveOffered=()=>!DEMO&&location.hostname===MOVE.from&&(MOVE.open||new URLSearchParams(location.search).has("move"));
const pack=s=>{const b=new TextEncoder().encode(s);let o="";for(let i=0;i<b.length;i+=8192)o+=String.fromCharCode.apply(null,b.subarray(i,i+8192));return btoa(o).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"")};
const unpack=t=>new TextDecoder().decode(Uint8Array.from(atob(t.replace(/-/g,"+").replace(/_/g,"/")),c=>c.charCodeAt(0)));
const movedCards=d=>Object.values(d.decks).reduce((n,x)=>n+(x&&typeof x==="object"?Object.keys(x).length:0),0);
/* One move carries both exams. This exam's app does not have the other's decks, so it packs the other's stored
   values as they are, under `also`, in the shape of a backup; EXAMS, from this exam's `others`, gives each other exam's
   namespace, backup name and short name. On arrival, saying yes leaves the other exam's backup waiting at the new address (WAITING + its
   id), and that exam's own app imports it, checking every record, the next time it opens. */
const EXAMS=Object.fromEntries((C.others||[]).map(o=>[o.id,o]));
const WAITING="hammove:",CARRIED=["badges","examDay","passed","exams","days","hooks","prefs","set","ohms"];
function rawExport(e){const o={app:e.app,version:2,exported:Date.now(),decks:{}};
  try{for(const k of Object.keys(localStorage)){if(!k.startsWith(e.ns))continue;
    const name=k.slice(e.ns.length);let v;try{v=JSON.parse(localStorage.getItem(k))}catch(x){continue}
    if(v==null)continue;if(name.startsWith("srs:"))o.decks[name.slice(4)]=v;else if(CARRIED.includes(name))o[name]=v}}catch(x){}
  return o}
const otherExams=()=>Object.keys(EXAMS);
function alsoMoving(){const also={};for(const id of otherExams()){const r=rawExport(EXAMS[id]);if(movedCards(r))also[id]=r}return also}
/* The other exams' backups in an arriving move, only those well enough formed to hand on. */
const alsoArriving=d=>otherExams().filter(id=>{const x=d.also&&typeof d.also==="object"&&d.also[id];return x&&typeof x==="object"&&x.app===EXAMS[id].app&&x.decks&&typeof x.decks==="object"&&!x.sample&&movedCards(x)>0});
const examNames=ids=>ids.map(id=>EXAMS[id].name).join(" and ");
function moveUrl(){const d=exportData(),also=alsoMoving();if(Object.keys(also).length)d.also=also;return `${MOVE.to}${C.id}/#move=${pack(JSON.stringify(d))}`}
function takeWaiting(){if(DEMO)return;let raw;
  try{raw=localStorage.getItem(WAITING+C.id);if(raw==null)return;localStorage.removeItem(WAITING+C.id)}catch(e){return}
  try{if(!importData(JSON.parse(raw)).startsWith("That"))toast("Your progress from the old address was brought over.")}catch(e){}}
function moveBlock(){
  if(ARRIVING){const n=movedCards(ARRIVING),more=alsoArriving(ARRIVING);
    return `<div class="ask" role="group" aria-labelledby="moveQ"><p id="moveQ"><b>Bring your progress here?</b></p>
  <p>You came from the drills' old address with progress on ${n} ${n===1?"card":"cards"}. ${DECKS.some(d=>stats(d).seen)?"It will be merged with what is already here, keeping the more recent answer for each card.":"Everything will be as you left it."}${more.length?` Your ${examNames(more)} progress comes too, and will be in the ${examNames(more)} drills here.`:""}</p>
  <div class="actions"><button class="btn" id="moveYes">Bring it over</button><button class="btn ghost" id="moveNo">Not now</button></div></div>`}
  if(!moveOffered())return "";
  const host=esc(new URL(MOVE.to).host),there=`${MOVE.to}${C.id}/`,sent=get("moved",null),more=Object.keys(alsoMoving());
  if(!DECKS.some(d=>stats(d).seen))return `<p class="reach">These drills have a new address: <a href="${there}">${host}</a>.</p>`;
  return sent!=null?`<p class="reach">Your progress went to <a href="${there}">${host}</a>${Number.isInteger(sent)?` on ${dayLabel(sent)}`:""}. Study there from now on. If you have answered more here since, <button class="linkbtn" id="moveGo">move those too</button>.</p>`
    :`<div class="ask kind"><p><b>These drills have a new address: ${host}.</b></p>
  <p>Your progress is kept on this device for this address only, so it has to be carried over. ${more.length?`Your ${examNames(more)} progress goes with it. `:""}Nothing is removed from here.</p>
  <div class="actions"><button class="btn" id="moveGo">Move my progress to ${host}</button></div></div>`;
}
function moveWire(){
  if($("moveGo"))$("moveGo").onclick=()=>{const u=moveUrl(),t=dayNum();put("moved",t);
    for(const id in alsoMoving())try{localStorage.setItem(EXAMS[id].ns+"moved",JSON.stringify(t))}catch(e){}
    location.href=u};
  if($("moveYes"))$("moveYes").onclick=()=>{const d=ARRIVING,more=alsoArriving(d);ARRIVING=null;let msg;try{msg=importData(d)}catch(e){msg="That link didn't carry a drill progress export."}
    if(!msg.startsWith("That"))for(const id of more)try{localStorage.setItem(WAITING+id,JSON.stringify(d.also[id]))}catch(e){}
    toast(msg.replace(/^Imported progress/,"Brought over progress"));home()};
  if($("moveNo"))$("moveNo").onclick=()=>{ARRIVING=null;toast("Nothing was brought over. The old address still has it.");home()};
}
/* Arriving by a move link: take the backup out of the address at once, so it is not kept in history or a bookmark,
   and hold it until the learner says yes on home. */
let ARRIVING=null;
{const m=location.hash.match(/^#move=([\w-]+)$/);
  if(m){history.replaceState(null,"",location.pathname+location.search);
    if(!DEMO)try{const d=JSON.parse(unpack(m[1]));if(d&&d.app===C.exportApp&&d.decks&&typeof d.decks==="object"&&!d.sample)ARRIVING=d}catch(e){}
    if(!ARRIVING&&!DEMO)toast("That move link was incomplete, so nothing was brought over. Try again from the old address, or use Export progress there and Import progress here.")}}
/* Opened straight at a screen (a bookmark, say): put home beneath it, so Back lands on home rather than closing the app. */
if(location.hash&&history.state==null){const h=location.hash;history.replaceState(null,"",location.pathname+location.search);history.pushState({d:1},"",h)}
let lastDay=dayNum();
document.addEventListener("visibilitychange",()=>{
  if(document.hidden){updateBadge();if(updateReady)location.reload();return}
  if(dayNum()!==lastDay){lastDay=dayNum();if(!location.hash)home()}});

/* ---------- home ---------- */
function home(){
  if(updateReady){location.reload();return}
  afterQ=null;
  const app=$("app");demoBar(true);
  /* The day's first visit records what was due, once there is anything to count. */
  if(POOL.some(d=>stats(d).seen))touchDay();
  const reviews=DECKS.map(d=>[d,reviewsDue(d),stats(d)]);
  const poolDue=POOL.reduce((a,d)=>a+reviewsDue(d),0);
  /* Once today's reviews are done home gives tomorrow's count, the number the icon badge shows then. */
  const poolTom=POOL.reduce((a,d)=>a+dueTomorrow(d),0);
  const poolSeen=POOL.reduce((a,d)=>a+stats(d).seen,0),poolTotal=POOL.reduce((a,d)=>a+stats(d).total,0);
  const untouched=POOL.filter(d=>stats(d).seen===0);
  const untouchedQs=untouched.reduce((a,d)=>a+d.exam,0);
  const hard=hardCards().length;
  /* Home's one button is always the quick set. With more due than one sitting holds, the headline is the set, not the pile. */
  /* With nothing due, tomorrow's count is a small line under the buttons, not a headline: it is a fact for whoever
     wants it, and no one's task for today. */
  /* The eve brings the biggest pile of the run-up (the date cap lands everything on it), so it leads with the exam, not the count. */
  const xd=examToday(),sitting=xd&&EXAM.day!=null,eve=examEve();
  const L=lead(),qs=quickSet(),big=poolDue>L,met=todayMet(),rested=!xd&&!poolDue&&poolTom;
  /* Both sets when there is more than a short one, the learner's own first. */
  const sets=qs.size>SHORT?(L===SHORT?[SHORT,qs.size]:[qs.size,SHORT]):[qs.size];
  const setBtn=(n,i)=>`<button class="btn${i?" ghost":""}" data-go="quick${n===SHORT&&qs.size>SHORT?SHORT:""}">${qs.warm?"Warm-up":"Quick"} ${n}</button>`;
  updateBadge();
  let hinted=false;
  const row=([d,due,s])=>{
    const m=s.mastered/s.total*100,sn=(s.seen-s.mastered)/s.total*100;
    const how=s.mastered===s.total?`All ${s.total} mastered.`:`${s.seen} of ${s.total} seen, ${s.mastered} mastered.`;
    const meta=d.exam?`${s.seen?`${d.exam} on the exam. ${how}`:`${d.exam} on the exam, ${s.total} questions. Not started.`}`
      :`${s.seen?how:`${s.total} ${d.S?"symbols":d.flash?"cards":"questions"}. Not started.`}`;
    const earned=tierEarned(d);
    return `<li><button class="row${s.seen?"":" untouched"}${earned?" badged":""}" data-go="${d.id}">
      <span class="code${d.code.length>2?" long":""}">${deckBadge(d,32)}${d.code}${earned?`<span class="sr">, ${TIER[earned]} badge</span>`:""}</span><span class="nm">${esc(d.name)}</span>
      <span class="due${due?big||xd||eve?" quiet":"":" zero"}">${due||""}<small>${due?"due":""}</small></span>
      <span class="meta">${meta}</span>
      <span class="meter" aria-hidden="true"><i class="m" style="width:${m}%"></i><i class="s" style="width:${sn}%"></i></span></button>${!s.seen&&!hinted&&(d.P||d.S||d.flash)&&(hinted=true)?`<span class="study-link">New to ${d.code}? <a href="#${d.id}/study">Read its basics first</a>.</span>`:""}</li>`};
  app.innerHTML=`
  <p class="over">${C.over}</p>
  <h1>${C.title}</h1>
  ${moveBlock()}
  ${askBlock()}
  ${sitting?`<div class="today word"><b>Exam day</b><span>Good luck.</span></div>`:eve?`<div class="today word"><b>Exam tomorrow</b></div>`:""}
  ${poolSeen?`${xd||eve||rested?"":`<div class="today">${big?`<b>${L}</b><span>${met?"more, if you want them":"questions for today"}</span>`:`<b>${poolDue}</b><span>${poolDue===1?"question":"questions"} due today</span>`}</div>`}
  <p class="reach">${xd?"":rested?"That's all for today. ":met?"Today's in. ":""}${poolSeen} of ${poolTotal} seen.${xd?qs.warm?" If you want a warm-up: the questions you've found hardest.":"":untouched.length?` Untouched sections hold ${untouchedQs} exam questions.`:""}</p>`
  :`<p class="reach">${poolTotal} questions in ${NUMBER[POOL.length]||POOL.length} ${POOL.length===1?"section":"sections"}. Each answer shows why.</p>`}
  ${qs.size?`<div class="actions">${sets.map(setBtn).join("")}</div>${big&&!xd?`<p class="reach all">Or <a href="#due">review ${eve?"everything due":`all ${poolDue}`}</a>.</p>`:""}`:""}
  ${rested&&!eve?`<p class="reach tom">${poolTom} will be back tomorrow.</p>`:""}
  ${weekBlock()}
  ${planBlock()}
  ${hard?`<p class="reach hard">${hard} ${hard===1?"question":"questions"} you've missed more than once. <a href="#hard">Drill the hardest</a>.</p>`:""}
  <ul class="decks">${reviews.filter(([d])=>d.exam).map(row).join("")}</ul>
  <ul class="decks section-gap">${reviews.filter(([d])=>!d.exam).map(row).join("")}</ul>
  <div class="sashbox"><ul class="sash${DECKS.length>12?" seven":""}" aria-label="Section badges">${DECKS.map(d=>{const e=tierEarned(d);return `<li aria-label="${d.code}: ${e?TIER[e]+" badge":"no badge yet"}">${deckBadge(d,44,true)}<b aria-hidden="true">${d.code}</b></li>`}).join("")}</ul>
  <p class="sash-cap">${sashCaption()}</p></div>
  <div class="foot">
    <p class="links"><button class="linkbtn" id="exp">${DEMO?"Export sample":"Export progress"}</button>${DEMO?"":`<button class="linkbtn" id="imp">Import progress</button>`}<a href="../">Ham drills</a><a href="#study">Study guide</a><a href="#about">How it works</a>${C.demo&&!DEMO&&DECKS.every(d=>!stats(d).seen)?`<a href="?demo">See it with sample progress</a>`:""}<span>Version ${APP_VERSION}${DEMO?", demo":""}</span></p>
  </div>`;
  app.querySelectorAll("[data-go]").forEach(b=>b.onclick=()=>go(b.dataset.go));
  moveWire();$("exp").onclick=exportProgress;if($("imp"))$("imp").onclick=()=>$("importFile").click();
  if($("setDate"))$("setDate").onclick=()=>{prefs.showDate=true;savePrefs();home()};
  if($("changeDate"))$("changeDate").onclick=()=>{editingDate=true;home()};
  if($("cancelDate"))$("cancelDate").onclick=()=>{if(editingDate)editingDate=false;else{prefs.showDate=false;savePrefs()}home()};
  /* A typed date fires change at every keystroke that forms a valid date (year 0002, 0020...), so only a date
     from today to two years out is taken; anything else waits for more typing. */
  if($("examDate"))$("examDate").onchange=e=>{
    const v=e.target.value;if(!/^\d{4}-\d{2}-\d{2}$/.test(v))return;
    const day=isoToDay(v),t=dayNum();
    if(day<t){if(+v.slice(0,4)>=new Date().getFullYear())toast("Pick today or a later date.");return}
    if(day>t+730)return;
    setExamDay(day);editingDate=false;missedNote=false;prefs.showDate=true;savePrefs();home()};
  if($("howWent"))$("howWent").onclick=()=>{askNow=true;home()};
  if($("askClose"))$("askClose").onclick=()=>{askNow=false;home()};
  if($("passYes"))$("passYes").onclick=()=>{missedNote=false;askNow=false;markPassed();buzz();go("passed")};
  if($("passNo"))$("passNo").onclick=()=>{missedNote=true;askNow=false;satDay(EXAM.day);setExamDay(null);editingDate=false;prefs.showDate=true;savePrefs();home()};
  if($("passLater"))$("passLater").onclick=()=>{setExamDay(null);editingDate=false;prefs.showDate=true;savePrefs();toast("Your progress is all still here. Set a new date when you have one.");home()};
  if($("missedOk"))$("missedOk").onclick=()=>{missedNote=false;home()};
  if($("unpass"))$("unpass").onclick=()=>{setPassed(null);home()};
  if($("clearDate"))$("clearDate").onclick=()=>{askNow=false;setExamDay(null);editingDate=false;prefs.showDate=false;savePrefs();home()};
  if($("haveFRN"))$("haveFRN").onclick=()=>{prefs.haveFRN=true;savePrefs();home()};
  if($("hideEst"))$("hideEst").onclick=()=>{prefs.showEst=!prefs.showEst;savePrefs();home()};
  if($("askBadge"))$("askBadge").onclick=()=>Notification.requestPermission().then(()=>{updateBadge();home()},()=>home());
}
/* The day after the exam date and from then on, until it is answered. */
const askPassed=()=>!PASSED&&EXAM.day!=null&&daysToExam()<0;
function askBlock(){
  /* On exam day the same card comes only when asked for, and its third answer just closes it: the date stands. */
  const now=askNow&&!PASSED&&EXAM.day===dayNum();
  if(askPassed()||now)return `<div class="ask" role="group" aria-labelledby="askQ"><p id="askQ">${now?"Your exam is today.":`Your exam was ${dayLabel(EXAM.day)}.`} <b>Did you pass?</b></p>
  <div class="actions"><button class="btn" id="passYes">Yes, I passed</button><button class="btn ghost" id="passNo">Not this time</button></div>
  <p class="later">${now?`<button class="linkbtn" id="askClose">I haven't taken it yet</button>`:`<button class="linkbtn" id="passLater">I haven't taken it yet</button>`}</p></div>`;
  if(missedNote&&!PASSED){const hard=hardCards().length;
    return `<div class="ask kind"><p><b>That's a hard day after the work you put in.</b></p>
  <p>It happens to plenty of good operators. Everything you've learned is still here, and you can sit the exam again at the next session.</p>
  <div class="actions">${hard?`<button class="btn" data-go="hard">Drill your ${hard===1?"hardest question":`${hard} hardest questions`}</button>`:""}${COMPLETE?`<button class="btn${hard?" ghost":""}" data-go="exam">Take a practice exam</button>`:""}</div>
  <p class="later"><button class="linkbtn" id="missedOk">Close this</button></p></div>`}
  return "";
}
const estReady=()=>COMPLETE&&POOL.reduce((a,d)=>a+stats(d).seen,0)>=Math.ceil(POOL.reduce((a,d)=>a+d.Q.length,0)*EST_MIN);
function planBlock(){
  const e=estimate(),D=daysToExam(),pass=e.lo>=C.pass;
  const seen=POOL.reduce((a,d)=>a+stats(d).seen,0),need=Math.ceil(POOL.reduce((a,d)=>a+d.Q.length,0)*EST_MIN);
  const est=!COMPLETE?`<p class="muted">The estimate appears once all ${C.sections} sections are in.</p>`
    :seen<need?`<p class="muted">Your estimated score appears once you've seen ${need} questions${seen?`; ${seen} so far`:""}.</p>`
    :prefs.showEst?`<p class="${pass?"pass":e.hi<C.pass?"short":""}">Likely <b>${e.lo===e.hi?e.lo:`${e.lo} to ${e.hi}`} of ${C.examQ}</b>; ${C.pass} passes.${e.gain.length&&!examToday()?` Most to gain: ${e.gain.join(", ")}.`:""} <button class="linkbtn" id="hideEst">Hide</button></p>`
    :`<p class="muted">Estimated score hidden. <button class="linkbtn" id="hideEst">Show</button></p>`;
  let date;
  if(PASSED&&EXAM.day==null&&!editingDate){
    date=`<p class="pass"><b>You passed</b> the ${C.shortName} exam, ${dayLabel(PASSED.day)}. <a href="#passed">Celebrate again</a><button class="linkbtn" id="unpass">Undo</button></p>`;
  }else if(editingDate||(EXAM.day==null&&prefs.showDate)){
    date=`<div class="set"><label for="examDate">Exam date</label><input type="date" id="examDate" min="${dayToIso(dayNum())}"${EXAM.day!=null?` value="${dayToIso(EXAM.day)}"`:""}><button class="linkbtn" id="cancelDate">Never mind</button>${EXAM.day!=null?`<button class="linkbtn" id="clearDate">Remove the date</button>`:""}</div>
    <p class="links"><a href="https://hamstudy.org/sessions" target="_blank" rel="noopener">HamStudy session finder</a><a href="https://www.arrl.org/find-an-amateur-radio-license-exam-session" target="_blank" rel="noopener">ARRL session finder</a></p>`;
  }else if(EXAM.day!=null){
    date=D>0?`<p>Exam in <b>${D} ${D===1?"day":"days"}</b>, ${dayLabel(EXAM.day)}.${D<=7?` Reviews are tightened so every card comes back before then.`:""} <button class="linkbtn" id="changeDate">Change</button>${prefs.showDate!==false?`<a href="https://hamstudy.org/sessions" target="_blank" rel="noopener">Find a session</a>`:""}</p>`
      :D===0?`<p>${C.bring||"Bring your FRN, a photo ID and anything else your session asked for."}</p><p>Taken it already? <button class="linkbtn" id="howWent">Say how it went</button><button class="linkbtn" id="changeDate">Change the date</button></p>`
      :"";
    /* Twenty a day is the default pace; say so, once, when it cannot reach every question before the date. Not on the eve: nothing can be done about it by then. */
    const unmet=POOL.reduce((a,d)=>a+d.Q.length,0)-seen;
    if(D>1&&unmet>lead()*D)date+=`<p class="muted">${unmet} questions are still new, and ${lead()} a day won't reach them all in time. Take a second set on some days.</p>`;
    /* The FRN reminder stays until the person says they have one. */
    if(D!=null&&D>0&&prefs.showDate!==false&&!prefs.haveFRN)
      date+=`<p>Have your FRN? You'll need it at the exam. <a href="https://www.fcc.gov/wireless/support/universal-licensing-system-uls-resources/getting-fcc-registration-number-frn/" target="_blank" rel="noopener">Get one from the FCC</a><button class="linkbtn" id="haveFRN">I have one</button></p>`;
  }else{
    date=`<p class="muted"><button class="linkbtn" id="setDate">Set your exam date</button> to time reviews to it.</p>`;
    /* No date ever set is no reason to miss the celebration; the line waits until there is progress to celebrate. */
    if(seen>=need)date+=`<p class="muted">Taken the exam already? <button class="linkbtn" id="passYes">I passed</button></p>`;
  }
  const last=lastExam();
  const exam=!COMPLETE?"":last?`<p class="muted">Last practice exam: <b>${last.right} of ${C.examQ}</b>, ${dayLabel(last.day)}. <a href="#exam">Take another</a></p>`
    :`<p class="muted"><a href="#exam">Take a practice exam</a>: ${C.examQ} questions drawn as the real one draws them.</p>`;
  const badge=badgeAsk()?`<p class="muted"><button class="linkbtn" id="askBadge">Show the due count on the app icon</button></p>`:"";
  return `<div class="plan">${est}${exam}${date}${badge}</div>`;
}
function sashCaption(){
  const c=[0,0,0,0];DECKS.forEach(d=>c[tierEarned(d)]++);
  const parts=[3,2,1].filter(t=>c[t]).map(t=>`${c[t]} ${TIER[t].toLowerCase()}`);
  return parts.length?`${parts.join(", ")} of ${DECKS.length} sections.`:"No badges yet. Bronze comes when every card in a section has been seen once.";
}
const exportData=()=>({app:C.exportApp,version:2,...(DEMO?{sample:true}:{}),exported:Date.now(),decks:Object.fromEntries(DECKS.map(d=>[d.id,srsOf(d.id)])),badges:BADGES,examDay:EXAM.day,...(PASSED?{passed:PASSED}:{}),exams:get("exams",[]),days:DAYS,hooks:HOOKS,prefs:keptPrefs(),set:MYSET,...(get("ohms",null)?{ohms:get("ohms",null)}:{})});
function exportProgress(){
  const data=exportData();
  const blob=new Blob([JSON.stringify(data)],{type:"application/json"});
  const d=new Date(),name=`${C.exportName}-${DEMO?"sample":"progress"}-${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}.json`;
  const file=new File([blob],name,{type:"application/json"});
  const download=()=>{const a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),5000);
    toast(`Backup saved as ${name}, usually in your Downloads folder.`)};
  /* Phones offer the share sheet (Drive, email, Files). If sharing fails for any reason but the person backing out, download instead. */
  if(navigator.canShare&&navigator.canShare({files:[file]})){
    navigator.share({files:[file],title:"Ham drill progress"})
      .then(()=>toast("Backup sent. Keep it somewhere you can find it, like Google Drive or your email."))
      .catch(err=>{if(!err||err.name!=="AbortError")download()});
    return}
  download();
}
/* Merges a backup into this device's progress and returns the line to show. Throws on anything that is not this
   exam's backup; a line starting "That" is a refusal. The file import and the move link both end here. */
function importData(d){
  if(d&&d.decks&&/^hamdrill/.test(d.app)&&d.app!==C.exportApp)return "That backup is from another exam's drills.";
  if(!d||d.app!==C.exportApp||!d.decks)throw 0;
  if(d.sample)return "That's the demo's sample progress, not a backup of yours.";
  const {decks:n,dropped}=importDecks(d.decks);mergeDays(d.days);mergeBadges(d.badges);mergeHooks(d.hooks);if(Number.isInteger(d.examDay)&&EXAM.day==null&&d.examDay>=dayNum())setExamDay(d.examDay);if(validPassed(d.passed)&&!PASSED&&d.passed.day<=dayNum())setPassed(d.passed.day);DECKS.forEach(x=>awardBadges(x,true));
  if(Array.isArray(d.exams)&&!lastExam())put("exams",d.exams.filter(validExam).slice(-10));
  mergeSettings(d);
  return `Imported progress for ${n} ${n===1?"section":"sections"}${dropped?`; ${dropped} damaged ${dropped===1?"record was":"records were"} skipped`:""}.`;
}
$("importFile").onchange=async e=>{
  const f=e.target.files[0];e.target.value="";if(!f)return;
  try{const msg=importData(JSON.parse(await f.text()));toast(msg);if(!msg.startsWith("That"))route()}
  catch(err){toast("That file isn't a drill progress export.")}
};



/* ---------- passed ----------
   The celebration: confetti falling and balloons rising over the page, and the badge tower sending its waves.
   Each piece carries its own place, colour and timing; with reduced motion they sit still in a band at the top. */
const PARTY_HUES=["var(--amber)","var(--ok)","var(--silver)","var(--gold)","var(--bad)","var(--bronze)"];
function partyHtml(){
  const r=(a,b)=>(a+Math.random()*(b-a)).toFixed(2);
  /* The first second: a burst thrown out from the tower's tip, each piece on its own heading, then falling away. */
  const burst=Array.from({length:44},(_,i)=>{const a=Math.random()*Math.PI*2,d=90+Math.random()*230;
    return `<i class="b${i%3?"":" dot"}" style="--dx:${(Math.cos(a)*d).toFixed(0)}px;--dy:${(Math.sin(a)*d-70).toFixed(0)}px;--spin:${r(-720,720)}deg;background:${PARTY_HUES[i%6]};animation-delay:${r(0,.18)}s"></i>`}).join("");
  const bits=Array.from({length:90},(_,i)=>`<i class="${i%3?"":"dot"}" style="left:${r(0,100)}%;--y:${r(0,92)}%;--spin:${r(-900,900)}deg;background:${PARTY_HUES[i%6]};animation-delay:${r(.5,5)}s;animation-duration:${r(3.2,6)}s"></i>`).join("");
  const balloons=Array.from({length:7},(_,i)=>`<svg class="bal" viewBox="0 0 40 112" style="left:${r(i*14,i*14+4)}%;--y:${r(0,38)}%;color:${PARTY_HUES[(i*5+1)%6]};animation-delay:${r(.4,4)}s,${r(-3,0)}s;animation-duration:${r(7,11)}s,${r(2.4,3.6)}s"><path class="str" d="M20 47q7 15 0 31t0 31"/><ellipse cx="20" cy="24" rx="18" ry="22"/><path d="M16.5 49 20 44l3.5 5z"/><ellipse class="shine" cx="13" cy="15" rx="4" ry="7"/></svg>`).join("");
  return `<div class="party" aria-hidden="true">${burst}${bits}${balloons}</div>`;
}
function celebrate(){
  const P=C.passed||{},tally=passTally();
  $("app").innerHTML=`<div class="won">
  <button class="back" id="back">&larr; All sections</button>
  ${partyHtml()}
  <svg class="beacon" viewBox="6 0 52 70" aria-hidden="true"><circle class="ring r1" cx="32" cy="21" r="4"/><circle class="ring r2" cx="32" cy="21" r="4"/><circle class="ring r3" cx="32" cy="21" r="4"/><use href="#tower"/><use href="#towerx"/><circle class="tip" cx="32" cy="21" r="2.6"/><use class="w w1" href="#arc1"/><use class="w w2" href="#arc2"/><use class="w w3" href="#arc3"/></svg>
  <h1>Congratulations!</h1>
  <p class="lead">You passed the ${C.shortName} exam.</p>
  <p class="jly">Wouldn't that be just like you?</p>
  ${tally.length?`<ul class="tally">${tally.map(([n,l])=>`<li><b>${n.toLocaleString()}</b><span>${l}</span></li>`).join("")}</ul>`:""}
  ${P.steps&&P.steps.length?`<div class="nextup"><h2>What happens next</h2><ol>${P.steps.map(x=>`<li>${x}</li>`).join("")}</ol>
  ${P.links&&P.links.length?`<p class="links">${P.links.map(([t,h])=>/^https?:/.test(h)?`<a href="${h}" target="_blank" rel="noopener">${t}</a>`:`<a href="${h}">${t}</a>`).join("")}</p>`:""}</div>`:""}
  <p class="sign">73, and see you on the bands.</p>
  <div class="actions"><button class="btn" id="wonHome">Back to the drills</button><button class="btn ghost" id="again">More confetti</button></div>
  </div>`;
  $("back").onclick=$("wonHome").onclick=goHome;$("again").onclick=()=>{buzz();celebrate()};
}

/* ---------- study pages ----------
   One source, three views: the primers in data.js feed the Basics-first cards, the explanation panel
   and these pages. A page per deck, or every deck at once for printing. */
const SYM_SW='stroke="currentColor" stroke-width="2.5" fill="none" stroke-linecap="round" stroke-linejoin="round"';
const figBox=f=>FIGS[f]?`<figure class="figbox">${FIGS[f]}<figcaption>Figure ${f}</figcaption></figure>`:`<p class="fig">Uses figure ${f} from the pool.</p>`;
function studySection(d,{solo}){
  const h="h1";
  let body="";
  if(d.S){
    body=`<p class="sub">${d.S.length} symbols that appear on the exam. The hook under each is how to spot it.</p>
    <div class="gallery">${d.S.map(s=>`<div><svg viewBox="0 0 120 60" role="img" aria-label="${esc(s.n)}"><g ${SYM_SW}>${s.d}</g></svg><b>${esc(s.n)}</b>${esc(s.def)}<p>${esc(s.t)}</p></div>`).join("")}</div>
    <h2>${C.symbolText.figsHead}</h2><p>${C.symbolText.figsNote} Each figure also appears on the card for any question that uses it.</p>
    <div class="figs">${Object.keys(FIGS).map(f=>`<figure class="figbox">${FIGS[f]}<figcaption>Figure ${f}. The pool asks about ${FIG_KEY[f]}.</figcaption></figure>`).join("")}</div>`;
  }else if(d.flash){
    body=`<p class="sub">${esc(d.intro||`${d.flash.length} cards.`)}</p>
    <div class="gallery cards">${d.flash.map(c=>`<div>${(c.p||d.prompt)?`<p class="prompt">${esc(c.p||d.prompt)}</p>`:""}<b>${esc(c.n)}</b>${artOf(d,c)}${esc(c.a)}<p>${esc(c.t)}</p>${c.q?`<p class="src">${[].concat(c.q).map(esc).join(", ")}</p>`:""}</div>`).join("")}</div>`;
  }else{
    const cov={};for(const q of d.Q){const k=d.CON&&d.CON[q[0]];if(k)(cov[k]=cov[k]||[]).push(q[0])}
    const intro=d.exam?`${d.code} supplies ${d.exam} of the ${C.examQ} exam questions, drawn from ${d.Q.length} in the pool.`:d.intro||`${d.Q.length} questions, with the formulas they rest on.`;
    body=`<p class="sub">${intro}</p>
    ${cheatOf(d)?`<details class="cheat" open><summary>${esc(d.cheatName||"Formulas")}</summary>${cheatOf(d)}</details>`:""}
    ${extraOf(d)?`<p class="tools">${extraOf(d)}</p>`:""}
    ${Object.keys(d.P||{}).map(k=>{const [t,b]=d.P[k],ids=cov[k]||[];
      return `<h2>${t}</h2><div class="primer">${b}</div>
      <p class="cover">Covers <b>${ids.length===1?ids[0]:`${ids.length} questions, ${ids[0]} to ${ids[ids.length-1]}`}</b>${ids.length?` <a href="#${d.id}/p/${k}">&middot; Drill these</a>`:""}</p>`}).join("")}`;
  }
  return `<section class="sec"><${h}>${d.exam?`${d.code}: ${esc(d.name)}`:esc(d.name)}</${h}>${body}</section>`;
}
function study(deck){
  const app=$("app");
  const decks=deck?[deck]:DECKS;
  app.innerHTML=`<div class="study">
  <button class="back" id="back">&larr; All sections</button>
  ${deck?"":`<p class="over">${C.over}</p><h1>${C.studyTitle}</h1><p class="sub">The basics behind every section of the ${C.poolYears} pool, in pool order. Print this page for a paper copy.</p>`}
  <p class="tools">${deck?`<a href="#${deck.id}">Drill ${deck.code}</a><a href="#study">Whole guide</a>`:""}<button class="linkbtn" id="print">Print</button></p>
  ${decks.map(d=>studySection(d,{solo:!!deck})).join("")}
  </div>`;
  $("back").onclick=goHome;
  $("print").onclick=()=>window.print();
}

/* ---------- about ---------- */
function about(){
  $("app").innerHTML=`<div class="about">
  <button class="back" id="back">&larr; All sections</button>
  <p class="over">${C.over}</p><h1>How these drills work</h1>
  <p>Drills for the ${C.poolYears} ${C.shortName} question pool, worded as on the exam, with spaced review. ${C.aboutFacts}</p>
  <h2>How review works</h2>
  <p>A card comes back after one day, then three, then seven, then longer. Three correct answers on separate days marks it mastered. A miss sends it back to the start. Home offers a quick set of 20, or a shorter one of 10: the reviews that matter most today, missed ones first, then new questions. When more is due than the set holds, a quarter of it goes to the questions you haven't seen for the longest, so the ones you know well still come round. The set counts up to its size and stops; a miss is recorded and comes back tomorrow, not in the set and not as something still due today. Quick 20 and Quick 10 are always on home, as many times a day as you like, and the one you took last leads; once nothing is due and nothing is new, it takes the weakest questions not due yet. A section brings in its new questions 20 at a time. Nothing is scheduled past your exam date if you set one, and inside the last week every card comes back at least once more. After that date, home asks how the exam went.</p>
  <h2>Exam day</h2>
  <p>On the day of your exam, home wishes you luck and asks nothing of you: no count of what's due, and no word of what comes back tomorrow, here or in the drills. Quick 20 and Quick 10 become Warm-up 20 and Warm-up 10: the questions you've found hardest, with nothing new, and a miss comes back within the set. A miss is just "Not quite." Home lists what to bring. Once you've taken the exam, say how it went from home. The day before, home leads with "Exam tomorrow" and leaves the size of the pile out.</p>
  <h2>Badges</h2>
  <p>A section earns bronze when every card has been seen, silver when every card has been answered correctly at least once, and gold when every card is mastered. A rung, once earned, stays; the badge dims while the section's current standing is below its best rung.</p>
  <h2>The week</h2>
  <p>Home shows the week as seven dots, Monday to Sunday. The goal is 7 days with 2 days off in reserve, so 5 studied days make the week; a missed day spends a day off on its own. A day counts once you've answered 10 questions in any section, or everything due when fewer are due, or finished a practice exam. The day of your exam counts too, once you say how it went. Weeks made in a row are counted. A missed week just starts over on Monday: missing days doesn't undo the spacing, the cards wait.</p>
  <h2>The estimated score</h2>
  <p>Each section is weighed by how many of the ${C.examQ} exam questions it supplies and by how far along its cards are: mastered cards count almost fully, cards answered right once count partly, unseen cards count as a guess. It's a rough gauge, not a prediction. Hide it from the home screen if it's unwelcome.</p>
  <h2>Practice exam</h2>
  <p>The real exam draws one question from each of the pool's ${C.examQ} groups, and so does the practice exam, with no answers shown until the end. It scores you against the pass mark, section by section, lists what you missed, and offers those as a drill. Taking it changes none of your review records.</p>
  <h2>Hardest for you</h2>
  <p>Home offers a drill of the questions you've missed more than once and haven't mastered since, hardest first. In a section, each group's chip shows how many of its questions you missed at their last answer.</p>
  ${"setAppBadge" in navigator?`<h2>The app icon</h2>
  <p>Installed on an iPhone or a desktop, the icon shows how many questions are due today; once those are done it shows how many come due tomorrow. On exam day it shows nothing. On an iPhone, allow it from the home screen first. Android doesn't support this.</p>`:""}
  <h2>Study pages</h2>
  <p>Every section has a study page with its basics in pool order; the <a href="#study">whole guide</a> is one page you can print. The same text appears before your first new question on each topic, and under Explain this more.</p>
  <h2>Testing yourself</h2>
  <p>This app is for learning the pool; the practice exam shows where you stand. <a href="https://hamstudy.org/" target="_blank" rel="noopener">HamStudy.org</a> has practice exams too. When you're ready, find a session through <a href="https://hamstudy.org/sessions" target="_blank" rel="noopener">HamStudy</a> or the <a href="https://www.arrl.org/find-an-amateur-radio-license-exam-session" target="_blank" rel="noopener">ARRL</a>, and get your <a href="https://www.fcc.gov/wireless/support/universal-licensing-system-uls-resources/getting-fcc-registration-number-frn/" target="_blank" rel="noopener">FCC Registration Number</a> before test day.</p>
  <h2>Your progress</h2>
  <p>Progress is saved on this phone and nowhere else. Export progress on the home screen makes a backup file; import it on a new phone. Do that before clearing browser data or switching phones.</p>
  <h2>Credits</h2>
  <p>Built by KO6PRL. Pool text from the <a href="https://ncvec.org" target="_blank" rel="noopener">NCVEC</a>; the pool is public domain. Version ${APP_VERSION}.</p>
  </div>`;
  $("back").onclick=goHome;
}

/* ---------- moving on ----------
   A section whose cards are all seen and resting has nothing more to give today, and a pass over cards that are not due
   adds little. At those two points a section drill names where to go instead: the first other section with questions
   not yet met, or failing that the day's reviews. A suggestion, never a gate. */
function moveOn(deck){
  const nx=POOL.find(d=>d!==deck&&stats(d).seen<stats(d).total);
  if(nx){const s=stats(nx),n=s.total-s.seen;
    return {go:nx.id,label:`${s.seen?"Keep going with":"Start"} ${nx.code}: ${esc(nx.name)}`,line:`${nx.code} has ${n} ${n===1?"question":"questions"} you haven't met.`}}
  const due=POOL.reduce((a,d)=>a+(d===deck?0:reviewsDue(d)),0);
  return due?{go:"due",label:due===1?"Review the 1 due question":`Review all ${due} due questions`,line:`Other sections have ${due} due today.`}:null;
}
const moveOnBtn=m=>`<button class="btn" id="moveOn">${m.label}</button>`;

/* ---------- question drills ---------- */
function drill({deck,mixed,primer,cards,quick,title:listTitle,sub:listSub}){
  const app=$("app");prefs.dueOnly=!primer;
  /* The quick set is a list drill of its own cards: reviews shuffled, then the new ones in teaching order. It shows
     one counter, "11/20", and nothing else: no score, no review line, and a miss does not come back in the set (it
     is recorded, so the schedule brings it back). */
  const set=quick?quickSet(quick):null;
  /* Taking a set makes it the learner's own, unless it was the only one on offer. */
  if(set&&(quick===SHORT||set.size>SHORT)&&MYSET!==quick){MYSET=quick;put("set",quick)}
  if(set){cards=shuffle(set.reviews.concat(set.extra)).concat(set.fresh);listTitle=`${set.warm?"Warm-up":"Quick"} ${set.size||quick}`}
  const warm=!!(set&&set.warm);
  const list=!!cards,decks=mixed?POOL:list?[]:[deck],section=!!deck&&!primer;
  const all=list?cards:decks.flatMap(d=>d.Q.map(q=>({d,q})));
  const grpOf=(d,id)=>d.id==="math"?(C.mathGroups.includes(id.slice(0,3))?id.slice(0,3):"X"):id.slice(0,3);
  let group="all",items=[],i=0,done=0,fr=0,fd=0,shown=null,startPool=[],metAtStart=false;
  /* Cards whose stuck box has shown in this drill: once per card per drill is enough. */
  const stuckSeen=new Set();
  const title=mixed?"Everything due":list?listTitle:deck.exam?`${deck.code}: ${deck.name}`:deck.name;
  const own=DECKS.filter(d=>!d.exam).map(d=>d.S?"Symbols":d.code),ownList=own.length>1?`${own.slice(0,-1).join(", ")} and ${own[own.length-1]}`:own[0];
  const sub=mixed?`Every pool question due today, mixed across sections.${own.length?` ${ownList} ${own.length>1?"are":"is"} reviewed on ${own.length>1?"their":"its"} own.`:""}`:list?listSub:
    deck.id==="math"?"Every math question in the pool, with a worked solution after each answer.":`All ${deck.Q.length} ${deck.code} questions, worded as on the exam. ${deck.code} supplies ${deck.exam} of your ${C.examQ} exam questions.`;
  const chips=mixed||primer||list?[]:[["all",`All ${deck.Q.length}`],...Object.keys(deck.G).map(g=>[g,g==="X"?"Other":g])];
  app.innerHTML=`<button class="back" id="back">&larr; All sections</button>
  <h1>${title}</h1>${(mixed||list)&&!quick?`<p class="sub">${sub}</p>`:""}
  ${primer?`<p class="only">Drilling the ${deck.Q.filter(q=>deck.CON[q[0]]===primer).length} questions under <b>${esc(deck.P[primer][0])}</b>, due or not. <a href="#${deck.id}/study">Back to the ${deck.code} study page</a>.</p>`:""}
  ${deck&&cheatOf(deck)?`<details class="cheat"><summary>${esc(deck.cheatName||"Cheat sheet")}</summary>${cheatOf(deck)}</details>`:""}
  ${deck&&!primer&&(deck.P||extraOf(deck))?`<p class="tools">${deck.P?`<a href="#${deck.id}/study">Read the ${deck.code} basics</a>`:""}${extraOf(deck)}</p>`:""}
  ${chips.length?`<div class="groups" id="groups" role="group" aria-label="Question group">${chips.map(([v,l])=>`<button class="chip" data-v="${v}" aria-pressed="${v===group}">${l}</button>`).join("")}</div>`:""}
  ${mixed||list?"":`<div class="opts"><label><input type="checkbox" id="dueOnly"> Due today</label></div>`}
  <p class="srs" id="srsline"${quick?" hidden":""}></p>
  <div class="status"><span id="pos"></span><span id="score"></span></div>
  <div class="bar"><span id="fill"></span></div>
  <div class="card" id="card"></div><p class="sr" id="said" aria-live="polite"></p>
  ${mixed||list?"":`<p class="foot"><button class="linkbtn" id="reset">Reset ${deck.code} progress</button></p>`}`;
  $("back").onclick=goHome;
  /* A list drill (hardest, or the exam's misses) runs every card it was given, due or not, with misses retried.
     The quick set retries nothing: 20 questions are 20 questions. The exam-day warm-up does, since no tomorrow comes
     before the exam, and its counter grows by the repeat. */
  const dueOnly=()=>mixed||(!list&&prefs.dueOnly),retry=()=>(!quick||warm)&&(dueOnly()||list);
  if($("dueOnly")){$("dueOnly").checked=prefs.dueOnly;$("dueOnly").onchange=()=>{prefs.dueOnly=$("dueOnly").checked;start()}}
  if($("groups"))$("groups").querySelectorAll(".chip").forEach(b=>b.onclick=()=>{group=b.dataset.v;$("groups").querySelectorAll(".chip").forEach(c=>c.setAttribute("aria-pressed",c===b));start()});
  if(!mixed&&!list)armReset($("reset"),deck.code,()=>{SRS[deck.id]={};saveSrs(deck.id);start()});

  const inGroup=()=>all.filter(x=>primer?deck.CON[x.q[0]]===primer:(group==="all"||grpOf(x.d,x.q[0])===group));
  const due=x=>mixed?(isSeen(x.d.id,x.q[0])&&isDue(x.d.id,x.q[0])):isDue(x.d.id,x.q[0]);
  /* Each chip counts its group's cards whose last answer was a miss. */
  const missedIn=g=>all.filter(x=>(g==="all"||grpOf(x.d,x.q[0])===g)&&lastMissed(x.d.id,x.q[0])).length;
  function chipCounts(){if(!chips.length)return;
    $("groups").querySelectorAll(".chip").forEach(b=>{const n=missedIn(b.dataset.v),l=chips.find(c=>c[0]===b.dataset.v)[1];
      b.classList.toggle("weak",n>0);b.innerHTML=n?`${l}<small>${n}</small>`:l;b.setAttribute("aria-label",n?`${l}, ${n} missed last time`:l)})}
  function srsLine(){
    const g=inGroup(),t=dayNum();
    const n=g.filter(due).length,m=g.filter(x=>isMastered(x.d.id,x.q[0])).length,tom=g.filter(x=>{const r=srsOf(x.d.id)[x.q[0]];return r&&r.due===t+1}).length;
    const tail=`${mixed?"":`, ${m} of ${g.length} mastered`}${tomTail(tom)}`;
    $("srsline").textContent=quick?"":list?`${g.length} ${g.length===1?"question":"questions"}, ${n} of them due today.`:dueOnly()?sessionLine(startPool.length,startPool.filter(due).length,tail):`${n} due today${tail}.`;
    chipCounts();
  }
  /* Reviews come first, shuffled. New cards follow grouped by topic in pool order, and the topic's basics
     come before its first new card; a review never stops for basics. */
  const basicsFor=x=>(section||quick)&&x.d.CON&&!isSeen(x.d.id,x.q[0])?x.d.CON[x.q[0]]:null;
  const unseen=x=>!isSeen(x.d.id,x.q[0]);
  function start(){
    let pool=inGroup();
    if(dueOnly())pool=pool.filter(due);
    if(list)items=pool;
    else if(mixed)items=shuffle(pool);
    else{
      /* A section brings in its new questions a quick set at a time, after every review it has due. */
      let fresh=freshIn(deck,pool.map(x=>x.q)).map(q=>({d:deck,q}));
      if(section&&dueOnly())fresh=fresh.slice(0,QUICK);
      items=shuffle(pool.filter(x=>!unseen(x))).concat(fresh);
    }
    startPool=items.slice();
    metAtStart=todayMet();shown=null;i=0;done=0;fr=0;fd=0;render();
  }
  function status(){
    srsLine();
    $("pos").textContent=quick?(items.length?`${Math.min(i+1,items.length)}/${items.length}`:""):posLine("Question",i,items,startPool.length);
    $("score").textContent=quick?"":scoreLine("question",fr,fd);
    $("fill").style.width=items.length?(done/items.length*100)+"%":"0";
  }
  function render(){
    afterQ=null;
    status();const c=$("card");keepInView(c);
    if(!items.length){c.innerHTML=mixed?`<p class="q">Nothing is due for review today.</p><p>${restTip("go back to all sections and open one to practice anyway.",true)}</p>`
      :quick?`<p class="q">Nothing is left for today.</p><p>Every question has been seen, and none is due.${noTom()?"":" Come back tomorrow."}</p>`
      :list?`<p class="q">Nothing here.</p><p>No question has been missed more than once without being mastered since.</p>`
      :dueOnly()?`<p class="q">Nothing is due here today.</p><p>${restTip("turn off Due today to practice anyway.",true)}</p>`:`<p class="q">No questions match.</p>`;
      const m=section&&dueOnly()&&group==="all"?moveOn(deck):null;
      if(m){c.innerHTML+=`<p class="nudge">${m.line}</p><div class="actions">${moveOnBtn(m)}</div>`;$("moveOn").onclick=()=>go(m.go)}
      return}
    if(i>=items.length&&quick){
      const more=quickSet();
      c.innerHTML=`<div class="end"><h2>Done</h2><p>That's the set.</p></div>
      <div class="actions"><button class="btn" id="home">Done for today</button>${more.size?`<button class="btn ghost" id="again">Another set</button>`:""}</div>`;
      $("home").onclick=goHome;if($("again"))$("again").onclick=()=>drill({quick});say(c.querySelector(".end").textContent);
      return;
    }
    if(i>=items.length){
      const pct=Math.round(fr/Math.max(fd,1)*100),left=inGroup().filter(due).length,t=dayNum();
      const tom=inGroup().filter(x=>{const r=srsOf(x.d.id)[x.q[0]];return r&&r.due===t+1}).length;
      /* Where to go next: after a pass over cards that were not due, or once every card in the section is seen and resting. */
      const resting=section&&dueOnly()&&!deck.Q.some(q=>isDue(deck.id,q[0])),m=section&&(!dueOnly()||resting)?moveOn(deck):null;
      const xd=examToday(),why=!m?"":resting?`Every ${deck.code} question has been seen${xd?"":" and now waits for its review day"}.`:xd?"":"Questions that aren't due gain little from another pass today.";
      /* What is left in a section: reviews still due today, or questions not yet met, which come a set at a time. */
      const newLeft=section?inGroup().filter(unseen).length:0,revLeft=left-newLeft;
      const leftLine=revLeft?`${revLeft} more ${revLeft===1?"question is":"questions are"} due today.${backLine(tom)}`
        :newLeft?`${newLeft} ${deck.code} ${newLeft===1?"question is":"questions are"} still new to you.${backLine(tom)}`
        :`That's everything due today.${backLine(tom)}`;
      const againBtn=dueOnly()&&!left?"":`<button class="btn ghost" id="again">${dueOnly()&&newLeft&&!revLeft?`${Math.min(QUICK,newLeft)} more new ${Math.min(QUICK,newLeft)===1?"question":"questions"}`:"Start over"}</button>`;
      c.innerHTML=`<div class="end"><h2>${fr}/${fd}</h2><p>${pct}% right on the first try.${fd&&fr===fd?"":` The exam pass mark is ${Math.round(C.pass/C.examQ*100)}%.`}</p>${todayLine(metAtStart)}${dueOnly()?`<p>${leftLine}</p>`:""}${m?`<p class="nudge">${why?why+" ":""}${m.line}</p>`:""}</div>
      <div class="actions">${m?moveOnBtn(m):""}<button class="btn${m?" ghost":""}" id="home">Back to all sections</button>${againBtn}</div>`;
      $("home").onclick=goHome;if($("again"))$("again").onclick=start;if(m)$("moveOn").onclick=()=>go(m.go);say(c.querySelector(".end").textContent);
      if(fd&&fr===fd)wink(`${fr} out of ${fd}`,"Wouldn't that be just like you?");
      return;
    }
    const {d,q}=items[i];
    if(basicsFor(items[i])&&items[i].d.id+"/"+basicsFor(items[i])!==shown){
      const pd=items[i].d,k=basicsFor(items[i]),[t,b]=pd.P[k];let n=0;while(i+n<items.length&&items[i+n].d===pd&&basicsFor(items[i+n])===k)n++;
      c.innerHTML=`<p class="topic">Basics</p><h2 class="ptitle" id="ptitle">${t}</h2><div class="primer">${b}</div><p class="topic">${quick?"":`Covers the next ${n===1?"question":n+" questions"}. `}<a href="#${pd.id}/study" style="color:inherit">Read all the ${pd.code} basics</a>.</p><div class="actions"><button class="btn" id="go" aria-describedby="ptitle">Show the question</button></div>`;
      $("go").onclick=()=>{shown=pd.id+"/"+k;render()};$("go").focus({preventScroll:true});return;
    }
    const [id,text,opts,ans,note,fig]=q;
    const hasAll=opts.some(o=>/^All these/.test(o));
    const order=hasAll?[0,1,2,3]:shuffle([0,1,2,3]);
    c.innerHTML=`<p class="topic">${items[i].re?`<span class="rep" id="qrep">Repeat</span> &middot; `:""}<span class="qid">${id}</span>${esc(d.G[grpOf(d,id)]||d.name)}${items[i].w?` &middot; Missed ${items[i].w} ${items[i].w===1?"time":"times"}`:""}</p>
      ${fig?figBox(fig):""}
      <p class="q" id="qtext">${text}</p><div class="ans" id="ans" role="group" aria-labelledby="${repLabel(items[i].re,"qtext")}"></div><div id="after"></div>`;
    order.forEach((oi,pos)=>{const b=document.createElement("button");b.innerHTML=`<b>${"ABCD"[pos]}</b><span>${opts[oi]}</span>`;b.dataset.oi=oi;b.onclick=()=>pick(oi);$("ans").appendChild(b)});
    $("ans").firstChild.focus({preventScroll:true});
  }
  function pick(oi){
    const {d,q}=items[i],[id,,,ans,note]=q,ok=oi===ans;
    [...$("ans").children].forEach(b=>{b.disabled=true;const v=+b.dataset.oi;if(v===ans)b.classList.add("right");else if(v===oi)b.classList.add("wrong")});
    done++;if(!items[i].re){fd++;if(ok)fr++}
    const lemon=!ok&&hadRight(d.id,id);record(d.id,id,ok,quick&&!warm);
    if(!ok&&retry()){items.splice(Math.min(i+4,items.length),0,{...items[i],re:1})}
    status();
    loadExplain();
    const F=mathF(d,id),why=!ok&&F&&F[3]&&F[3][oi],ex=(window.EXPLAIN||{})[id],ck=d.CON&&d.CON[id],pr=ck&&d.P[ck];
    const stuck=!ok&&isStuck(srsOf(d.id)[id])&&!stuckSeen.has(d.id+"/"+id);if(stuck)stuckSeen.add(d.id+"/"+id);
    $("after").innerHTML=`<p class="note"><strong class="${ok?"ok":"no"}">${ok?"Correct.":missText(lemon)}</strong> ${note}</p>
      ${why?`<p class="why">${why}</p>`:""}
      ${stuck?stuckBox(d,id,!!(ex||pr)):""}
      <div id="hookArea"></div>
      ${F?`<div class="fx"><p class="eq">${F[0]}</p><ul class="leg">${F[1].map(x=>`<li>${x}</li>`).join("")}</ul>${F[2]?workBox(F[2],ok):""}</div>`:""}
      <div class="actions"><button class="btn" id="next">${i+1<items.length?"Next question":"See results"}</button>${ex||pr?`<button class="btn ghost" id="more" aria-expanded="false">Explain this more</button>`:""}</div>
      <div class="explain" id="exbox" hidden>${ex?ex.split(/\n\s*\n/).map(p=>`<p>${esc(p)}</p>`).join(""):""}
      ${pr?`<details${stuck?" open":""}><summary>Basics: ${pr[0]}</summary>${pr[1]}</details>`:""}</div>`;
    say($("after").querySelector(".note").textContent);
    $("next").onclick=()=>{i++;render()};
    if($("more")){$("more").onclick=toggleExplain;if(stuck)setExplain(true)}
    hookArea(id,false);if($("writeHook"))$("writeHook").onclick=()=>hookArea(id,true);
    $("next").focus({preventScroll:true});
    afterQ={id,ex:!!ex,more:!!(ex||pr)};
  }
  start();
}

/* ---------- practice exam screen ----------
   A continuous scroll of every card, as the testing software shows them: the current card full size and popped
   out, the rest faded and a touch smaller. Answers give no feedback until Finish. The draw, answers and start time
   sit in sessionStorage, so a reload (an update taking over, say) comes back to the same exam. */
const EXAM_KEY=()=>NS+"exam";
const examLoad=()=>{try{const s=JSON.parse(sessionStorage.getItem(EXAM_KEY()));if(s&&Array.isArray(s.ids)&&Array.isArray(s.orders)&&Array.isArray(s.picks)&&s.ids.length===s.picks.length&&s.ids.length===s.orders.length)return s}catch(e){}return null};
const examSave=s=>{try{sessionStorage.setItem(EXAM_KEY(),JSON.stringify(s))}catch(e){}};
const examClear=()=>{try{sessionStorage.removeItem(EXAM_KEY())}catch(e){}};
/* The saved form holds ids and answer orders; the draw is rebuilt from the decks, or dropped if a question is gone. */
function examRestore(s){const draw=[];for(let i=0;i<s.ids.length;i++){const [d,id]=s.ids[i],q=DECK[d]&&DECK[d].Q.find(q=>q[0]===id);if(!q||!Array.isArray(s.orders[i]))return null;draw.push({d,id,q,order:s.orders[i]})}return draw}
function examScreen(){
  const app=$("app");
  let s=examLoad(),draw=s&&examRestore(s);
  if(!draw){draw=examDraw();s={ids:draw.map(x=>[x.d,x.id]),orders:draw.map(x=>x.order),picks:draw.map(()=>null),t0:Date.now(),est:estReady()?estimate():null};examSave(s)}
  const picks=s.picks;let cur=Math.max(0,picks.findIndex(p=>p==null));
  const card=(x,i)=>`<li class="card xcard" data-i="${i}"><p class="topic">Question ${i+1} of ${draw.length}</p>${x.q[5]?figBox(x.q[5]):""}<p class="q" id="xq${i}">${x.q[1]}</p>
    <div class="ans" role="group" aria-labelledby="xq${i}">${x.order.map((oi,pos)=>`<button data-oi="${oi}" class="${picks[i]===oi?"picked":""}" aria-pressed="${picks[i]===oi}"><b>${"ABCD"[pos]}</b><span>${x.q[2][oi]}</span></button>`).join("")}</div></li>`;
  app.innerHTML=`<button class="back" id="back">&larr; All sections</button>
  <h1>Practice exam</h1>
  <p class="sub">${draw.length} questions, one from each group, drawn as the real exam draws them. Nothing is marked until you finish; ${C.pass} right passes. Tap a question to go back to it. Going back to all sections discards the exam.</p>
  <div class="status"><span id="pos"></span><span id="score"></span></div><div class="bar"><span id="fill"></span></div>
  <ol class="exam" id="exam">${draw.map(card).join("")}</ol>
  <div class="actions"><button class="btn" id="finish"></button></div><p class="sr" id="said" aria-live="polite"></p>`;
  $("back").onclick=()=>{examClear();goHome()};
  const cards=[...$("exam").children];
  const answered=()=>picks.filter(p=>p!=null).length;
  function status(){const n=answered(),left=draw.length-n;$("pos").textContent=`${n} of ${draw.length} answered`;$("fill").style.width=(n/draw.length*100)+"%";
    if(!$("finish").dataset.armed)$("finish").textContent=left?`Finish with ${left} unanswered`:"Finish"}
  /* Only the current card's answers carry the id the keyboard shortcuts act on. */
  function setCurrent(i,{scroll=true,focus=false}={}){cur=i;
    cards.forEach((c,k)=>{c.classList.toggle("cur",k===i);if(k===i)c.setAttribute("aria-current","true");else c.removeAttribute("aria-current");const a=c.querySelector(".ans");if(k===i)a.id="ans";else a.removeAttribute("id")});
    if(scroll)cards[i].scrollIntoView({block:"center"});
    if(focus){const b=cards[i].querySelector(".ans button");if(b)b.focus({preventScroll:true})}}
  $("exam").addEventListener("click",e=>{const li=e.target.closest(".xcard");if(!li)return;const i=+li.dataset.i,b=e.target.closest("button[data-oi]");
    if(!b){if(i!==cur)setCurrent(i,{scroll:false});return}
    picks[i]=+b.dataset.oi;examSave(s);li.querySelectorAll(".ans button").forEach(x=>{const on=x===b;x.classList.toggle("picked",on);x.setAttribute("aria-pressed",on)});
    status();let n=-1;for(let k=1;k<=draw.length;k++){const j=(i+k)%draw.length;if(picks[j]==null){n=j;break}}
    if(n>=0)setCurrent(n,{focus:true});else{$("finish").focus({preventScroll:true});$("finish").scrollIntoView({block:"center"})}});
  /* A keyboard user who tabs into another card makes it current, so 1 to 4 answer the card they are on. */
  $("exam").addEventListener("focusin",e=>{const li=e.target.closest(".xcard");if(li&&+li.dataset.i!==cur)setCurrent(+li.dataset.i,{scroll:false})});
  $("finish").onclick=()=>{const left=draw.length-answered();
    if(left&&!$("finish").dataset.armed){$("finish").dataset.armed="1";$("finish").textContent=`Finish anyway, ${left} unanswered`;setCurrent(picks.findIndex(p=>p==null),{focus:true});return}
    examFinish(draw,picks,s)};
  status();setCurrent(cur,{scroll:cur>0});
}
/* Scores and saves the exam and shows the result; the result learns whether this exam filled today's dot. */
function examFinish(draw,picks,s){
  const r=examScore(draw,picks),was=todayMet();
  saveExam({day:dayNum(),right:r.right,missed:r.missed.map(m=>[m.d,m.id,m.given]),secs:Math.round((Date.now()-s.t0)/1000),est:s.est});
  examClear();history.replaceState(history.state,"","#exam/result");examResult(!was&&todayMet());window.scrollTo(0,0);
}
/* The last exam's result: the score against the pass mark, a row per section, and every miss with the answer given. */
function examResult(won=false){
  const e=lastExam(),app=$("app"),pass=e.right>=C.pass,mins=Math.round((e.secs||0)/60);
  const rows=POOL.map(d=>{const miss=e.missed.filter(m=>m[0]===d.id).length;return `<li><b>${d.code}</b><span class="nm">${esc(d.name)}</span><span class="n${miss?" short":""}">${d.exam-miss} of ${d.exam}</span></li>`}).join("");
  const missed=e.missed.map(([d,id,given])=>{const deck=DECK[d],q=deck&&deck.Q.find(q=>q[0]===id);if(!q)return "";
    return `<div class="miss"><p class="topic"><span class="qid">${id}</span>${esc(deck.G[id.slice(0,3)]||deck.name)}</p><p class="q">${q[1]}</p>
    <p class="given">${given==null||!q[2][given]?"No answer.":`Your answer: ${q[2][given]}`}</p><p class="note"><strong class="ok">Correct:</strong> ${q[2][q[3]]}. ${q[4]}</p></div>`}).join("");
  app.innerHTML=`<button class="back" id="back">&larr; All sections</button><h1>Practice exam</h1>
  <div class="card"><div class="end"><h2>${e.right}/${C.examQ}</h2><p>${pass?`That passes; ${C.pass} is the mark.`:`Short of the ${C.pass} needed to pass.`} ${mins?`${mins} ${mins===1?"minute":"minutes"}.`:"Under a minute."}</p>${todayLine(!won)}
  ${e.est?`<p class="muted">The home screen's estimate was ${e.est.lo===e.est.hi?e.est.lo:`${e.est.lo} to ${e.est.hi}`}.</p>`:""}</div>
  <ul class="secs" aria-label="Right by section">${rows}</ul>
  <div class="actions">${e.missed.length?`<button class="btn" id="missed">Drill the ${e.missed.length} you missed</button>`:""}<button class="btn ghost" id="again">Another exam</button></div></div>
  ${e.missed.length?`<h2 class="misshead">Missed</h2>${missed}`:""}`;
  $("back").onclick=goHome;if($("missed"))$("missed").onclick=()=>go("exam/missed");
  $("again").onclick=()=>{history.replaceState(history.state,"","#exam");examScreen();window.scrollTo(0,0)};
}

/* ---------- flash cards ----------
   A deck of cards to flip and grade yourself (General's band edges). Records are kept by card key: the short key, else the name, as symbols are.
   The front's one button and the back's two sit in the answer group, so 1 flips and 1 or 2 grades. */
function flash(d){
  const K=d.flash,id=d.id,app=$("app");prefs.dueOnly=true;
  let items=[],i=0,done=0,fr=0,fd=0,cur=null,startPool=[],metAtStart=false;
  app.innerHTML=`<button class="back" id="back">&larr; All sections</button>
  <h1>${esc(d.name)}</h1><p class="sub">${esc(d.intro||"")}</p>
  <div class="opts"><label><input type="checkbox" id="dueOnly"> Due today</label></div>
  <p class="srs" id="srsline"></p>
  <div class="status"><span id="pos"></span><span id="score"></span></div>
  <div class="bar"><span id="fill"></span></div>
  <div class="card" id="card"></div><p class="sr" id="said" aria-live="polite"></p>
  <p class="foot"><button class="linkbtn" id="reset">Reset ${esc(d.code)} progress</button></p>`;
  $("back").onclick=goHome;
  $("dueOnly").checked=prefs.dueOnly;$("dueOnly").onchange=()=>{prefs.dueOnly=$("dueOnly").checked;savePrefs();start()};
  armReset($("reset"),d.code,()=>{SRS[id]={};saveSrs(id);start()});
  const due=c=>isDue(id,cardKey(c));
  const tomorrow=()=>K.filter(c=>{const r=srsOf(id)[cardKey(c)];return r&&r.due===dayNum()+1}).length;
  function srsLine(){const tail=`, ${K.filter(c=>isMastered(id,cardKey(c))).length} of ${K.length} mastered${tomTail(tomorrow())}`;
    $("srsline").textContent=prefs.dueOnly?sessionLine(startPool.length,startPool.filter(due).length,tail):`${K.filter(due).length} due today${tail}.`}
  /* Two cards of a pair, one's answer being the other's name, are kept apart: the first's back would give the second away. */
  const paired=(x,y)=>x.a===y.n||x.n===y.a;
  function spread(cards){const out=[],rest=cards.slice();
    while(rest.length){const m=rest.findIndex(c=>!out.length||!paired(out[out.length-1],c));
      if(m>=0){out.push(rest.splice(m,1)[0]);continue}
      /* Only its partner is left at the end: slot it in earlier, between two strangers. */
      const c=rest.shift(),j=out.findIndex((x,k)=>k>0&&!paired(out[k-1],c)&&!paired(c,x));out.splice(j<0?0:j,0,c)}
    return out}
  function start(){const pool=prefs.dueOnly?K.filter(due):K;startPool=pool;items=spread(shuffle(pool)).map(c=>({c}));metAtStart=todayMet();i=0;done=0;fr=0;fd=0;render()}
  function status(){srsLine();$("pos").textContent=posLine("Card",i,items,startPool.length);$("score").textContent=scoreLine("card",fr,fd);$("fill").style.width=items.length?(done/items.length*100)+"%":"0"}
  const prompt=c=>c.p||d.prompt;
  const head=(c,re)=>`${repMark(re)}${prompt(c)?`<p class="prompt" id="qtext">${esc(prompt(c))}</p>`:""}<p class="name" id="qname">${esc(c.n)}</p>`;
  const srcs=c=>c.q?`<p class="src">${[].concat(c.q).map(esc).join(", ")}</p>`:"";
  function render(){
    status();const c=$("card");keepInView(c);
    if(!items.length){c.innerHTML=`<p class="q">Nothing is due here today.</p><p>${restTip("turn off Due today to practice anyway.")}</p>`;return}
    if(i>=items.length){const left=K.filter(due).length;
      c.innerHTML=`<div class="end"><h2>${fr}/${fd}</h2><p>${Math.round(fr/Math.max(fd,1)*100)}% right on the first try.</p>${todayLine(metAtStart)}${prefs.dueOnly?`<p>${left?`${left} more ${left===1?"card is":"cards are"} due today.`:"That's everything due today."}${backLine(tomorrow())}</p>`:""}</div>
      <div class="actions"><button class="btn" id="home">Back to all sections</button>${prefs.dueOnly&&!left?"":`<button class="btn ghost" id="again">Start over</button>`}</div>`;
      $("home").onclick=goHome;if($("again"))$("again").onclick=start;say(c.querySelector(".end").textContent);return}
    cur=items[i].c;
    c.innerHTML=`${head(cur,items[i].re)}<div class="ans" id="ans" role="group" aria-labelledby="${repLabel(items[i].re,prompt(cur)?"qtext qname":"qname")}"><button data-act="show">Show</button></div>`;
    wire();
  }
  function flip(){
    const c=$("card");
    c.innerHTML=`${head(cur,items[i].re)}${artOf(d,cur)}<p class="defn" id="qans">${esc(cur.a)}</p><p class="hook" id="qhook">${esc(cur.t)}</p>${srcs(cur)}
    <div class="ans grade" id="ans" role="group" aria-labelledby="${repLabel(items[i].re,"qans qhook")}"><button data-act="ok">Got it</button><button data-act="no">Missed it</button></div>`;
    wire();
  }
  function wire(){$("ans").onclick=e=>{const b=e.target.closest&&e.target.closest("button");if(!b)return;act(b.dataset.act)};$("ans").querySelector("button").focus({preventScroll:true})}
  function act(a){
    if(a==="show")return flip();
    const ok=a==="ok";
    done++;if(!items[i].re){fd++;if(ok)fr++}record(id,cardKey(cur),ok);
    if(!ok&&prefs.dueOnly)items.splice(Math.min(i+4,items.length),0,{...items[i],re:1});
    i++;render();
  }
  start();
}

/* ---------- symbol drill ---------- */
function symbols(){
  const d=DECK.symbols,S=d.S,app=$("app");prefs.dueOnly=true;
  const SW='stroke="currentColor" stroke-width="2.5" fill="none" stroke-linecap="round" stroke-linejoin="round"';
  const svg=s=>`<svg viewBox="0 0 120 60" role="img" aria-label="Schematic symbol"><g ${SW}>${s.d}</g></svg>`;
  let mode="name",items=[],i=0,done=0,fr=0,fd=0,startPool=[],metAtStart=false;
  app.innerHTML=`<button class="back" id="back">&larr; All sections</button>
  <h1>Symbol drill</h1><p class="sub">${C.symbolText.drill}</p>
  <div class="groups" id="modes" role="group" aria-label="Drill mode">${[["name","Name the symbol"],["find","Find the symbol"],["mix","Mixed"]].map(([v,l])=>`<button class="chip" data-v="${v}" aria-pressed="${v===mode}">${l}</button>`).join("")}</div>
  <div class="opts"><label><input type="checkbox" id="dueOnly"> Due today</label></div>
  <p class="srs" id="srsline"></p>
  <div class="status"><span id="pos"></span><span id="score"></span></div>
  <div class="bar"><span id="fill"></span></div>
  <div class="card" id="card"></div><p class="sr" id="said" aria-live="polite"></p>
  <p class="foot"><button class="linkbtn" id="reset">Reset symbol progress</button></p>`;
  $("back").onclick=goHome;
  $("dueOnly").checked=prefs.dueOnly;$("dueOnly").onchange=()=>{prefs.dueOnly=$("dueOnly").checked;savePrefs();start()};
  $("modes").querySelectorAll(".chip").forEach(b=>b.onclick=()=>{mode=b.dataset.v;$("modes").querySelectorAll(".chip").forEach(c=>c.setAttribute("aria-pressed",c===b));start()});
  armReset($("reset"),"symbol",()=>{SRS.symbols={};saveSrs("symbols");start()});
  const due=s=>isDue("symbols",s.n);
  const tomorrow=()=>S.filter(s=>{const r=srsOf("symbols")[s.n];return r&&r.due===dayNum()+1}).length;
  function srsLine(){const tail=`, ${S.filter(s=>isMastered("symbols",s.n)).length} of ${S.length} mastered${tomTail(tomorrow())}`;
    $("srsline").textContent=prefs.dueOnly?sessionLine(startPool.length,startPool.filter(due).length,tail):`${S.filter(due).length} due today${tail}.`}
  function choices(s){const same=shuffle(S.filter(x=>x!==s&&x.f===s.f)),rest=shuffle(S.filter(x=>x!==s&&x.f!==s.f));return shuffle([s,...same.concat(rest).slice(0,3)])}
  function start(){const pool=prefs.dueOnly?S.filter(due):S;startPool=pool;items=shuffle(pool).map(s=>({s,m:mode==="mix"?(Math.random()<.5?"name":"find"):mode}));metAtStart=todayMet();i=0;done=0;fr=0;fd=0;render()}
  function status(){srsLine();$("pos").textContent=posLine("Symbol",i,items,startPool.length);$("score").textContent=scoreLine("symbol",fr,fd);$("fill").style.width=items.length?(done/items.length*100)+"%":"0"}
  function render(){
    status();const c=$("card");keepInView(c);
    if(!items.length){c.innerHTML=`<p class="q">Nothing is due here today.</p><p>${restTip("turn off Due today to practice anyway.")}</p>`;return}
    if(i>=items.length){const left=S.filter(due).length;
      c.innerHTML=`<div class="end"><h2>${fr}/${fd}</h2><p>${Math.round(fr/Math.max(fd,1)*100)}% right on the first try.</p>${todayLine(metAtStart)}${prefs.dueOnly?`<p>${left?`${left} more ${left===1?"symbol is":"symbols are"} due today.`:"That's everything due today."}${backLine(tomorrow())}</p>`:""}</div>
      <div class="actions"><button class="btn" id="home">Back to all sections</button>${prefs.dueOnly&&!left?"":`<button class="btn ghost" id="again">Start over</button>`}</div>`;
      $("home").onclick=goHome;if($("again"))$("again").onclick=start;say(c.querySelector(".end").textContent);return}
    const {s,m,re}=items[i],opts=choices(s);
    if(m==="name"){c.innerHTML=`${repMark(re)}<p class="prompt" id="qtext">What is this symbol?</p><div class="big">${svg(s)}</div><div class="ans" id="ans" role="group" aria-labelledby="${repLabel(re,"qtext")}"></div><div id="after"></div>`;
      opts.forEach(o=>{const b=document.createElement("button");b.textContent=o.n;b.dataset.n=o.n;b.onclick=()=>pick(o,s);$("ans").appendChild(b)})}
    else{c.innerHTML=`${repMark(re)}<p class="prompt" id="qtext">Tap the symbol for</p><p class="name" id="qname">${esc(s.n)}</p><div class="ans tiles" id="ans" role="group" aria-labelledby="${repLabel(re,"qtext qname")}"></div><div id="after"></div>`;
      opts.forEach((o,k)=>{const b=document.createElement("button");b.innerHTML=svg(o);b.dataset.n=o.n;b.setAttribute("aria-label","Option "+"ABCD"[k]);b.onclick=()=>pick(o,s);$("ans").appendChild(b)})}
    $("ans").firstChild.focus({preventScroll:true});
  }
  function pick(o,s){
    const ok=o===s;
    [...$("ans").children].forEach(b=>{b.disabled=true;if(b.dataset.n===s.n)b.classList.add("right");else if(b.dataset.n===o.n)b.classList.add("wrong")});
    done++;if(!items[i].re){fd++;if(ok)fr++}const lemon=!ok&&hadRight("symbols",s.n);record("symbols",s.n,ok);
    if(!ok&&prefs.dueOnly)items.splice(Math.min(i+4,items.length),0,{...items[i],re:1});
    status();
    $("after").innerHTML=`<div class="note"><p class="defn"><strong class="${ok?"ok":"no"}">${ok?"Correct.":missText(lemon)}</strong> <b>${esc(s.n)}</b>: ${s.def}</p><p class="hook">How to spot it: ${s.t}</p></div><div class="actions"><button class="btn" id="next">${i+1<items.length?"Next symbol":"See results"}</button></div>`;
    say($("after").querySelector(".note").textContent);
    $("next").onclick=()=>{i++;render()};$("next").focus({preventScroll:true});
  }
  start();
}

/* The explanations (explain.js, window.EXPLAIN) come after the first screen: on a first visit over a slow link they
   would otherwise sit between the learner and home. A card answered before they land does without "Explain this
   more"; a fetch that fails, or lands without EXPLAIN, is asked for again at the next answer. then() runs once,
   when the file is there, when it is not coming, or after four seconds. */
let explainTag;
/* The answered card on screen, {id, ex, more}: its question, whether its explanation is in the box, whether it has the
   button. Set at the end of pick(); null once the card is gone (the drill's render, route, home). */
let afterQ=null;
function toggleExplain(){setExplain($("exbox").hidden)}
function setExplain(open){const b=$("more");$("exbox").hidden=!open;b.setAttribute("aria-expanded",open);b.textContent=open?"Hide explanation":"Explain this more"}
/* The explanations landed while an answered card was showing: the card gets its text and, if it had none, its button. */
function fillExplain(){
  const q=afterQ,ex=q&&!q.ex&&(window.EXPLAIN||{})[q.id],box=ex&&$("exbox");
  if(!box)return;
  q.ex=true;box.insertAdjacentHTML("afterbegin",ex.split(/\n\s*\n/).map(p=>`<p>${esc(p)}</p>`).join(""));
  if(!q.more){q.more=true;$("next").insertAdjacentHTML("afterend",`<button class="btn ghost" id="more" aria-expanded="false">Explain this more</button>`);$("more").onclick=toggleExplain}
}
function loadExplain(then){
  const go=()=>{if(then){const f=then;then=null;f()}};
  if(window.EXPLAIN||explainTag)return go();
  const s=document.createElement("script");s.src="explain.js";
  s.onload=()=>{if(window.EXPLAIN)fillExplain();else{explainTag=null;s.remove()}go()};
  s.onerror=()=>{explainTag=null;s.remove();go()};
  explainTag=s;document.body.appendChild(s);
  if(then)setTimeout(go,4000);
}

takeWaiting();
backfillDays();
route();
/* The worker's precache (every file again, bypassing the HTTP cache) waits for the explanations, so on a first visit
   it does not share the link with the one file the learner may need next. */
loadExplain(()=>{
if("serviceWorker" in navigator&&location.protocol!=="file:"){
  const had=!!navigator.serviceWorker.controller;
  /* A new version has taken over. Reload now if on home, where nothing is in progress; otherwise at the next
     return home or when the app goes to the background. Answers are saved as they're given, so nothing is lost. */
  navigator.serviceWorker.addEventListener("controllerchange",()=>{if(!had)return;
    try{sessionStorage.setItem(NS+"updated","1")}catch(e){}
    updateReady=true;if(!location.hash)location.reload()});
  try{if(sessionStorage.getItem(NS+"updated")){sessionStorage.removeItem(NS+"updated");toast(`Updated to version ${APP_VERSION}.`)}}catch(e){}
  navigator.serviceWorker.register("sw.js",{updateViaCache:"none"}).catch(()=>{});
}
});
