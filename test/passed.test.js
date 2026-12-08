/* After the exam date: home asks whether the exam was passed; yes opens the celebration and is remembered. */
"use strict";
const {test}=require("node:test");
const assert=require("node:assert/strict");
const {load}=require("./harness");

const NOON=Date.UTC(2026,9,22,12);
const T=load({now:NOON}).run("dayNum()");
const at=(examDay,o={})=>load({now:NOON,storage:examDay==null?{}:{"hamdrill:examDay":String(examDay)},...o});
const html=a=>a.run("$('app').innerHTML");

test("home asks only once the exam date is behind",()=>{
  for(const [day,asked] of [[null,false],[T+5,false],[T,false],[T-1,true],[T-40,true]]){
    const a=at(day);a.run("home()");
    assert.equal(a.run("askPassed()"),asked,`exam day ${day==null?"unset":day-T}`);
    assert.equal(html(a).includes("Did you pass?"),asked);
    assert.equal(html(a).includes('id="passNo"'),asked);
  }
});

test("exam day itself wishes luck and asks only when told the exam is done",()=>{
  const a=at(T);a.run("home()");
  assert.match(html(a),/<div class="today word"><b>Exam day<\/b><span>Good luck\.<\/span><\/div>/);
  assert.ok(!html(a).includes("Did you pass?"));
  a.run("$('howWent').onclick()");
  assert.match(html(a),/Your exam is today\. <b>Did you pass\?<\/b>/);
  assert.match(html(a),/id="passNo"/);
  a.run("$('askClose').onclick()");
  assert.ok(!html(a).includes("Did you pass?"));
  assert.equal(a.run("EXAM.day"),T,"not yet: the date stands");
  a.run("$('howWent').onclick();$('passYes').onclick()");
  assert.deepEqual(a.run("get('passed')"),{day:T});
});

test("yes records the exam's day, clears the date and opens the celebration",()=>{
  const a=at(T-3);a.run("home();$('passYes').onclick()");
  assert.deepEqual(a.run("get('passed')"),{day:T-3});
  assert.equal(a.run("get('examDay',null)"),null);
  assert.equal(a.run("EXAM.day"),null);
  a.run("location.hash='#passed';route()");
  assert.match(html(a),/<h1>Congratulations!<\/h1>/);
  assert.match(html(a),/You passed the Technician exam\./);
  assert.match(html(a),/class="party"/);
  assert.match(html(a),/class="beacon"/);
  assert.equal((html(a).match(/class="bal"/g)||[]).length,7);
  a.run("location.hash='';home()");
  assert.ok(!html(a).includes("Did you pass?"),"not asked again");
  assert.match(html(a),/<b>You passed<\/b> the Technician exam/);
  assert.match(html(a),/href="#passed"/);
});

test("the celebration opens only for someone who passed",()=>{
  const a=at(T-3);a.run("location.hash='#passed';route()");
  assert.ok(!html(a).includes("Congratulations!"));
  assert.ok(html(a).includes("Did you pass?"),"home instead");
});

test("haven't taken it yet clears the date, keeps progress and offers a new date",()=>{
  const rec=JSON.stringify({T1A01:{lv:1,due:T+1,last:T-1,fail:null,n:1,w:0}});
  const a=at(T-2,{storage:{"hamdrill:examDay":String(T-2),"hamdrill:srs:t1":rec}});
  a.run("home();$('passLater').onclick()");
  assert.ok(!html(a).includes("hard day"));
  assert.equal(a.run("get('examDay',null)"),null);
  assert.equal(a.run("get('passed',null)"),null);
  assert.equal(a.run("srsOf('t1').T1A01.lv"),1);
  assert.ok(!html(a).includes("Did you pass?"));
  assert.match(html(a),/id="examDate"/);
});

test("undo forgets the pass; a damaged value is ignored",()=>{
  const a=at(T-1);a.run("home();$('passYes').onclick();home();$('unpass').onclick()");
  assert.equal(a.run("get('passed',null)"),null);
  assert.equal(a.run("PASSED"),null);
  for(const bad of ['"yes"','{"day":"x"}','{"day":-4}','[]'])
    assert.equal(load({now:NOON,storage:{"hamdrill:passed":bad}}).run("PASSED"),null,bad);
});

test("the pass travels in the backup, and each exam has its own next step",()=>{
  const a=at(T-1);a.run("markPassed()");
  assert.deepEqual(a.run("exportData().passed"),{day:T-1});
  assert.ok(!("passed" in at(null).run("exportData()")));
  const g=load({exam:"general",now:NOON,storage:{"hamgeneral:passed":JSON.stringify({day:T-1})}});
  g.run("celebrate()");
  assert.match(html(g),/You passed the General exam\./);
  assert.match(html(g),/\/AG/);
  const t=load({now:NOON,storage:{"hamdrill:passed":JSON.stringify({day:T-1})}});t.run("celebrate()");
  assert.match(html(t),/What happens next/);
  assert.match(html(t),/href="\.\.\/general\/"/);
  assert.ok(!html(g).includes('href="../general/"'));
  for(const exam of ["technician","general","extra"]){
    const P=load({exam}).run("EXAM_CONFIG.passed");
    assert.ok(P.steps.length>=2&&P.links.length>=1,exam);
    for(const x of P.steps)for(const sent of x.split(/(?<=[.?!])\s+/))assert.ok(sent.split(/\s+/).length<=25,`${exam}: "${sent}"`);
  }
});

test("not this time gets a kind word, the hardest questions and a new date, and no celebration",()=>{
  const srs={T1A01:{lv:0,due:T,last:T-1,fail:T-1,n:4,w:3},T1A02:{lv:2,due:T+3,last:T-1,fail:null,n:2,w:0}};
  const a=at(T-2,{storage:{"hamdrill:examDay":String(T-2),"hamdrill:srs:t1":JSON.stringify(srs)}});
  a.run("home();$('passNo').onclick()");
  assert.equal(a.run("get('examDay',null)"),null);
  assert.equal(a.run("get('passed',null)"),null);
  assert.match(html(a),/hard day after the work you put in/);
  assert.match(html(a),/data-go="hard">Drill your hardest question</);
  assert.match(html(a),/data-go="exam">Take a practice exam</);
  assert.match(html(a),/id="examDate"/);
  assert.ok(!html(a).includes("Did you pass?"));
  a.run("$('missedOk').onclick()");
  assert.ok(!html(a).includes("hard day"));
});

test("with no date set, home offers I passed once there is progress to celebrate",()=>{
  const fresh=at(null);fresh.run("home()");
  assert.ok(!html(fresh).includes('id="passYes"'),"not to a brand-new learner");
  const ids=load().run("POOL.flatMap(d=>d.Q.map(q=>[d.id,q[0]])).slice(0,60)"),st={};
  for(const [d,id] of ids)(st[d]=st[d]||{})[id]={lv:1,due:T+1,last:T-1,fail:null,n:1,w:0};
  const a=load({now:NOON,storage:Object.fromEntries(Object.entries(st).map(([d,r])=>["hamdrill:srs:"+d,JSON.stringify(r)]))});
  a.run("home()");
  assert.match(html(a),/Taken the exam already\? <button class="linkbtn" id="passYes">I passed<\/button>/);
  a.run("$('passYes').onclick()");
  assert.deepEqual(a.run("get('passed')"),{day:T});
});

test("the celebration carries the app's line and the learner's own numbers",()=>{
  const srs={T1A01:{lv:3,due:T+9,last:T-1,fail:null,n:5,w:1},T1A02:{lv:1,due:T+1,last:T-2,fail:null,n:2,w:0}};
  const a=load({now:NOON,storage:{"hamdrill:passed":JSON.stringify({day:T-1}),"hamdrill:srs:t1":JSON.stringify(srs),
    "hamdrill:days":JSON.stringify({[T-1]:{d:2,n:2},[T-2]:{d:0,n:0,x:true},[T-3]:{d:4,n:0}})}});
  assert.deepEqual(a.run("passTally()"),[[7,"answers given"],[2,"days studied"],[1,"question mastered"]]);
  a.run("celebrate()");
  assert.match(html(a),/<p class="jly">Wouldn't that be just like you\?<\/p>/);
  assert.match(html(a),/<b>7<\/b><span>answers given<\/span>/);
  assert.equal((html(a).match(/class="ring /g)||[]).length,3);
  const none=load({now:NOON,storage:{"hamdrill:passed":JSON.stringify({day:T-1})}});none.run("celebrate()");
  assert.ok(!html(none).includes('class="tally"'),"nothing studied here, no numbers");
});

test("a yes buzzes a phone that can, and is harmless on one that can't",()=>{
  const calls=[];
  const a=at(T-1,{navigator:{vibrate:p=>calls.push(p)}});a.run("home();$('passYes').onclick()");
  assert.equal(calls.length,1);
  const b=at(T-1,{navigator:{vibrate(){throw new Error("blocked")}}});b.run("home();$('passYes').onclick()");
  assert.deepEqual(b.run("get('passed')"),{day:T-1});
});
