const assert=require('node:assert/strict');
const http=require('node:http');
const get=url=>new Promise((resolve,reject)=>http.get(url,r=>{let b='';r.on('data',c=>b+=c);r.on('end',()=>resolve(JSON.parse(b)))}).on('error',reject));

(async()=>{
  const pages=await get(process.env.CDP_LIST||'http://127.0.0.1:9223/json/list');
  const page=pages.find(p=>p.type==='page'&&p.url.includes('/fx570.html'));
  assert.ok(page,'fx570 page not found');
  const ws=new WebSocket(page.webSocketDebuggerUrl);let id=0;const pending=new Map();
  ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id&&pending.has(m.id)){pending.get(m.id)(m);pending.delete(m.id)}};
  await new Promise((resolve,reject)=>{ws.onopen=resolve;ws.onerror=reject});
  const call=(method,params={})=>new Promise((resolve,reject)=>{const n=++id;pending.set(n,m=>m.error?reject(m.error):resolve(m.result));ws.send(JSON.stringify({id:n,method,params}))});
  const evaluate=async expression=>(await call('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true})).result.value;
  assert.equal(await evaluate('document.title'),'CASIO fx-570ES PLUS 2');
  assert.equal(await evaluate('document.querySelectorAll(".fx-keys button").length>=40'),true);
  await evaluate(`(()=>{const click=s=>document.querySelector(s).click();click('[data-insert="2"]');click('[data-insert="+"]');click('[data-insert="3"]');click('[data-insert="*"]');click('[data-insert="4"]');click('[data-action="equals"]')})()`);
  assert.equal(await evaluate('document.querySelector("#fxResult").textContent'),'14');
  await evaluate(`document.querySelector('[data-action="mode"]').click()`);
  assert.equal(await evaluate('document.querySelector("#fxMenu").hidden'),false);
  await evaluate(`document.querySelector('[data-mode-index="4"]').click()`);
  assert.equal(await evaluate('document.querySelector("#modeFlag").textContent'),'EQN');
  assert.equal(await evaluate('document.querySelector("#modePanel").hidden'),false);
  await evaluate(`document.querySelector('[data-run="eqn"]').click()`);
  const eqn=await evaluate('document.querySelector("#modeOutput").textContent');
  assert.match(eqn,/X=-1/);assert.match(eqn,/Y=2/);
  const runMode=async(index,run,setup='')=>{
    await evaluate(`document.querySelector('[data-action="mode"]').click();document.querySelector('[data-mode-index="${index}"]').click();${setup}document.querySelector('[data-run="${run}"]').click()`);
    return evaluate('document.querySelector("#modeOutput").textContent');
  };
  assert.match(await runMode(2,'stat',`document.querySelector('#statData').value='10,12,15,18';`),/x̄=13\.75/);
  assert.equal((await runMode(3,'base')).trim(),'FF');
  assert.match(await runMode(6,'table'),/-1\s+1\.5/);
  assert.match(await runMode(5,'matmul'),/4\s+4/);
  assert.equal((await runMode(7,'cross')).trim(),'(-3, 6, -3)');
  ws.close();console.log('Browser UI: selector, COMP and EQN flows passed');
})().catch(e=>{console.error(e);process.exit(1)});
