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

test("exam day itself offers I passed without asking",()=>{
  const a=at(T);a.run("home()");
  assert.match(html(a),/Exam day\. Good luck\. <button class="linkbtn" id="passYes">I passed<\/button>/);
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

test("not yet clears the date, keeps progress and offers a new date",()=>{
  const rec=JSON.stringify({T1A01:{lv:1,due:T+1,last:T-1,fail:null,n:1,w:0}});
  const a=at(T-2,{storage:{"hamdrill:examDay":String(T-2),"hamdrill:srs:t1":rec}});
  a.run("home();$('passNo').onclick()");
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
  assert.match(html(t),/call sign follows/);
});
