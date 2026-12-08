/* Moving to hamlearn.org: the old address offers to carry progress across in a link, and the new one asks before
   merging it in. Settings travel in the backup too, to a device that has none of its own. */
"use strict";
const {test}=require("node:test");
const assert=require("node:assert/strict");
const {load}=require("./harness");

const OLD="daseme.github.io";
/* A learner at the old address: the demo's sample progress, stored as their own, plus a hook with an accent. */
function learner(exam="technician",extra={}){
  const demo=load({search:"?demo"}),storage={};
  for(const k of demo.keys())if(k.startsWith("hamdemo:")&&k!=="hamdemo:seeded")storage["hamdrill:"+k.slice(8)]=demo.run(`localStorage.getItem(${JSON.stringify(k)})`);
  storage["hamdrill:hooks"]=JSON.stringify({T1A01:"Café: onze bandes"});
  return {...storage,...extra};
}
const stored=a=>Object.fromEntries(a.keys().sort().map(k=>[k,a.run(`JSON.parse(localStorage.getItem(${JSON.stringify(k)}))`)]));
const click=(a,id)=>a.run(`$(${JSON.stringify(id)}).onclick();0`);
const homeHtml=a=>a.run(`$("app").innerHTML`);

test("the offer shows only at the old address, and only while the move is open",()=>{
  const s=learner();
  const shut=load({storage:s,host:OLD});shut.run("MOVE.open=false;home();0");
  assert.ok(!homeHtml(shut).includes("hamlearn.org"));
  assert.ok(homeHtml(load({storage:s,host:OLD})).includes("Move my progress to hamlearn.org"));
  const trial=load({storage:s,host:OLD,search:"?move"});trial.run("MOVE.open=false;home();0");
  assert.ok(homeHtml(trial).includes("Move my progress to hamlearn.org"));
  const a=load({storage:s,host:OLD});a.run("MOVE.open=true;home();0");
  assert.ok(homeHtml(a).includes("Move my progress to hamlearn.org"));
  const b=load({storage:s,host:"hamlearn.org"});b.run("MOVE.open=true;home();0");
  assert.ok(!homeHtml(b).includes("Move my progress"));
  const c=load({host:OLD});c.run("MOVE.open=true;home();0");
  assert.ok(homeHtml(c).includes('new address: <a href="https://hamlearn.org/technician/">hamlearn.org</a>'));
  assert.ok(!homeHtml(c).includes("Move my progress"));
});

test("the move carries everything to an empty new address, once the learner says yes",()=>{
  const a=load({storage:learner(),host:OLD,search:"?move"});
  a.run(`toast=()=>{};0`);
  const before=stored(a);
  click(a,"moveGo");
  const url=a.run("location.href");
  assert.match(url,/^https:\/\/hamlearn\.org\/technician\/#move=[\w-]+$/);
  assert.equal(a.run(`get("moved",null)`),a.run("dayNum()"));
  assert.ok(homeHtml((a.run("home()"),a)).includes("move those too"));

  const b=load({host:"hamlearn.org",hash:url.slice(url.indexOf("#"))});
  b.run(`toast=m=>{globalThis.LAST=m};0`);
  assert.ok(homeHtml(b).includes("Bring your progress here?"));
  assert.deepEqual(b.run(`DECKS.filter(d=>stats(d).seen).length`),0,"nothing is merged before the learner answers");
  click(b,"moveYes");
  assert.match(b.run("globalThis.LAST"),/^Brought over progress for \d+ sections\.$/);
  assert.ok(!homeHtml(b).includes("Bring your progress here?"));
  const after=stored(b);
  for(const k of Object.keys(before).filter(k=>!/:(moved|badges|prefs)$/.test(k)))assert.deepEqual(after[k],before[k],k);
  /* The stored settings are written out in full on arrival; what the app reads from them is the same. */
  assert.deepEqual(b.run("keptPrefs()"),a.run("keptPrefs()"));
  for(const id in before["hamdrill:badges"])assert.deepEqual(after["hamdrill:badges"][id],before["hamdrill:badges"][id],id);
  assert.equal(after["hamdrill:hooks"].T1A01,"Café: onze bandes");
});

test("saying no brings nothing over",()=>{
  const a=load({storage:learner(),host:OLD,search:"?move"});
  const url=a.run("moveUrl()");
  const b=load({hash:url.slice(url.indexOf("#"))});
  b.run(`toast=()=>{};0`);
  click(b,"moveNo");
  assert.equal(b.run(`DECKS.filter(d=>stats(d).seen).length`),0);
  assert.ok(!homeHtml(b).includes("Bring your progress here?"));
});

test("a move onto progress made at the new address keeps the more recent answer for each card",()=>{
  const a=load({storage:learner(),host:OLD,search:"?move"});
  const rec=a.run(`srsOf("t1").T1A01`),url=a.run("moveUrl()");
  /* More recent means answered on a later day: T1A01 was answered here after the move link was made, T1A02 long before. */
  const today=a.run("dayNum()"),newer={...rec,lv:0,last:today,due:today+1},older={...a.run(`srsOf("t1").T1A02`),lv:0,last:1};
  const b=load({hash:url.slice(url.indexOf("#")),storage:{"hamdrill:srs:t1":JSON.stringify({T1A01:newer,T1A02:older})}});
  b.run(`toast=()=>{};0`);
  assert.ok(homeHtml(b).includes("merged with what is already here"));
  click(b,"moveYes");
  assert.deepEqual(b.run(`srsOf("t1").T1A01`),newer);
  assert.deepEqual(b.run(`srsOf("t1").T1A02`),a.run(`srsOf("t1").T1A02`));
});

test("a damaged link, another exam's link and the demo's sample are not offered",()=>{
  const a=load({storage:learner(),host:OLD,search:"?move"});
  const good=a.run("moveUrl()"),hash=good.slice(good.indexOf("#"));
  for(const h of [hash.slice(0,200),"#move=","#move=abc","#move="+a.run(`pack(JSON.stringify({...exportData(),sample:true}))`)])
    assert.equal(load({hash:h}).run("ARRIVING"),null,h.slice(0,30));
  assert.equal(load({exam:"general",hash}).run("ARRIVING"),null);
  assert.equal(load({search:"?demo",hash}).run("ARRIVING"),null);
});

test("a backup's settings go to a device with none of its own, and never replace ones it has",async()=>{
  const a=load({storage:{"hamdrill:prefs":JSON.stringify({showEst:false,showDate:true,haveFRN:true}),"hamdrill:set":"10"}});
  const d=a.run("exportData()");
  assert.deepEqual(d.prefs,{showEst:false,showDate:true,haveFRN:true});assert.equal(d.set,10);
  const b=load();b.run(`importData(${JSON.stringify(d)})`);
  assert.deepEqual(b.run(`get("prefs",null)`),d.prefs);assert.equal(b.run("MYSET"),10);
  const c=load({storage:{"hamdrill:prefs":JSON.stringify({showEst:true}),"hamdrill:set":"20"}});c.run(`importData(${JSON.stringify(d)})`);
  assert.equal(c.run("prefs.showEst"),true);assert.equal(c.run("MYSET"),20);
  const e=load();e.run(`importData(${JSON.stringify({...d,prefs:{showEst:"no",evil:true},set:7})})`);
  assert.equal(e.run("prefs.showEst"),true);assert.equal(e.run("prefs.evil"),undefined);assert.equal(e.run("MYSET"),20);
});

test("General's backup carries the Ohm's law page's record",()=>{
  const ohms={stats:{ohmV:{right:3,total:4,recent:[1,1,0,1]}},slips:2};
  const a=load({exam:"general",storage:{"hamgeneral:ohms":JSON.stringify(ohms)}});
  const d=a.run("exportData()");assert.deepEqual(d.ohms,ohms);
  const b=load({exam:"general"});b.run(`importData(${JSON.stringify(d)})`);
  assert.deepEqual(b.run(`JSON.parse(localStorage.getItem("hamgeneral:ohms"))`),ohms);
  assert.ok(!("ohms" in load({exam:"general"}).run("exportData()")));
});

/* ---------- one move for both exams ---------- */
const G1={lv:2,due:20795,last:20790,fail:null,n:3,w:0,ts:1795000000000};
const generalToo={"hamgeneral:srs:g1":JSON.stringify({G1A01:G1,NOPE:G1,G1A02:{lv:"bad"}}),"hamgeneral:hooks":JSON.stringify({G1A01:"my general hook"}),"hamgeneral:set":"10","hamgeneral:ohms":JSON.stringify({stats:{ohmV:{right:1,total:1,recent:[1]}},slips:0})};

test("each exam's others match the other exams' own settings",()=>{
  const all=["technician","general","extra"],own=Object.fromEntries(all.map(e=>[e,load({exam:e}).run("({id:C.id,ns:C.ns,app:C.exportApp,name:C.shortName})")]));
  for(const a of all)assert.deepEqual(load({exam:a}).run("C.others"),all.filter(b=>b!==a).map(b=>own[b]),a);
});

test("one move carries the other exam's progress, which its own drills take in when next opened",()=>{
  const a=load({storage:learner("technician",generalToo),host:OLD});
  a.run(`toast=()=>{};0`);
  assert.ok(homeHtml(a).includes("Your General progress goes with it."));
  click(a,"moveGo");
  const url=a.run("location.href"),hash=url.slice(url.indexOf("#")),t=a.run("dayNum()");
  assert.equal(a.run(`JSON.parse(localStorage.getItem("hamgeneral:moved"))`),t,"the General drills at the old address know too");

  /* The new address: one browser storage, shared by both exams' apps. */
  const b=load({host:"hamlearn.org",hash});
  b.run(`toast=()=>{};0`);
  assert.ok(homeHtml(b).includes("Your General progress comes too"));
  assert.equal(b.run(`localStorage.getItem("hammove:general")`),null,"nothing is left waiting before the learner answers");
  click(b,"moveYes");
  const waiting=b.run(`localStorage.getItem("hammove:general")`);
  assert.ok(waiting);
  assert.ok(!b.keys().some(k=>k.startsWith("hamgeneral:")),"Technician's app writes nothing under General's name");

  const g=load({exam:"general",host:"hamlearn.org",storage:{"hammove:general":waiting}});
  assert.deepEqual(g.run(`srsOf("g1")`),{G1A01:G1},"good records only");
  assert.equal(g.run("HOOKS.G1A01"),"my general hook");
  assert.equal(g.run("MYSET"),10);
  assert.deepEqual(g.run(`get("ohms",null)`),{stats:{ohmV:{right:1,total:1,recent:[1]}},slips:0});
  assert.equal(g.run(`localStorage.getItem("hammove:general")`),null,"taken once");
});

test("a learner of one exam moves nothing extra, and saying no leaves nothing waiting",()=>{
  const a=load({storage:learner(),host:OLD});
  assert.ok(!homeHtml(a).includes("goes with it"));
  assert.ok(!("also" in JSON.parse(Buffer.from(a.run("moveUrl()").split("#move=")[1],"base64url").toString())));
  const two=load({storage:learner("technician",generalToo),host:OLD}),url=two.run("moveUrl()");
  const b=load({hash:url.slice(url.indexOf("#"))});b.run(`toast=()=>{};0`);
  click(b,"moveNo");
  assert.equal(b.run(`localStorage.getItem("hammove:general")`),null);
});

test("a waiting backup that is damaged, or another exam's, is dropped without harm",()=>{
  for(const raw of ["not json",JSON.stringify({app:"hamdrill",decks:{t1:{}}}),JSON.stringify({app:"hamdrill-general"})]){
    const g=load({exam:"general",storage:{"hammove:general":raw}});
    assert.equal(g.run(`DECKS.filter(d=>stats(d).seen).length`),0);
    assert.equal(g.run(`localStorage.getItem("hammove:general")`),null)}
});

