/* Moving on: a section drill names another section once its own cards are all seen and resting, or after a pass over
   cards that were not due. A suggestion at a stopping point, never in the middle of a drill. */
"use strict";
const {test}=require("node:test");
const assert=require("node:assert/strict");
const {load}=require("./harness");

const T=load().run("dayNum()");
const IDS=load().run("Object.fromEntries(POOL.map(d=>[d.id,d.Q.map(q=>q[0])]))");
const seen=(deck,o={})=>Object.fromEntries(IDS[deck].map(id=>[id,{lv:1,due:T+1,last:T-1,fail:null,n:1,w:0,...o}]));
const app=decks=>load({storage:Object.fromEntries(Object.entries(decks).map(([d,r])=>["hamdrill:srs:"+d,JSON.stringify(r)]))});
const card=a=>a.run(`$("card").innerHTML`);
/* Answer the card on show correctly and step on, through any basics card, until the end screen. */
const finish=a=>{for(let k=0;k<400&&!card(a).includes('class="end"');k++){
  if(card(a).includes('id="go"')){a.run(`$("go").onclick();0`);continue}
  a.run(`(()=>{const id=$("card").innerHTML.match(/class="qid">([^<]+)</)[1];const q=DECKS.flatMap(d=>d.Q||[]).find(q=>q[0]===id);[...$("ans").children].find(b=>+b.dataset.oi===q[3]).onclick();$("next").onclick()})();0`)}
  return card(a)};

test("moveOn names the first other section with questions not yet met, then the day's reviews, then nothing",()=>{
  const a=app({t1:seen("t1")});
  assert.deepEqual(a.run("moveOn(DECK.t1)"),{go:"t2",label:"Start T2: Operating procedures",line:`T2 has ${IDS.t2.length} questions you haven't met.`});
  assert.equal(a.run("moveOn(DECK.t2).go"),"t2"===a.run("POOL[1].id")?"t3":"t2","never the section it is asked about");
  const part=app({t1:seen("t1"),t2:{[IDS.t2[0]]:seen("t2")[IDS.t2[0]]}});
  assert.match(part.run("moveOn(DECK.t1).label"),/^Keep going with T2/);
  const all=Object.fromEntries(Object.keys(IDS).map(d=>[d,seen(d)]));
  assert.equal(app(all).run("moveOn(DECK.t1)"),null,"everything seen, nothing due");
  all.t3=seen("t3",{due:T});
  assert.deepEqual(app(all).run("moveOn(DECK.t1)"),{go:"due",label:`Review all ${IDS.t3.length} due questions`,line:`Other sections have ${IDS.t3.length} due today.`});
});

test("a section with nothing due points at the next one",()=>{
  const a=app({t1:seen("t1")});a.run("drill({deck:DECK.t1})");
  assert.match(card(a),/Nothing is due here today\./);
  assert.match(card(a),/<p class="nudge">T2 has \d+ questions you haven't met\.<\/p>/);
  assert.match(card(a),/id="moveOn">Start T2: Operating procedures</);
});

test("the last due card of a fully seen section ends with the suggestion",()=>{
  const r=seen("t1");r[IDS.t1[0]].due=T;
  const a=app({t1:r});a.run("drill({deck:DECK.t1})");
  const end=finish(a);
  assert.match(end,/Every T1 question has been seen and now waits for its review day\. T2 has \d+ questions you haven't met\./);
  assert.match(end,/id="moveOn">Start T2/);
  assert.match(end,/class="btn ghost" id="home"/,"the way home steps back");
});

test("no suggestion in a mixed drill, a list drill or a primer drill",()=>{
  const r=seen("t1",{w:3,n:4,fail:T-5});r[IDS.t1[0]].due=T;
  const m=app({t1:r});m.run("drill({mixed:true})");
  assert.ok(!finish(m).includes('id="moveOn"'),"mixed");
  const l=app({t1:r});l.run("drill({cards:hardCards().slice(0,2),title:'Hardest',sub:''})");
  assert.ok(!finish(l).includes('id="moveOn"'),"list");
  const p=app({t1:seen("t1")});p.run("drill({deck:DECK.t1,primer:Object.keys(DECK.t1.P)[0]})");
  assert.ok(!finish(p).includes('id="moveOn"'),"primer");
});

test("a pass over cards that were not due ends with the suggestion",()=>{
  const a=app({t1:seen("t1")});
  a.run("drill({deck:DECK.t1})");a.run(`$("dueOnly").checked=false;$("dueOnly").onchange();0`);
  const end=finish(a);
  assert.match(end,/Questions that aren't due gain little from another pass today\. T2 has \d+ questions you haven't met\./);
  assert.match(end,/id="again"/,"starting over is still theirs to choose");
});
