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
  const click=async selector=>{
    const rect=await evaluate(`(()=>{const e=document.querySelector(${JSON.stringify(selector)}),r=e.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2,top:document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)?.tagName}})()`);
    await call('Input.dispatchMouseEvent',{type:'mousePressed',x:rect.x,y:rect.y,button:'left',clickCount:1});
    assert.equal(await evaluate(`document.querySelector(${JSON.stringify(selector)}).classList.contains('key-pressed')`),true,'pressed key motion class missing');
    await call('Input.dispatchMouseEvent',{type:'mouseReleased',x:rect.x,y:rect.y,button:'left',clickCount:1});
    return rect;
  };
  await call('Page.reload',{ignoreCache:true});
  await new Promise(resolve=>setTimeout(resolve,500));
  assert.equal(await evaluate('document.title'),'CASIO fx-570ES PLUS 2');
  assert.equal(await evaluate('document.querySelector("#fxResult").textContent'),'0');
  assert.equal(await evaluate('document.querySelectorAll(".fx-upper-keys > button, .fx-upper-keys > .key-gap").length'),24);
  assert.equal(await evaluate('getComputedStyle(document.querySelector(".fx-upper-keys")).gridTemplateColumns.split(" ").length'),6);
  assert.equal(await evaluate('document.querySelectorAll(".fx-lower-keys > button").length'),20);
  assert.equal(await evaluate('getComputedStyle(document.querySelector(".fx-lower-keys")).gridTemplateColumns.split(" ").length'),5);
  if(process.env.DEBUG_CLICKS)console.log('viewport',await evaluate('({w:innerWidth,h:innerHeight,scrollY,body:document.body.getBoundingClientRect(),shell:document.querySelector(".fx-shell").getBoundingClientRect()})'));
  assert.equal(await evaluate('document.querySelectorAll(".fx-keys button").length>=40'),true);
  for(const selector of ['[data-insert="2"]','[data-insert="+"]','[data-insert="3"]','[data-insert="*"]','[data-insert="4"]','[data-action="equals"]']){
    const hit=await click(selector);
    if(process.env.DEBUG_CLICKS)console.log(selector,hit,await evaluate('document.querySelector("#fxExpression").textContent'),await evaluate('document.querySelector("#fxResult").textContent'));
  }
  assert.equal(await evaluate('document.querySelector("#fxResult").textContent'),'14');
  assert.equal(await evaluate('document.querySelector("#fxExpression").textContent'),'2+3×4');
  for(const selector of ['[data-action="ac"]','[data-insert="1"]','[data-insert="2"]','[data-insert="3"]','[data-action="left"]','[data-action="left"]','[data-insert="9"]','[data-action="right"]','[data-insert="8"]'])await click(selector);
  assert.equal(await evaluate('document.querySelector("#fxExpression").textContent'),'19283');
  assert.equal(await evaluate('document.querySelectorAll("#fxExpression .lcd-cursor").length'),1);
  await click('[data-action="del"]');
  assert.equal(await evaluate('document.querySelector("#fxExpression").textContent'),'1923');
  await click('[data-action="ac"]');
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
