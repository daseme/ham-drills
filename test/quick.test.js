/* The quick set: 20 questions a sitting, the reviews that lose most by waiting first, new questions after; home leads
   with it once more is due than one sitting holds, and the full review stays one link away. */
"use strict";
const {test}=require("node:test");
const assert=require("node:assert/strict");
const {load}=require("./harness");

const T=load().run("dayNum()");
const IDS=load().run("Object.fromEntries(POOL.map(d=>[d.id,d.Q.map(q=>q[0])]))");
const ALL=Object.values(IDS).reduce((a,x)=>a+x.length,0);
const rec=(o={})=>({lv:1,due:T,last:T-1,fail:null,n:1,w:0,...o});
const deck=(id,o,n=IDS[id].length)=>Object.fromEntries(IDS[id].slice(0,n).map(k=>[k,rec(o)]));
const app=(decks,extra={})=>load({storage:{...Object.fromEntries(Object.entries(decks).map(([d,r])=>["hamdrill:srs:"+d,JSON.stringify(r)])),...extra}});
const html=a=>a.run("$('app').innerHTML"),card=a=>a.run(`$("card").innerHTML`),line=a=>a.run(`$("srsline").textContent`);
const ids=a=>a.run("(s=>s.reviews.concat(s.fresh).map(x=>x.q[0]))(quickSet())");
const pos=a=>a.run(`$("pos").textContent`);
const answer=(a,ok)=>a.run(`(()=>{const id=$("card").innerHTML.match(/class="qid">([^<]+)</)[1];const q=POOL.flatMap(d=>d.Q).find(q=>q[0]===id);[...$("ans").children].find(b=>(+b.dataset.oi===q[3])===${ok}).onclick()})();0`);
const finish=a=>{for(let k=0;k<200&&!card(a).includes('class="end"');k++){
  if(card(a).includes('id="go"')){a.run(`$("go").onclick();0`);continue}
  a.run(`(()=>{const id=$("card").innerHTML.match(/class="qid">([^<]+)</)[1];const q=POOL.flatMap(d=>d.Q).find(q=>q[0]===id);[...$("ans").children].find(b=>+b.dataset.oi===q[3]).onclick();$("next").onclick()})();0`)}
  return card(a)};

test("the set is 20: missed cards first, then the lowest level, then the longest overdue",()=>{
  const r=deck("t1",{lv:2,due:T});
  const [a,b,c,d]=IDS.t1.slice(40,44);
  r[a]=rec({lv:2,due:T-6});r[b]=rec({lv:1,due:T});r[c]=rec({lv:0,due:T-1,fail:T-1,w:1,n:2});r[d]=rec({lv:0,due:T,fail:T-3,w:1,n:2});
  const A=app({t1:r});
  assert.equal(A.run("quickSet().size"),20);
  assert.deepEqual(ids(A).slice(0,4),[c,d,b,a],"missed, then level 0, then level 1, then the most overdue of the rest");
  assert.equal(A.run("quickSet().fresh.length"),0,"more than 20 due: all reviews, no new questions");
  assert.equal(A.run("quickSet(5).size"),5);
});

test("with fewer than 20 due it tops up with new questions, in teaching order, from the first section that has any; then with cards not due, weakest first",()=>{
  const A=app({t1:deck("t1",{},6)});
  const s=A.run("(s=>({r:s.reviews.length,f:s.fresh.map(x=>x.q[0])}))(quickSet())");
  assert.equal(s.r,6);assert.equal(s.f.length,14);
  assert.deepEqual(s.f,A.run("freshIn(DECK.t1).map(q=>q[0])").slice(0,14));
  assert.ok(s.f.every(k=>IDS.t1.includes(k)&&!IDS.t1.slice(0,6).includes(k)));
  /* Cards resting until tomorrow are neither reviews nor new. */
  const B=app({t1:deck("t1",{due:T+1})});
  assert.equal(B.run("quickSet().reviews.length"),0);
  assert.ok(B.run("quickSet().fresh.every(x=>x.d.id==='t2')"));
  assert.equal(load().run("quickSet().fresh.length"),20,"day one: 20 new questions");
  const done=Object.fromEntries(Object.keys(IDS).map(d=>[d,deck(d,{due:T+1})]));
  /* Everything met and resting: still a set, the lowest level first, cards answered today last. */
  const [a,b,c]=IDS.t3.slice(0,3);
  done.t3[a]=rec({lv:3,due:T+9});done.t3[b]=rec({lv:0,due:T+1,last:T});done.t3[c]=rec({lv:2,due:T+5});
  for(const k of IDS.t1.slice(0,4))done.t1[k].due=T;
  const D=app(done),s2=D.run("(s=>({r:s.reviews.length,f:s.fresh.length,e:s.extra.map(x=>x.q[0]),size:s.size}))(quickSet())");
  assert.equal(s2.size,20);assert.equal(s2.r,4);assert.equal(s2.f,0);assert.equal(s2.e.length,16);
  assert.ok(s2.e.includes(IDS.t1[4])&&!s2.e.includes(a)&&!s2.e.includes(b)&&!s2.e.includes(c),"level 1 cards go before level 2 and 3, and before one answered today");
  D.run("drill({quick:20})");assert.equal(pos(D),"1/20");
  finish(D);assert.match(card(D),/id="again">Another set</);
});

test("home leads with the set, not the pile, once more is due than one sitting holds",()=>{
  const A=app({t1:deck("t1"),t2:deck("t2",{},10)}),due=IDS.t1.length+10;
  A.run("home()");const h=html(A);
  assert.match(h,/<div class="today"><b>20<\/b><span>questions for today<\/span><\/div>/);
  assert.match(h,new RegExp(`<p class="reach">${due} of ${ALL} seen\\.`));
  assert.match(h,/data-go="quick">Quick 20<\/button>/);
  assert.match(h,new RegExp(`Or <a href="#due">review all ${due}</a>\\.`));
  assert.ok(!h.includes(`<b>${due}</b>`),"the pile is not the headline");
});

test("with 20 or fewer due, home keeps its count; the button is always the set",()=>{
  const A=app({t1:deck("t1",{},5)});A.run("home()");
  assert.match(html(A),/<div class="today"><b>5<\/b><span>questions due today<\/span><\/div>/);
  assert.match(html(A),/data-go="quick">Quick 20<\/button>/);
  assert.ok(!html(A).includes("review all"));
  const seen=Object.fromEntries(Object.keys(IDS).map(d=>[d,deck(d,{due:T+1})]));
  for(const k of IDS.t1.slice(0,5))seen.t1[k].due=T;
  const B=app(seen);B.run("home()");
  assert.match(html(B),/data-go="quick">Quick 20<\/button>/);
  const R=app(Object.fromEntries(Object.keys(IDS).map(d=>[d,deck(d,{due:T+1})])));R.run("home()");
  assert.match(html(R),/data-go="quick">Quick 20<\/button>/,"nothing due, nothing new: still the set");
  const N=load();N.run("home()");
  assert.match(html(N),/data-go="quick">Quick 20<\/button>/,"day one: the set");
});

test("the set shows one counter and nothing else, and ends plainly before it offers more",()=>{
  const A=app({t1:deck("t1"),t2:deck("t2",{},10)}),due=IDS.t1.length+10;
  A.run("location.hash='#quick';route()");
  assert.match(html(A),/<h1>Quick 20<\/h1>/);
  assert.ok(!html(A).includes('class="sub"'),"no subtitle");
  assert.match(html(A),/id="srsline" hidden/);
  assert.equal(line(A),"");assert.equal(pos(A),"1/20");
  answer(A,true);
  assert.equal(pos(A),"1/20");assert.equal(A.run(`$("score").textContent`),"","no score");
  A.run(`$("next").onclick();0`);
  assert.equal(pos(A),"2/20");
  const end=finish(A);
  assert.equal(pos(A),"20/20");
  assert.ok(!/\d/.test(end.replace(/<[^>]+>/g,"")),"no numbers on the end screen");
  assert.match(end,/<h2>Done<\/h2>/);
  assert.match(end,/<button class="btn" id="home">Done for today<\/button><button class="btn ghost" id="again">Another set<\/button>/);
  A.run(`$("again").onclick();0`);
  assert.equal(pos(A),"1/20");
  A.run("home()");
  assert.match(html(A),/<div class="today"><b>20<\/b><span>more, if you want them<\/span><\/div>/);
  assert.match(html(A),new RegExp(`<p class="reach">Today's in\\. ${due} of ${ALL} seen\\.`));
});

test("a set of new questions shows each topic's basics first, and a miss does not come back",()=>{
  const A=load();A.run("drill({quick:20})");
  assert.match(card(A),/<p class="topic">Basics<\/p>/);
  assert.ok(!card(A).includes("Covers the next"));
  A.run(`$("go").onclick();0`);
  const first=card(A).match(/class="qid">([^<]+)</)[1];
  A.run(`(()=>{const q=DECK.t1.Q.find(q=>q[0]===${JSON.stringify(first)});[...$("ans").children].find(b=>+b.dataset.oi!==q[3]).onclick();$("next").onclick()})();0`);
  assert.equal(pos(A),"2/20");
  assert.deepEqual(A.run(`(r=>[r.lv,r.due-dayNum(),r.w])(srsOf("t1")[${JSON.stringify(first)}])`),[0,1,1],"the miss is recorded, and waits for tomorrow");
  finish(A);
  assert.equal(A.run("poolDue()"),0,"the set leaves nothing due today");
  A.run("home()");
  assert.match(html(A),/<p class="reach">That's all for today\. [^<]*<\/p>\s*<div class="actions">.*?<\/div>\s*<p class="reach tom">20 will be back tomorrow\.<\/p>/s,"tomorrow's count is a small line under the buttons");
  assert.ok(!html(A).includes('class="today"'),"no big number");
  assert.ok(!html(A).includes("due today"));
  assert.equal(pos(A),"20/20","20 questions, no repeats");
});

test("the icon badge never carries more than a set",()=>{
  assert.equal(app({t1:deck("t1")}).run("badgeCount()"),20);
  assert.equal(app({t1:deck("t1",{},7)}).run("badgeCount()"),7);
  assert.equal(app({t1:deck("t1",{due:T+1})}).run("badgeCount()"),20,"tomorrow's count is capped too");
});

test("with an exam date, home says so once when 20 a day cannot reach every new question",()=>{
  const few=IDS.t1.length;
  const A=app({t1:deck("t1",{due:T+1})},{"hamdrill:examDay":String(T+5),"hamdrill:prefs":JSON.stringify({showDate:true})});A.run("home()");
  assert.match(html(A),new RegExp(`${ALL-few} questions are still new, and 20 a day won't reach them all in time\\. Take a second set on some days\\.`));
  const B=app({t1:deck("t1",{due:T+1})},{"hamdrill:examDay":String(T+60)});B.run("home()");
  assert.ok(!html(B).includes("won't reach them all"));
  const C=app({t1:deck("t1",{due:T+1})});C.run("home()");
  assert.ok(!html(C).includes("won't reach them all"),"no date, no pace line");
});

test("Quick 10 sits beside Quick 20: the same pick cut at 10, and another set is another 10",()=>{
  const A=app({t1:deck("t1"),t2:deck("t2",{},10)});A.run("home()");
  assert.match(html(A),/data-go="quick">Quick 20<\/button><button class="btn ghost" data-go="quick10">Quick 10<\/button>/);
  const top=ids(A).slice(0,10);
  A.run("location.hash='#quick10';route()");
  assert.match(html(A),/<h1>Quick 10<\/h1>/);assert.equal(pos(A),"1/10");
  assert.deepEqual(A.run("(s=>s.reviews.map(x=>x.q[0]))(quickSet(SHORT))"),top);
  const end=finish(A);
  assert.equal(pos(A),"10/10");assert.match(end,/id="again">Another set</);
  A.run(`$("again").onclick();0`);
  assert.equal(pos(A),"1/10");
  const N=load();N.run("home()");
  assert.match(html(N),/data-go="quick10">Quick 10<\/button>/,"day one too");
  const B=app({...Object.fromEntries(Object.keys(IDS).map(d=>[d,{}])),t1:deck("t1",{},5)});B.run("home()");
  assert.match(html(B),/data-go="quick10"/);
});

test("the set taken last leads home: its button first, and the headline, the badge and the pace line at its size",()=>{
  const A=app({t1:deck("t1",{},15)});A.run("home()");
  assert.match(html(A),/<b>15<\/b><span>questions due today<\/span>/);
  assert.match(html(A),/data-go="quick">Quick 20<\/button><button class="btn ghost" data-go="quick10">Quick 10<\/button>/);
  A.run("location.hash='#quick10';route();home()");
  assert.match(html(A),/<div class="today"><b>10<\/b><span>questions for today<\/span><\/div>/);
  assert.match(html(A),/<button class="btn" data-go="quick10">Quick 10<\/button><button class="btn ghost" data-go="quick">Quick 20<\/button>/);
  assert.match(html(A),/Or <a href="#due">review all 15<\/a>\./);
  assert.equal(A.run("badgeCount()"),10);
  assert.equal(A.run(`localStorage.getItem("hamdrill:set")`),"10","it is kept");
  A.run("location.hash='#quick';route();home()");
  assert.match(html(A),/<button class="btn" data-go="quick">Quick 20<\/button>/,"and a Quick 20 takes the lead back");
  const few=IDS.t1.length;
  const P=app({t1:deck("t1",{due:T+1})},{"hamdrill:set":"10","hamdrill:examDay":String(T+5),"hamdrill:prefs":JSON.stringify({showDate:true})});P.run("home()");
  assert.match(html(P),new RegExp(`${ALL-few} questions are still new, and 10 a day won't reach them all in time\\.`));
});

test("section rows carry quiet due counts once more is due than the learner's set holds",()=>{
  const A=app({t1:deck("t1"),t2:deck("t2",{},10)});A.run("home()");
  assert.match(html(A),new RegExp(`<span class="due quiet">${IDS.t1.length}<small>due</small></span>`));
  assert.match(html(A),/<span class="due zero">/);
  const B=app({t1:deck("t1",{},5)});B.run("home()");
  assert.match(html(B),/<span class="due">5<small>due<\/small><\/span>/);
  assert.ok(!html(B).includes("due quiet"));
});

test("home says Today's in whenever the day is met, whatever is still due",()=>{
  const A=app({t1:deck("t1",{},12)});A.run("home()");
  assert.ok(!html(A).includes("Today's in"));
  A.run("drill({quick:10})");finish(A);A.run("home()");
  assert.equal(A.run("todayMet()"),true);
  assert.match(html(A),/<div class="today"><b>2<\/b><span>questions due today<\/span><\/div>\s*<p class="reach">Today's in\. /);
});

test("with more due than the set holds, a quarter of it is the cards unseen the longest, whatever their level",()=>{
  const r=deck("t1",{lv:1,due:T,last:T-1},40);
  const old=IDS.t1.slice(30,36);
  old.forEach((k,j)=>r[k]=rec({lv:4,due:T-1,last:T-40+j,n:5}));
  const A=app({t1:r});
  const got=ids(A);
  assert.equal(got.length,20);
  assert.deepEqual(got.slice(15),old.slice(0,5),"the five seen longest ago, oldest first");
  assert.ok(got.slice(0,15).every(k=>!old.includes(k)),"the rest is still the weakest");
  assert.deepEqual(A.run("quickSet(10).reviews.map(x=>x.q[0])").slice(7),old.slice(0,3),"3 of 10");
  /* No more due than the set holds: everything due is in it anyway. */
  const few=deck("t1",{lv:1,due:T,last:T-1},12);
  assert.equal(app({t1:few}).run("quickSet().reviews.length"),12);
});
