(()=>{
  'use strict';
  const E=window.FX570Engine,$=s=>document.querySelector(s);
  const expressionEl=$('#fxExpression'),resultEl=$('#fxResult'),menuEl=$('#fxMenu'),panel=$('#modePanel');
  const shiftFlag=$('#shiftFlag'),alphaFlag=$('#alphaFlag'),storeFlag=$('#storeFlag'),modeFlag=$('#modeFlag'),angleFlag=$('#angleFlag'),memoryFlag=$('#memoryFlag570');
  const state={expression:'',cursor:0,result:'',lastValue:0,ans:0,vars:{a:0,b:0,c:0,d:0,e:0,f:0,m:0,x:0,y:0},shift:false,alpha:false,storePending:false,recallPending:false,angle:'DEG',mode:'COMP',menu:false,powered:true,fraction:false,history:[],historyIndex:0};
  const modes=['COMP','CMPLX','STAT','BASE-N','EQN','MATRIX','TABLE','VECTOR'];
  const clean=()=>{state.shift=false;state.alpha=false};
  const format=v=>E.formatNumber(v,10);
  const lcdText=text=>text.replace(/\*/g,'×').replace(/\//g,'÷').replace(/-/g,'−');
  function render(){
    expressionEl.replaceChildren();
    if(state.powered){
      expressionEl.append(document.createTextNode(lcdText(state.expression.slice(0,state.cursor))));
      if(!state.menu&&panel.hidden){const caret=document.createElement('span');caret.className='lcd-cursor';caret.setAttribute('aria-hidden','true');expressionEl.append(caret)}
      expressionEl.append(document.createTextNode(lcdText(state.expression.slice(state.cursor))));
    }
    resultEl.textContent=state.powered?(state.result||(!state.expression?'0':'')):'';
    shiftFlag.textContent=state.shift?'S':'';alphaFlag.textContent=state.alpha?'A':'';storeFlag.textContent=state.storePending?'STO':state.recallPending?'RCL':'';memoryFlag.textContent=state.vars.m?'M':'';modeFlag.textContent=state.mode;angleFlag.textContent={DEG:'D',RAD:'R',GRA:'G'}[state.angle];
  }
  function setResult(v){state.lastValue=v;state.ans=v;state.vars.ans=v;state.result=format(v);state.fraction=false}
  function showError(err){state.result=err instanceof E.CalcError?err.message:'Math ERROR'}
  function insert(text){if(!state.powered)return;if(state.result&&!/[+\-*/^(,]$/.test(state.expression)&&/^\d|^[a-zπ√(]/i.test(text)){state.expression='';state.cursor=0}state.result='';state.expression=state.expression.slice(0,state.cursor)+text+state.expression.slice(state.cursor);state.cursor+=text.length;render()}
  function evaluate(){
    if(!state.expression)return;try{const v=E.evaluate(state.expression,{angle:state.angle,vars:{...state.vars,ans:state.ans}});setResult(v);state.history.push(state.expression);state.historyIndex=state.history.length}catch(err){showError(err)}render();
  }
  function showModeMenu(){state.menu=true;menuEl.hidden=false;menuEl.innerHTML=modes.map((m,i)=>`<button data-mode-index="${i}">${i+1}: ${m}</button>`).join('');resultEl.textContent='';expressionEl.textContent='MODE';panel.hidden=true}
  function selectMode(index){const mode=modes[index];if(!mode)return;state.mode=mode;state.menu=false;menuEl.hidden=true;state.expression='';state.cursor=0;state.result='';panel.hidden=['COMP','CMPLX'].includes(mode);if(!panel.hidden)buildPanel(mode);render()}
  function field(label,id,value=''){return `<label>${label}<input id="${id}" value="${value}"></label>`}
  function buildPanel(mode){
    panel.hidden=false;
    if(mode==='STAT')panel.innerHTML=`<label>데이터 (쉼표로 구분)<textarea id="statData" placeholder="10, 12, 15, 18"></textarea></label><button data-run="stat">1-Var 통계 계산</button><pre id="modeOutput"></pre>`;
    if(mode==='BASE-N')panel.innerHTML=`<div class="row">${field('값','baseValue','255')}<label>입력 진법<select id="baseFrom"><option>10</option><option>16</option><option>2</option><option>8</option></select></label><label>출력 진법<select id="baseTo"><option>16</option><option>10</option><option>2</option><option>8</option></select></label></div><button data-run="base">변환</button><pre id="modeOutput"></pre>`;
    if(mode==='EQN')panel.innerHTML=`<label>방정식 유형<select id="eqnType"><option value="linear2">2원 연립 1차</option><option value="linear3">3원 연립 1차</option><option value="quad">2차방정식</option><option value="cubic">3차방정식</option></select></label><div id="eqnFields"></div><button data-run="eqn">해 구하기</button><pre id="modeOutput"></pre>`;
    if(mode==='TABLE')panel.innerHTML=`${field('f(x)','tableExpr','x^2+1/2')}<div class="row">${field('Start','tableStart','-1')}${field('End','tableEnd','1')}${field('Step','tableStep','0.5')}</div><button data-run="table">수치표 생성</button><pre id="modeOutput"></pre>`;
    if(mode==='MATRIX')panel.innerHTML=`${field('MatA (행은 ;, 열은 ,)','matA','1,2;3,4')}${field('MatB','matB','2,0;1,2')}<div class="row"><button data-run="matmul">MatA×MatB</button><button data-run="det">det(MatA)</button></div><pre id="modeOutput"></pre>`;
    if(mode==='VECTOR')panel.innerHTML=`${field('VctA','vctA','1,2,3')}${field('VctB','vctB','4,5,6')}<div class="row"><button data-run="dot">내적</button><button data-run="cross">외적</button></div><pre id="modeOutput"></pre>`;
    if(mode==='EQN'){const type=$('#eqnType');type.addEventListener('change',buildEqnFields);buildEqnFields()}
  }
  function buildEqnFields(){const t=$('#eqnType').value,box=$('#eqnFields');if(t==='linear2')box.innerHTML=`<p>aX+bY=c</p>${field('식 1: a,b,c','eq1','1,2,3')}${field('식 2: a,b,c','eq2','2,3,4')}`;if(t==='linear3')box.innerHTML=`<p>aX+bY+cZ=d</p>${field('식 1','eq1','1,-1,1,2')}${field('식 2','eq2','1,1,-1,0')}${field('식 3','eq3','-1,1,1,4')}`;if(t==='quad')box.innerHTML=field('a,b,c','poly','1,-3,2');if(t==='cubic')box.innerHTML=field('a,b,c,d','poly','1,-2,-1,2')}
  const nums=id=>$(id).value.split(',').map(Number),matrix=id=>$(id).value.split(';').map(r=>r.split(',').map(Number));
  function runPanel(action){
    const out=$('#modeOutput');try{let v;
      if(action==='stat'){const s=E.stats($('#statData').value.split(',').map(Number));v=`n=${s.n}  x̄=${format(s.mean)}\nΣx=${format(s.sum)}  Σx²=${format(s.sumSq)}\nσx=${format(s.populationSD)}  sx=${format(s.sampleSD)}`}
      if(action==='base')v=E.baseConvert($('#baseValue').value,Number($('#baseFrom').value),Number($('#baseTo').value),$('#baseFrom').value==='2'?16:32);
      if(action==='eqn'){const t=$('#eqnType').value;if(t==='linear2'||t==='linear3'){const rows=[nums('#eq1'),nums('#eq2')];if(t==='linear3')rows.push(nums('#eq3'));const a=rows.map(r=>r.slice(0,-1)),b=rows.map(r=>r.at(-1));v=E.solveLinear(a,b).map((x,i)=>`${'XYZ'[i]}=${format(x)}`).join('  ')}else{const p=nums('#poly');v=(t==='quad'?E.quadratic(...p):E.cubic(...p)).map((x,i)=>`X${i+1}=${format(x)}`).join('\n')}}
      if(action==='table')v=E.table($('#tableExpr').value,$('#tableStart').value,$('#tableEnd').value,$('#tableStep').value,{angle:state.angle}).map(r=>`${format(r[0]).padEnd(10)} ${format(r[1])}`).join('\n');
      if(action==='matmul')v=E.matrixMultiply(matrix('#matA'),matrix('#matB')).map(r=>`[ ${r.map(format).join('  ')} ]`).join('\n');if(action==='det')v=format(E.determinant(matrix('#matA')));
      if(action==='dot')v=format(E.vectorDot(nums('#vctA'),nums('#vctB')));if(action==='cross')v=`(${E.vectorCross(nums('#vctA'),nums('#vctB')).map(format).join(', ')})`;
      out.textContent=v;
    }catch(err){out.textContent=err.message||'Math ERROR'}
  }
  function special(action){
    if(action==='shift'){state.shift=!state.shift;state.alpha=false;render();return}if(action==='alpha'){state.alpha=!state.alpha;state.shift=false;render();return}
    if(action==='mode'){state.storePending=false;state.recallPending=false;showModeMenu();return}if(action==='on'){state.powered=true;state.expression='';state.cursor=0;state.result='';state.storePending=false;state.recallPending=false;render();return}if(action==='off'){state.powered=false;state.storePending=false;state.recallPending=false;render();return}
    if(action==='ac'){state.expression='';state.cursor=0;state.result='';state.menu=false;state.storePending=false;state.recallPending=false;menuEl.hidden=true;render();return}if(action==='del'){if(state.cursor>0){state.expression=state.expression.slice(0,state.cursor-1)+state.expression.slice(state.cursor);state.cursor--}state.result='';render();return}
    if(action==='equals'){evaluate();return}if(action==='sd'){if(state.lastValue instanceof E.Complex)return;try{state.fraction=!state.fraction;state.result=state.fraction?E.fraction(state.lastValue).toString():format(state.lastValue)}catch(err){showError(err)}render();return}
    if(action==='sign'){insert(state.expression?'*(-1)':'-');return}if(action==='angle'){state.angle=state.angle==='DEG'?'RAD':state.angle==='RAD'?'GRA':'DEG';render();return}
    if(action==='setup'){const a=(prompt('각도 단위: 1=Deg, 2=Rad, 3=Gra',state.angle==='DEG'?'1':state.angle==='RAD'?'2':'3')||'1');state.angle={1:'DEG',2:'RAD',3:'GRA'}[a]||state.angle;render();return}
    if(action==='left'||action==='right'){state.cursor=Math.max(0,Math.min(state.expression.length,state.cursor+(action==='left'?-1:1)));render();return}if(action==='up'||action==='down'){if(!state.history.length)return;state.historyIndex=Math.max(0,Math.min(state.history.length-1,state.historyIndex+(action==='up'?-1:1)));state.expression=state.history[state.historyIndex];state.cursor=state.expression.length;state.result='';render();return}
    if(action==='clr'){state.vars={a:0,b:0,c:0,d:0,e:0,f:0,m:0,x:0,y:0};state.ans=0;state.expression='';state.cursor=0;state.result='Memory Cleared';render();return}
    if(action==='sto'){state.storePending=true;state.recallPending=false;state.result='';render();return}
    if(action==='rcl'){state.recallPending=true;state.storePending=false;state.result='';render();return}
    if(action==='mplus'||action==='mminus'){try{const v=state.expression?E.evaluate(state.expression,{angle:state.angle,vars:{...state.vars,ans:state.ans}}):state.lastValue;state.vars.m+=(action==='mplus'?1:-1)*Number(v);state.result=`M=${format(state.vars.m)}`}catch(err){showError(err)}render();return}
    if(action==='solve'){if(!state.expression)return;const guess=Number(prompt('X 초기값','0'));try{setResult(E.solve(state.expression,guess,{angle:state.angle,vars:state.vars}));state.result=`X=${state.result}`}catch(err){showError(err)}render();return}
    if(action==='calc'){if(!state.expression)return;const x=Number(prompt('X 값','0'));try{setResult(E.evaluate(state.expression,{angle:state.angle,vars:{...state.vars,x}}))}catch(err){showError(err)}render();return}
    if(action==='derivative'){const expr=prompt('d/dx 식 (x 사용)',state.expression||'sin(x)');const x=Number(prompt('x 값','0'));try{setResult(E.derivative(expr,x,{angle:state.angle}))}catch(err){showError(err)}render();return}
    if(action==='integral'){const expr=prompt('적분식 (x 사용)',state.expression||'x^2');const a=Number(prompt('하한','0')),b=Number(prompt('상한','1'));try{setResult(E.integrate(expr,a,b,{angle:state.angle}))}catch(err){showError(err)}render();return}
    if(action==='sigma'){const expr=prompt('Σ 식 (x 사용)',state.expression||'x');const a=Number(prompt('시작값','1')),b=Number(prompt('끝값','10'));try{setResult(E.sigma(expr,a,b,{angle:state.angle}))}catch(err){showError(err)}render();return}
    if(action==='const'){const constants={1:['π','pi'],2:['빛의 속도 c','299792458'],3:['중력상수 G','6.67430e-11'],4:['플랑크 상수 h','6.62607015e-34'],5:['전자 질량 me','9.1093837139e-31'],6:['양성자 질량 mp','1.67262192595e-27'],7:['기본 전하 e','1.602176634e-19'],8:['아보가드로 NA','6.02214076e23'],9:['기체상수 R','8.314462618'],10:['표준 중력 g','9.80665']};const k=prompt(Object.entries(constants).map(([n,v])=>`${n}:${v[0]}`).join('  '),'1');if(constants[k])insert(constants[k][1]);return}
    if(action==='conv'){const conversions={1:['in→cm',2.54],2:['cm→in',1/2.54],3:['ft→m',0.3048],4:['m→ft',1/0.3048],5:['yd→m',0.9144],6:['mile→km',1.609344],7:['km→mile',1/1.609344],8:['oz→g',28.349523125],9:['lb→kg',0.45359237],10:['kg→lb',1/0.45359237],11:['atm→Pa',101325],12:['Pa→atm',1/101325],13:['hp→kW',0.7456998716],14:['kW→hp',1/0.7456998716],15:['J→cal',0.239005736],16:['cal→J',4.184]};const k=prompt(Object.entries(conversions).map(([n,v])=>`${n}:${v[0]}`).join('  '),'1');if(conversions[k]){try{const v=state.expression?E.evaluate(state.expression,{angle:state.angle,vars:state.vars}):state.lastValue;setResult(Number(v)*conversions[k][1])}catch(err){showError(err)}render()}return}
    if(action==='eng'){try{const v=Number(state.lastValue),e=v===0?0:Math.floor(Math.log10(Math.abs(v))/3)*3;state.result=`${format(v/10**e)}×10^${e}`}catch(err){showError(err)}render();return}
    if(action==='pol'){const x=Number(prompt('x','0')),y=Number(prompt('y','0'));state.result=`r=${format(Math.hypot(x,y))}, θ=${format(state.angle==='RAD'?Math.atan2(y,x):Math.atan2(y,x)*180/Math.PI)}`;render();return}
    if(action==='rec'){const r=Number(prompt('r','0')),t=Number(prompt('θ','0')),a=state.angle==='RAD'?t:t*Math.PI/180;state.result=`x=${format(r*Math.cos(a))}, y=${format(r*Math.sin(a))}`;render();return}
    if(action==='rnd'){insert('rnd(');return}
    const shortcut={stat:2,base:3,cmplx:1,matrix:5,vector:7};if(action in shortcut){selectMode(shortcut[action]);return}
  }
  document.addEventListener('click',e=>{
    const run=e.target.closest('[data-run]');if(run){runPanel(run.dataset.run);return}
    const mi=e.target.closest('[data-mode-index]');if(mi){selectMode(Number(mi.dataset.modeIndex));return}
    const b=e.target.closest('button');if(!b)return;
    if(state.menu&&b.dataset.insert&&/^\d$/.test(b.dataset.insert)){selectMode(Number(b.dataset.insert)-1);clean();return}
    if(state.storePending||state.recallPending){
      const name=(b.dataset.alpha||'').toLowerCase();
      if(['a','b','c','d','e','f','m','x','y'].includes(name)){
        if(state.storePending){try{const value=state.expression?E.evaluate(state.expression,{angle:state.angle,vars:{...state.vars,ans:state.ans}}):state.lastValue;state.vars[name]=value;state.lastValue=value;state.result=`${name.toUpperCase()}=${format(value)}`}catch(err){showError(err)}}
        else insert(name);
        state.storePending=false;state.recallPending=false;clean();render();return;
      }
    }
    if(state.alpha&&b.dataset.alpha){insert(b.dataset.alpha);clean();return}
    if(state.shift&&b.dataset.shiftAction){const a=b.dataset.shiftAction;clean();special(a);return}
    if(state.shift&&b.dataset.shiftInsert){const x=b.dataset.shiftInsert;clean();insert(x);return}
    if(b.dataset.action){special(b.dataset.action);return}if(b.dataset.insert!==undefined){insert(b.dataset.insert);clean()}
  });
  document.addEventListener('pointerdown',e=>{const b=e.target.closest('button');if(b)b.classList.add('key-pressed')});
  for(const eventName of ['pointerup','pointercancel'])document.addEventListener(eventName,e=>{const b=e.target.closest('button');if(b)setTimeout(()=>b.classList.remove('key-pressed'),90)});
  document.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key==='='){evaluate();e.preventDefault();return}if(e.key==='Backspace'){special('del');e.preventDefault();return}if(e.key==='ArrowLeft'||e.key==='ArrowRight'){special(e.key==='ArrowLeft'?'left':'right');e.preventDefault();return}if(e.key==='Escape'){special('ac');return}if(/^[0-9.+\-*/^()]$/.test(e.key)){insert(e.key);e.preventDefault()}});
  render();
})();
