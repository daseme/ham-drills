/* Exam day: nothing speaks of tomorrow, home asks nothing, the quick set is a warm-up whose misses come back, and
   the icon carries no badge. The eve leaves tomorrow's count out too, since tomorrow is the exam. */
"use strict";
const {test}=require("node:test");
const assert=require("node:assert/strict");
const {load}=require("./harness");

const T=load().run("dayNum()");
const IDS=load().run("Object.fromEntries(POOL.map(d=>[d.id,d.Q.map(q=>q[0])]))");
const rec=(o={})=>({lv:1,due:T,last:T-1,fail:null,n:1,w:0,...o});
const deck=(id,o,n=IDS[id].length)=>Object.fromEntries(IDS[id].slice(0,n).map(k=>[k,rec(o)]));
const app=(decks,exam,extra={})=>load({storage:{...Object.fromEntries(Object.entries(decks).map(([d,r])=>["hamdrill:srs:"+d,JSON.stringify(r)])),...(exam==null?{}:{"hamdrill:examDay":String(exam)}),...extra}});
const html=a=>a.run("$('app').innerHTML"),card=a=>a.run(`$("card").innerHTML`),line=a=>a.run(`$("srsline").textContent`),pos=a=>a.run(`$("pos").textContent`);
const answer=(a,ok)=>a.run(`(()=>{const id=$("card").innerHTML.match(/class="qid">([^<]+)</)[1];const q=POOL.flatMap(d=>d.Q).find(q=>q[0]===id);[...$("ans").children].find(b=>(+b.dataset.oi===q[3])===${ok}).onclick();return id})()`);
const next=a=>a.run(`$("next").onclick();0`);

test("home on exam day: luck for a headline, no due count, no review-all, no tomorrow, no week line",()=>{
  const due=()=>({t1:deck("t1",{}),t2:deck("t2",{})});
  const N=IDS.t1.length+IDS.t2.length;assert.ok(N>20);
  const B=app(due(),T+3);B.run("home()");
  assert.match(html(B),/questions for today/);assert.match(html(B),new RegExp(`review all ${N}`));assert.match(html(B),/class="wl"/);
  assert.match(html(B),/Untouched sections hold/);
  const A=app(due(),T);A.run("home()");const h=html(A);
  assert.match(h,/<div class="today word"><b>Exam day<\/b><span>Good luck\.<\/span><\/div>/);
  assert.doesNotMatch(h,/questions for today|due today|review all|tomorrow|Untouched sections|class="wl"|Today's in/);
  assert.match(h,/If you want a warm-up: the questions you've found hardest\./);
  assert.match(h,/data-go="quick">Warm-up 20<\/button><button class="btn ghost" data-go="quick10">Warm-up 10</);
  assert.match(h,/class="days"/,"the week's dots stay");
  assert.match(h,/class="due quiet"/,"section counts are quiet");
  assert.match(h,/Bring your FRN, a photo ID and the session fee\. A calculator is fine with its memory cleared; a phone is not\./);
  assert.match(html((g=>(g.run("home()"),g))(load({exam:"general",storage:{"hamgeneral:examDay":String(T)}}))),/the session fee and a copy of your current license\./);
  assert.match(h,/id="changeDate"/);
});

test("home with everything resting: tomorrow's count on an ordinary day, the exam on its eve, nothing on the day",()=>{
  const rest=()=>({t1:deck("t1",{due:T+1,last:T})});
  const A=app(rest(),T+5);A.run("home()");assert.match(html(A),new RegExp(`class="reach tom">${IDS.t1.length} will be back tomorrow\\.`));
  const E=app(rest(),T+1);E.run("home()");
  assert.match(html(E),/<div class="today word"><b>Exam tomorrow<\/b><\/div>/);assert.doesNotMatch(html(E),/will be back tomorrow|class="reach tom"/);
  const X=app(rest(),T);X.run("home()");assert.doesNotMatch(html(X),/tomorrow|all for today/);
});

test("the icon badge: none on exam day, and none for tomorrow on the eve",()=>{
  assert.equal(app({t1:deck("t1",{},7)},T+3).run("badgeCount()"),7);
  assert.equal(app({t1:deck("t1",{},7)},T).run("badgeCount()"),0);
  assert.equal(app({t1:deck("t1",{},7)},T+1).run("badgeCount()"),7,"the eve still counts today's");
  assert.equal(app({t1:deck("t1",{due:T+1},7)},T+1).run("badgeCount()"),0);
  assert.equal(app({t1:deck("t1",{due:T+1},7)},T+2).run("badgeCount()"),7);
});

test("the exam-day set is a warm-up: last misses, then the most missed, then the lowest level, due or not, nothing new",()=>{
  const r=deck("t1",{lv:3,due:T+9},30);
  const [a,b,c,d]=IDS.t1.slice(10,14);
  r[a]=rec({lv:0,due:T-1,fail:T-1,w:1,n:2});r[b]=rec({lv:1,due:T+4,w:5,n:8});r[c]=rec({lv:1,due:T+4,w:2,n:8});r[d]=rec({lv:1,due:T+2});
  const A=app({t1:r},T);
  const s=A.run("(s=>({ids:s.reviews.map(x=>x.q[0]),fresh:s.fresh.length,extra:s.extra.length,size:s.size}))(quickSet())");
  assert.deepEqual(s.ids.slice(0,4),[a,b,c,d]);
  assert.equal(s.fresh,0);assert.equal(s.size,20);
  assert.equal(A.run("quickSet(10).size"),10);
  /* An ordinary day tops the same records up with new questions. */
  assert.ok(app({t1:r},T+3).run("quickSet().fresh.length")>0);
  /* Nothing met yet: the set is the ordinary one, so home still has a button. */
  assert.equal(app({},T).run("quickSet().fresh.length"),20);
});

test("a miss in the exam-day set comes back within the set and stays due today",()=>{
  const A=app({t1:deck("t1",{},25)},T);A.run("drill({quick:20})");
  assert.match(html(A),/<h1>Warm-up 20<\/h1>/);
  assert.equal(pos(A),"1/20");
  const id=answer(A,false);
  assert.equal(pos(A),"1/21","the repeat joins the set");
  assert.deepEqual(A.run(`(r=>[r.lv,r.due-dayNum()])(srsOf("t1")[${JSON.stringify(id)}])`),[0,0]);
  for(let k=0;k<4;k++){next(A);if(k<3)answer(A,true)}
  assert.match(card(A),/class="rep" id="qrep">Repeat</);
  assert.match(card(A),new RegExp(`class="qid">${id}<`));
  /* The day before, the same miss waits for tomorrow and is not repeated. */
  const B=app({t1:deck("t1",{},25)},T+1);B.run("drill({quick:20})");answer(B,false);
  assert.equal(pos(B),"1/20");
});

test("a section drill on exam day says nothing of tomorrow, in its line, its end or its empty screen",()=>{
  const some=()=>{const r=deck("t1",{due:T+1,last:T});r[IDS.t1[0]]=rec();return {t1:r}};
  const B=app(some(),T+4);B.run("drill({deck:DECK.t1})");assert.match(line(B),/coming up tomorrow/);
  const A=app(some(),T);A.run("drill({deck:DECK.t1})");
  assert.doesNotMatch(line(A),/tomorrow/);
  answer(A,true);next(A);
  assert.match(card(A),/class="end"/);assert.doesNotMatch(card(A),/tomorrow|review day|gain little/);assert.doesNotMatch(line(A),/tomorrow/);
  A.run(`$("again")&&0`);
  const E=app({t1:deck("t1",{due:T+3,last:T})},T);E.run("drill({deck:DECK.t1})");
  assert.match(card(E),/Nothing is due here today\.<\/p><p>Turn off Due today to practice anyway\.<\/p>/);
  const O=app({t1:deck("t1",{due:T+3,last:T})},T+4);O.run("drill({deck:DECK.t1})");
  assert.match(card(O),/Spacing works best when cards rest\. Come back tomorrow, or turn off Due today/);
  const M=app({},T);M.run("drill({mixed:true})");
  assert.match(card(M),/<p>Go back to all sections and open one to practice anyway\.<\/p>/);
});

test("after I passed on exam day, home stays quiet for the day",()=>{
  const A=app({t1:deck("t1",{}),t2:deck("t2",{})},T);A.run("home();$('howWent').onclick();$('passYes').onclick();location.hash='';home()");
  const h=html(A);
  assert.equal(A.run("EXAM.day"),null);
  assert.match(h,/<b>You passed<\/b>/);
  assert.doesNotMatch(h,/questions for today|due today|review all|tomorrow|Exam day|[Ww]arm-up/);
  assert.match(h,/>Quick 20</);assert.ok(!A.run("quickSet().warm"));
  assert.equal(A.run("badgeCount()"),0);
  /* A pass recorded for an earlier day leaves home as it was. */
  const P=app({t1:deck("t1",{}),t2:deck("t2",{})},null,{"hamdrill:passed":JSON.stringify({day:T-1})});P.run("home()");
  assert.match(html(P),/questions for today/);
});

test("not this time on exam day clears the date and home goes back to ordinary",()=>{
  const A=app({t1:deck("t1",{due:T+1,last:T})},T);A.run("home();$('howWent').onclick();$('passNo').onclick()");
  assert.equal(A.run("EXAM.day"),null);
  assert.match(html(A),/That's a hard day/);assert.match(html(A),/will be back tomorrow/);
});

test("the eve leads with the exam: no due count, no pile size, no pace line",()=>{
  const due=()=>({t1:deck("t1",{}),t2:deck("t2",{})});
  const B=app(due(),T+2);B.run("home()");
  assert.match(html(B),/questions for today/);assert.match(html(B),/won't reach them all/);assert.match(html(B),/review all \d+/);
  const E=app(due(),T+1);E.run("home()");const h=html(E);
  assert.match(h,/<div class="today word"><b>Exam tomorrow<\/b><\/div>/);
  assert.doesNotMatch(h,/questions for today|due today|review all|won't reach them all/);
  assert.match(h,/Or <a href="#due">review everything due<\/a>\./);
  assert.match(h,/class="due quiet"/);assert.match(h,/>Quick 20</);assert.match(h,/class="wl"/);
});

test("saying how the exam went fills the exam day's dot, passed or not",()=>{
  const A=app({t1:deck("t1",{due:T+3})},T);A.run("home()");
  assert.ok(!A.run("todayMet()"));
  A.run("$('howWent').onclick();$('passNo').onclick()");
  assert.ok(A.run("todayMet()"));
  const P=app({},T-2);P.run("home();$('passYes').onclick()");
  assert.ok(P.run(`dayMet(DAYS[${T-2}])`));assert.ok(!P.run("todayMet()"));
  /* "I passed" with no date set names no day, so it fills none. */
  const N=app({});N.run("markPassed()");assert.ok(!N.run("todayMet()"));
});

test("on exam day the estimate drops Most to gain and a miss is plain",()=>{
  const seen=()=>Object.fromEntries(Object.keys(IDS).filter(k=>/^t\d/.test(k)).slice(0,4).map(k=>[k,deck(k,{due:T+3})]));
  const B=app(seen(),T+3);B.run("home()");assert.match(html(B),/Likely <b>[^<]+<\/b>; 26 passes\. Most to gain:/);
  const A=app(seen(),T);A.run("home()");
  assert.match(html(A),/Likely <b>[^<]+<\/b>; 26 passes\. <button/);assert.doesNotMatch(html(A),/Most to gain/);
  assert.equal(A.run("missText(true)"),"Not quite.");
  assert.equal(B.run("missText(true)"),"Good God, Lemon!");
});
