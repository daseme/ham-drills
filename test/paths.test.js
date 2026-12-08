/* After the move to one folder per exam: every relative path resolves, and each exam's service worker keeps to
   its own caches, away from the old address's hamdrill-v* caches. */
"use strict";
const {test}=require("node:test");
const assert=require("node:assert/strict");
const fs=require("fs"),path=require("path"),vm=require("vm");

const ROOT=path.join(__dirname,"..");
const EXAMS=["technician","general","extra"].filter(e=>fs.existsSync(path.join(ROOT,e,"sw.js")));

/* Top-level consts become readable globals, so the test can see the worker's file list and version. */
const globals=src=>src.replace(/\bconst (APP_VERSION|FILES|VERSION)\b/g,"var $1");

/* Runs an exam folder's sw.js with stub caches; returns its precache list, cache prefix and handlers. */
function worker(exam,cacheNames=[]){
  const dir=path.join(ROOT,exam),names=new Set(cacheNames),on={};
  const ctx={Promise,Request:class{constructor(u){this.url=u}},
    self:{addEventListener:(t,f)=>on[t]=f,skipWaiting(){},clients:{claim:async()=>{}}},
    caches:{keys:async()=>[...names],delete:async k=>names.delete(k),open:async k=>(names.add(k),{addAll:async()=>{}}),match:async()=>null},
    importScripts:(...fs_)=>fs_.forEach(f=>vm.runInContext(globals(fs.readFileSync(path.join(dir,f),"utf8")),ctx))};
  ctx.self.caches=ctx.caches;vm.createContext(ctx);
  vm.runInContext(globals(fs.readFileSync(path.join(dir,"sw.js"),"utf8")),ctx);
  return {dir,files:ctx.FILES,prefix:ctx.self.EXAM_CACHE,names,on,version:ctx.APP_VERSION};
}

test("there is a Technician app folder",()=>{
  assert.ok(EXAMS.includes("technician"));
});

test("every precached file exists",()=>{
  for(const e of EXAMS){const w=worker(e);
    assert.ok(w.files.length>5,e);
    for(const f of w.files)assert.ok(fs.existsSync(path.join(w.dir,f==="./"?"index.html":f)),`${e}: ${f}`)}
});

test("every url() in app.css resolves from app/",()=>{
  const css=fs.readFileSync(path.join(ROOT,"app","app.css"),"utf8"),urls=[...css.matchAll(/url\(([^)]+)\)/g)].map(m=>m[1].replace(/["']/g,""));
  assert.ok(urls.length>=4);
  for(const u of urls)assert.ok(fs.existsSync(path.join(ROOT,"app",u)),u);
});

test("every manifest icon resolves from its folder",()=>{
  for(const e of EXAMS){const m=JSON.parse(fs.readFileSync(path.join(ROOT,e,"manifest.webmanifest"),"utf8"));
    for(const i of m.icons)assert.ok(fs.existsSync(path.join(ROOT,e,i.src)),`${e}: ${i.src}`)}
});

test("every script and stylesheet an exam page loads exists",()=>{
  for(const e of EXAMS){const html=fs.readFileSync(path.join(ROOT,e,"index.html"),"utf8");
    for(const m of html.matchAll(/(?:src|href)="([^"#:]+)"/g))assert.ok(fs.existsSync(path.join(ROOT,e,m[1])),`${e}: ${m[1]}`)}
});

test("no cache prefix collides with the old address, and each matches its exam settings",()=>{
  for(const e of EXAMS){const w=worker(e);
    assert.ok(!w.prefix.startsWith("hamdrill-v"),w.prefix);
    const cfg=fs.readFileSync(path.join(ROOT,e,"exam.js"),"utf8");
    assert.ok(cfg.includes(`cachePrefix:"${w.prefix}"`),`${e}: exam.js cachePrefix differs from sw.js`)}
});

test("activation clears only this exam's older caches",async()=>{
  const w=worker("technician"),v=w.version,mine=w.prefix+v;
  const others=["hamdrill-v23","hamdrills-general-v"+v,"other-v1"],old=w.prefix+(v-1);
  const w2=worker("technician",[...others,old,mine]);
  let p;w2.on.activate({waitUntil:x=>p=x});await p;
  assert.deepEqual([...w2.names].sort(),[...others,mine].sort());
});

test("the worker answers only from its own cache, never another exam's older copy of a shared file",async()=>{
  const v=worker("technician").version,opened=[];
  const dir=path.join(ROOT,"technician"),on={};
  /* Two caches hold the same shared URL: the other exam's older one first, as caches.match would search them. */
  const stores={["hamdrills-general-v"+(v-1)]:"old general copy",["hamdrills-technician-v"+v]:"current technician copy"};
  const ctx={Promise,Request:class{},fetch:async()=>"network",
    self:{addEventListener:(t,f)=>on[t]=f,skipWaiting(){},clients:{claim:async()=>{}}},
    caches:{keys:async()=>Object.keys(stores),delete:async()=>true,
      match:async()=>Object.values(stores)[0],
      open:async k=>(opened.push(k),{match:async()=>stores[k],addAll:async()=>{}})},
    importScripts:(...fs_)=>fs_.forEach(f=>vm.runInContext(globals(fs.readFileSync(path.join(dir,f),"utf8")),ctx))};
  ctx.self.caches=ctx.caches;vm.createContext(ctx);
  vm.runInContext(globals(fs.readFileSync(path.join(dir,"sw.js"),"utf8")),ctx);
  let res;on.fetch({request:{method:"GET",url:"https://daseme.github.io/ham-drills/app/app.js"},respondWith:p=>res=p});
  assert.equal(await res,"current technician copy");
  assert.deepEqual(opened,["hamdrills-technician-v"+v]);
});

/* Cloudflare answers ohms-law-drill.html by redirecting to the address without .html; a browser will not open a page
   from a stored redirect, so the worker stores a plain copy under the name it asked for. */
test("precaching stores a redirected file as a plain response, and fails on a missing one",async()=>{
  const run=async respond=>{
    const dir=path.join(ROOT,"general"),on={},put={};
    class Response{constructor(body,init){Object.assign(this,init,{body,redirected:false,rebuilt:true})}}
    const ctx={Promise,TypeError,Response,Request:class{constructor(u,o){this.url=u;this.cache=o&&o.cache}},
      fetch:async q=>{assert.equal(q.cache,"reload");return respond(q.url)},
      self:{addEventListener:(t,f)=>on[t]=f,skipWaiting(){ctx.skipped=true},clients:{claim:async()=>{}}},
      caches:{open:async()=>({put:async(k,r)=>{put[k]=r}})},
      importScripts:(...fs_)=>fs_.forEach(f=>vm.runInContext(globals(fs.readFileSync(path.join(dir,f),"utf8")),ctx))};
    ctx.self.caches=ctx.caches;vm.createContext(ctx);
    vm.runInContext(globals(fs.readFileSync(path.join(dir,"sw.js"),"utf8")),ctx);
    let p;on.install({waitUntil:x=>p=x});await p;
    return {put,files:ctx.FILES,skipped:ctx.skipped};
  };
  const res=u=>({ok:true,status:200,statusText:"OK",headers:{u},redirected:u.endsWith(".html"),blob:async()=>"body of "+u});
  const {put,files,skipped}=await run(res);
  assert.deepEqual(Object.keys(put).sort(),[...files].sort());
  assert.ok(skipped);
  for(const f of files){const r=put[f];
    assert.equal(r.redirected,false,f);
    if(f.endsWith(".html")){assert.ok(r.rebuilt,f);assert.equal(r.body,"body of "+f);assert.equal(r.status,200)}
    else assert.ok(!r.rebuilt,f)}
  assert.ok(files.includes("ohms-law-drill.html"));
  await assert.rejects(run(u=>u==="data.js"?{ok:false,status:404}:res(u)),/data\.js/);
});
