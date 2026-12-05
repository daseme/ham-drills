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

test("with fewer than 20 due it tops up with new questions, in teaching order, from the first section that has any",()=>{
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
  assert.equal(app(done).run("quickSet().size"),0);
});

test("home leads with the set, not the pile, once more is due than one sitting holds",()=>{
  const A=app({t1:deck("t1"),t2:deck("t2",{},10)}),due=IDS.t1.length+10;
  A.run("home()");const h=html(A);
  assert.match(h,/<div class="today"><b>20<\/b><span>questions for today<\/span><\/div>/);
  assert.match(h,new RegExp(`<p class="reach">${due} are due in all; the rest will wait\\. ${due} of ${ALL} seen\\.`));
  assert.match(h,/data-go="quick">Quick 20<\/button>/);
  assert.match(h,new RegExp(`Or <a href="#due">review all ${due}</a>\\.`));
  assert.ok(!h.includes(`<b>${due}</b>`),"the pile is not the headline");
});

test("with 20 or fewer due, home keeps its count; the button is the set when new questions fill it",()=>{
  const A=app({t1:deck("t1",{},5)});A.run("home()");
  assert.match(html(A),/<div class="today"><b>5<\/b><span>questions due today<\/span><\/div>/);
  assert.match(html(A),/data-go="quick">Quick 20<\/button>/);
  assert.ok(!html(A).includes("review all"));
  const seen=Object.fromEntries(Object.keys(IDS).map(d=>[d,deck(d,{due:T+1})]));
  for(const k of IDS.t1.slice(0,5))seen.t1[k].due=T;
  const B=app(seen);B.run("home()");
  assert.match(html(B),/data-go="quick">Review all 5 due questions<\/button>/,"nothing new to add: it says what it is");
});

test("the set runs as a drill and ends the day before it offers more",()=>{
  const A=app({t1:deck("t1"),t2:deck("t2",{},10)}),due=IDS.t1.length+10;
  A.run("location.hash='#quick';route()");
  assert.match(html(A),/<h1>Quick 20<\/h1><p class="sub">The reviews that matter most today, missed ones first\.<\/p>/);
  assert.equal(line(A),"20 in this set, 20 still to get right.");
  const end=finish(A);
  assert.equal(line(A),"20 in this set, all answered right.");
  assert.match(end,/<p class="win">Today's in\./);
  assert.match(end,new RegExp(`<p>${due-20} more are due, and they will keep\\. A card that waits a day loses little\\.</p>`));
  assert.match(end,/<button class="btn" id="home">Done for today<\/button><button class="btn ghost" id="again">Another 20<\/button>/);
  assert.ok(end.indexOf("Today's in")<end.indexOf("more are due"),"the day closes first");
  A.run(`$("again").onclick();0`);
  assert.equal(line(A),"20 in this set, 20 still to get right.");
  A.run("home()");
  assert.match(html(A),/<div class="today"><b>20<\/b><span>more, if you want them<\/span><\/div>/);
  assert.match(html(A),new RegExp(`Today's in\\. ${due-20} are due in all; the rest will wait\\.`));
});

test("a set of new questions shows each topic's basics first, and a miss comes back",()=>{
  const A=load();A.run("drill({quick:true})");
  assert.match(html(A),/<p class="sub">New questions, each topic's basics first\.<\/p>/);
  assert.match(card(A),/<p class="topic">Basics<\/p>/);
  A.run(`$("go").onclick();0`);
  const first=card(A).match(/class="qid">([^<]+)</)[1];
  A.run(`(()=>{const q=DECK.t1.Q.find(q=>q[0]===${JSON.stringify(first)});[...$("ans").children].find(b=>+b.dataset.oi!==q[3]).onclick();$("next").onclick()})();0`);
  assert.equal(A.run(`$("pos").textContent`),"Question 2 of 21, including 1 repeat");
  assert.equal(line(A),"20 in this set, 20 still to get right.");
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
