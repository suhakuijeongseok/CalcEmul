(()=>{
  'use strict';
  const E=window.FX570Engine,$=s=>document.querySelector(s);
  const expressionEl=$('#fxExpression'),resultEl=$('#fxResult'),menuEl=$('#fxMenu'),panel=$('#modePanel');
  const shiftFlag=$('#shiftFlag'),alphaFlag=$('#alphaFlag'),storeFlag=$('#storeFlag'),modeFlag=$('#modeFlag'),angleFlag=$('#angleFlag'),memoryFlag=$('#memoryFlag570');
  const state={expression:'',cursor:0,result:'',lastValue:0,ans:0,vars:{a:0,b:0,c:0,d:0,e:0,f:0,m:0,x:0,y:0},constVars:{},shift:false,alpha:false,storePending:false,recallPending:false,lcdInput:null,angle:'DEG',mode:'COMP',menu:false,powered:true,fraction:false,history:[],historyIndex:0};
  const modes=['COMP','CMPLX','STAT','BASE-N','EQN','MATRIX','TABLE','VECTOR'];
  const clean=()=>{state.shift=false;state.alpha=false};
  const format=v=>E.formatNumber(v,10);
  const lcdText=text=>{const superscript={'0':'⁰','1':'¹','2':'²','3':'³','4':'⁴','5':'⁵','6':'⁶','7':'⁷','8':'⁸','9':'⁹','-':'⁻','+':'⁺'};return text.replace(/\^\((-?\d+)\)|\^([+-]?\d+)/g,(_,wrapped,plain)=>[...(wrapped??plain)].map(c=>superscript[c]||c).join('')).replace(/\*/g,'×').replace(/\//g,'÷').replace(/-/g,'−')};
  function render(){
    if(state.lcdInput){renderLcdInput();shiftFlag.textContent='';alphaFlag.textContent='';storeFlag.textContent='';memoryFlag.textContent=state.vars.m?'M':'';modeFlag.textContent=state.mode;angleFlag.textContent={DEG:'D',RAD:'R',GRA:'G'}[state.angle];return}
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
  function beginLcdInput(title,fields,onDone){state.lcdInput={title,fields,index:0,values:[],buffer:String(fields[0].value??'')};state.menu=false;menuEl.hidden=true;panel.hidden=true;state.result='';state.expression='';state.cursor=0;state.lcdInput.onDone=onDone;render()}
  function renderLcdInput(){const d=state.lcdInput,f=d.fields[d.index];expressionEl.textContent=`${d.title}  ${f.label}`;resultEl.textContent=d.buffer?lcdText(d.buffer):'_'}
  function acceptLcdInput(){const d=state.lcdInput;d.values.push(d.buffer);d.index++;if(d.index<d.fields.length){d.buffer=String(d.fields[d.index].value??'');render();return}state.lcdInput=null;try{d.onDone(d.values)}catch(err){showError(err)}render()}
  function handleLcdInput(b){const d=state.lcdInput;if(!d)return false;const value=b.dataset.insert,action=b.dataset.action,f=d.fields[d.index];if(value!==undefined&&/^\d$/.test(value)){if(f.exactDigits&&d.buffer.length>=f.exactDigits)return true;d.buffer+=value;if(f.exactDigits&&d.buffer.length===f.exactDigits)acceptLcdInput();else render();return true}if(value==='.'&&!d.buffer.includes('.')&&!f.exactDigits){d.buffer+=(d.buffer?'':'0')+'.';render();return true}if((action==='sign'||value==='-')&&!f.exactDigits){d.buffer=d.buffer.startsWith('-')?d.buffer.slice(1):'-'+d.buffer;render();return true}if(action==='del'){d.buffer=d.buffer.slice(0,-1);render();return true}if(action==='ac'){state.lcdInput=null;state.expression='';state.cursor=0;state.result='';render();return true}if(action==='equals'){if(f.exactDigits&&d.buffer.length!==f.exactDigits){state.result=`${f.exactDigits} digits`;render();return true}acceptLcdInput();return true}return true}
  const evalVars=()=>({...state.vars,...state.constVars,ans:state.ans});
  function insert(text){if(!state.powered)return;if(state.result&&!/[+\-*/^(,]$/.test(state.expression)&&/^\d|^[a-zπ√(]/i.test(text)){state.expression='';state.cursor=0}state.result='';state.expression=state.expression.slice(0,state.cursor)+text+state.expression.slice(state.cursor);state.cursor+=text.length;render()}
  function evaluate(){
    if(!state.expression)return;try{const v=E.evaluate(state.expression,{angle:state.angle,vars:evalVars()});setResult(v);state.history.push(state.expression);state.historyIndex=state.history.length}catch(err){showError(err)}render();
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
    if(action==='mode'){state.storePending=false;state.recallPending=false;showModeMenu();return}if(action==='on'){state.powered=true;state.expression='';state.cursor=0;state.result='';state.constVars={};state.storePending=false;state.recallPending=false;render();return}if(action==='off'){state.powered=false;state.storePending=false;state.recallPending=false;render();return}
    if(action==='ac'){state.expression='';state.cursor=0;state.result='';state.constVars={};state.menu=false;state.storePending=false;state.recallPending=false;menuEl.hidden=true;render();return}if(action==='del'){if(state.cursor>0){state.expression=state.expression.slice(0,state.cursor-1)+state.expression.slice(state.cursor);state.cursor--}state.result='';render();return}
    if(action==='equals'){evaluate();return}if(action==='sd'){if(state.lastValue instanceof E.Complex)return;try{state.fraction=!state.fraction;state.result=state.fraction?E.fraction(state.lastValue).toString():format(state.lastValue)}catch(err){showError(err)}render();return}
    if(action==='sign'){insert(!state.expression||/[+\-*/^(,=]$/.test(state.expression)?'-':'*(-1)');return}if(action==='angle'){state.angle=state.angle==='DEG'?'RAD':state.angle==='RAD'?'GRA':'DEG';render();return}
    if(action==='setup'){beginLcdInput('SETUP',[{label:'1:Deg 2:Rad 3:Gra'}],([a])=>{state.angle={1:'DEG',2:'RAD',3:'GRA'}[a]||state.angle});return}
    if(action==='left'||action==='right'){state.cursor=Math.max(0,Math.min(state.expression.length,state.cursor+(action==='left'?-1:1)));render();return}if(action==='up'||action==='down'){if(!state.history.length)return;state.historyIndex=Math.max(0,Math.min(state.history.length-1,state.historyIndex+(action==='up'?-1:1)));state.expression=state.history[state.historyIndex];state.cursor=state.expression.length;state.result='';render();return}
    if(action==='clr'){state.vars={a:0,b:0,c:0,d:0,e:0,f:0,m:0,x:0,y:0};state.ans=0;state.expression='';state.cursor=0;state.result='Memory Cleared';render();return}
    if(action==='sto'){state.storePending=true;state.recallPending=false;state.result='';render();return}
    if(action==='rcl'){state.recallPending=true;state.storePending=false;state.result='';render();return}
    if(action==='mplus'||action==='mminus'){try{const v=state.expression?E.evaluate(state.expression,{angle:state.angle,vars:evalVars()}):state.lastValue;state.vars.m+=(action==='mplus'?1:-1)*Number(v);state.result=`M=${format(state.vars.m)}`}catch(err){showError(err)}render();return}
    if(action==='solve'){if(!state.expression)return;let expr=state.expression;if(expr.includes('=')){const [left,right]=expr.split('=');if(!left||!right){showError(new E.CalcError('Syntax ERROR'));render();return}expr=`(${left})-(${right})`}beginLcdInput('SOLVE',[{label:'X?'}],([x])=>{const solved=E.solve(expr,Number(x||0),{angle:state.angle,vars:evalVars()});state.vars.x=solved;setResult(solved);state.result=`X=${state.result}`});return}
    if(action==='calc'){if(!state.expression)return;const expr=state.expression;beginLcdInput('CALC',[{label:'X?',value:0}],([x])=>setResult(E.evaluate(expr,{angle:state.angle,vars:{...state.vars,x:Number(x)}})));return}
    if(action==='derivative'){if(!state.expression)return;const expr=state.expression;beginLcdInput('d/dx',[{label:'X?',value:0}],([x])=>setResult(E.derivative(expr,Number(x),{angle:state.angle})));return}
    if(action==='integral'){if(!state.expression)return;const expr=state.expression;beginLcdInput('∫',[{label:'Lower',value:0},{label:'Upper',value:1}],([a,b])=>setResult(E.integrate(expr,Number(a),Number(b),{angle:state.angle})));return}
    if(action==='sigma'){if(!state.expression)return;const expr=state.expression;beginLcdInput('Σ',[{label:'Start',value:1},{label:'End',value:10}],([a,b])=>setResult(E.sigma(expr,Number(a),Number(b),{angle:state.angle})));return}
    if(action==='const'){const entries=[null,['mp',1.672621777e-27],['mn',1.674927351e-27],['me',9.10938291e-31],['m_mu',1.883531475e-28],['a_0',5.291772109e-11],['h',6.62606957e-34],['mu_N',5.05078353e-27],['mu_B',9.27400968e-24],['h_bar',1.054571726e-34],['alpha',7.29735257e-3],['r_e',2.817940327e-15],['lambda_C',2.426310239e-12],['gamma_p',267522200.5],['lambda_cp',1.321409856e-15],['lambda_cn',1.319590907e-15],['R_inf',10973731.57],['u',1.660538921e-27],['mu_p',1.410606743e-26],['mu_e',-9.2847643e-24],['mu_n',-9.6623647e-27],['mu_mu',-4.49044807e-26],['F',96485.3365],['e',1.602176565e-19],['N_A',6.02214129e23],['k',1.3806488e-23],['V_m',.022710953],['R',8.3144621],['c_0',299792458],['c_1',3.74177153e-16],['c_2',.01438777],['sigma',5.670373e-8],['epsilon_0',8.854187817e-12],['mu_0',1.256637061e-6],['Phi_0',2.067833758e-15],['g',9.80665],['G_0',7.748091735e-5],['Z_0',376.7303135],['t',273.15],['G',6.67384e-11],['atm',101325]];beginLcdInput('CONST',[{label:'No. 01-40',exactDigits:2}],([n])=>{const entry=entries[Number(n)];if(!entry)throw new E.CalcError('Range ERROR');const [symbol,value]=entry;state.constVars={[symbol.toLowerCase()]:value};state.expression=symbol;state.cursor=symbol.length;state.result=''});return}
    if(action==='conv'){const conversions={1:2.54,2:1/2.54,3:.3048,4:1/.3048,5:.9144,6:1.609344,7:1/1.609344,8:28.349523125,9:.45359237,10:1/.45359237,11:101325,12:1/101325,13:.7456998716,14:1/.7456998716,15:.239005736,16:4.184};let source;try{source=state.expression?E.evaluate(state.expression,{angle:state.angle,vars:state.vars}):state.lastValue}catch(err){showError(err);render();return}beginLcdInput('CONV',[{label:'No. 01-16'}],([n])=>{if(!conversions[Number(n)])throw new E.CalcError('Range ERROR');setResult(Number(source)*conversions[Number(n)])});return}
    if(action==='eng'){try{const v=Number(state.lastValue),e=v===0?0:Math.floor(Math.log10(Math.abs(v))/3)*3;state.result=`${format(v/10**e)}×10^${e}`}catch(err){showError(err)}render();return}
    if(action==='pol'){beginLcdInput('Pol',[{label:'x',value:0},{label:'y',value:0}],([x,y])=>{x=Number(x);y=Number(y);state.result=`r=${format(Math.hypot(x,y))}, θ=${format(state.angle==='RAD'?Math.atan2(y,x):Math.atan2(y,x)*180/Math.PI)}`});return}
    if(action==='rec'){beginLcdInput('Rec',[{label:'r',value:0},{label:'θ',value:0}],([r,t])=>{r=Number(r);t=Number(t);const a=state.angle==='RAD'?t:t*Math.PI/180;state.result=`x=${format(r*Math.cos(a))}, y=${format(r*Math.sin(a))}`});return}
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
        if(state.storePending){try{const value=state.expression?E.evaluate(state.expression,{angle:state.angle,vars:evalVars()}):state.lastValue;state.vars[name]=value;state.lastValue=value;state.result=`${name.toUpperCase()}=${format(value)}`}catch(err){showError(err)}}
        else insert(name.toUpperCase());
        state.storePending=false;state.recallPending=false;clean();render();return;
      }
    }
    if(state.lcdInput&&handleLcdInput(b))return;
    if(state.alpha&&b.dataset.alpha){insert(b.dataset.alpha.toUpperCase());clean();return}
    if(state.shift&&b.dataset.shiftAction){const a=b.dataset.shiftAction;clean();special(a);return}
    if(state.shift&&b.dataset.shiftInsert){const x=b.dataset.shiftInsert;clean();insert(x);return}
    if(b.dataset.action){special(b.dataset.action);return}if(b.dataset.insert!==undefined){insert(b.dataset.insert);clean()}
  });
  document.addEventListener('pointerdown',e=>{const b=e.target.closest('button');if(b)b.classList.add('key-pressed')});
  for(const eventName of ['pointerup','pointercancel'])document.addEventListener(eventName,e=>{const b=e.target.closest('button');if(b)setTimeout(()=>b.classList.remove('key-pressed'),90)});
  document.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key==='='){evaluate();e.preventDefault();return}if(e.key==='Backspace'){special('del');e.preventDefault();return}if(e.key==='ArrowLeft'||e.key==='ArrowRight'){special(e.key==='ArrowLeft'?'left':'right');e.preventDefault();return}if(e.key==='Escape'){special('ac');return}if(/^[0-9.+\-*/^()]$/.test(e.key)){insert(e.key);e.preventDefault()}});
  render();
})();
