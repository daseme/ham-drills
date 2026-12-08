/* The Extra app: its own storage and backups, a 50-question exam with 37 to pass, every pool figure drawn, and the
   whole pool present and matching the official snapshot. */
"use strict";
const {test}=require("node:test");
const assert=require("node:assert/strict");
const {execFileSync}=require("child_process");
const path=require("path");
const {load}=require("./harness");

const SAMPLE=`window.DECKS=[{id:"e1",code:"E1",name:"Rules",exam:6,G:{E1A:"Privileges"},
  Q:[["E1A01","Stem one?",["a","b","c","d"],2,"Note one."],["E1A02","Stem two?",["a","b","c","d"],0,"Note two."],["E1A03","Stem three?",["a","b","c","d"],1,"Note three."]],
  P:{p1:["Privileges","<p>Basics.</p>"]},CON:{E1A01:"p1",E1A02:"p1",E1A03:"p1"}}];window.EXPLAIN={};`;
const sample=(o={})=>load({exam:"extra",data:SAMPLE,...o});
const homeHtml=app=>(app.run("home()"),app.run(`$("app").innerHTML`));
const backup=(appId,deck)=>`$("importFile").onchange({target:{value:"",files:[{text:async()=>JSON.stringify({app:"${appId}",version:2,decks:{${deck}:{${deck.toUpperCase()}A01:{lv:3,due:1,last:1,fail:null,n:3}}}})}]}})`;

test("Extra uses its own storage, and has no demo",()=>{
  const app=sample({search:"?demo"});
  assert.equal(app.run("DEMO"),false);
  app.run(`record("e1","E1A01",true)`);
  assert.ok(app.keys().length>0);
  assert.ok(app.keys().every(k=>k.startsWith("hamextra:")),app.keys().join(", "));
});

test("with only some sections in, home says the estimate waits for all ten",()=>{
  assert.match(homeHtml(sample()),/The estimate appears once all 10 sections are in\./);
});

test("Extra takes its own backup and refuses the other exams'",async()=>{
  for(const other of ["hamdrill","hamdrill-general"]){const app=sample();
    await app.runAsync(backup(other,"e1"));
    assert.deepEqual(app.run("srsOf('e1')"),{},other)}
  const app=sample();
  await app.runAsync(backup("hamdrill-extra","e1"));
  assert.equal(app.run("srsOf('e1').E1A01.lv"),3);
  const g=load({exam:"general"});
  await g.runAsync(backup("hamdrill-extra","g1"));
  assert.equal(g.run("srsOf('g1').G1A01"),undefined);
});

test("extra/data.js passes the pool check with all 599 questions",()=>{
  const out=execFileSync(process.execPath,[path.join(__dirname,"..","tools","pool-check.js"),"extra"],{encoding:"utf8"});
  assert.match(out,/599 pool questions in 10 sections, exam counts sum to 50/);
  assert.match(out,/599 match exactly/);
  assert.match(out,/OK\s*$/);
});

test("the real Extra app is complete: 50 questions, 37 to pass, 74 percent",()=>{
  const app=load({exam:"extra"});
  assert.equal(app.run("COMPLETE"),true);
  assert.deepEqual(app.run("[C.examQ,C.pass,Math.round(C.pass/C.examQ*100)]"),[50,37,74]);
  assert.deepEqual(app.run("POOL.map(d=>d.exam)"),[6,5,3,5,4,6,8,4,8,1]);
  const html=homeHtml(app);
  assert.match(html,/Amateur Extra Class Operator License/);
  assert.match(html,/Your estimated score appears once you've seen 60 questions\./);
});

test("every question has a note, an explanation and a primer, and every primer is used",()=>{
  const app=load({exam:"extra"});
  assert.deepEqual(app.run(`POOL.flatMap(d=>d.Q.filter(q=>!q[4]||!EXPLAIN[q[0]]||!d.P[d.CON[q[0]]]).map(q=>q[0]))`),[]);
  assert.deepEqual(app.run(`POOL.flatMap(d=>Object.keys(d.P).filter(k=>!Object.values(d.CON).includes(k)).map(k=>d.id+"/"+k))`),[]);
  assert.equal(app.run("Object.keys(EXPLAIN).length"),599);
});

test("every figure a question names is drawn, and every drawing is used",()=>{
  const app=load({exam:"extra"});
  const named=app.run("[...new Set(POOL.flatMap(d=>d.Q.filter(q=>q[5]).map(q=>q[5])))].sort()");
  assert.deepEqual(named,["E5-1","E6-1","E6-2","E6-3","E7-1","E7-2","E7-3","E9-1","E9-2","E9-3"]);
  assert.deepEqual(app.run("Object.keys(FIGS).sort()"),named);
  /* Several figures can be on one page: each drawing's classes and ids are its own. */
  const figs=app.run("FIGS");
  for(const k in figs){const key="x"+k.toLowerCase().replace("-","");
    assert.ok(figs[k].startsWith(`<svg class="${key}"`),k);
    for(const m of figs[k].matchAll(/\.(x\w+) /g))assert.equal(m[1],key,k);
    for(const m of figs[k].matchAll(/ id="([^"]+)"/g))assert.ok(m[1].startsWith(key+"-"),`${k}: id ${m[1]}`);
    assert.ok(!/#0[01]0[01]0[01]|#000\b|black/.test(figs[k]),`${k}: a fixed colour would vanish in the dark theme`)}
});

test("a figure question shows its drawing in the drill",()=>{
  const app=load({exam:"extra"});
  app.run(`drill({cards:[{d:DECK.e9,q:DECK.e9.Q.find(q=>q[0]==="E9G06")}],title:"t",sub:"s"})`);
  assert.match(app.run(`$("card").innerHTML`),/<figure class="figbox"><svg class="xe93"/);
});

test("the celebration tells an upgrader to sign /AE",()=>{
  const app=load({exam:"extra",storage:{"hamextra:passed":JSON.stringify({day:20000})}});
  app.run("celebrate()");
  const html=app.run(`$("app").innerHTML`);
  assert.match(html,/You passed the Extra exam\./);
  assert.match(html,/\/AE/);
});
