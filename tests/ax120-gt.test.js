const assert=require('node:assert/strict');
const fs=require('node:fs');const vm=require('node:vm');
const elements={
  '#display':{textContent:''},'#memoryFlag':{textContent:''},'#gtFlag':{textContent:''},'#operatorFlag':{textContent:''},
  '#roundMode':{value:'round',addEventListener(){}},'#decimalMode':{value:'4',addEventListener(){}}
};
const handlers={};
const document={querySelector:s=>elements[s],addEventListener:(n,f)=>handlers[n]=f};
const context={document,navigator:{vibrate(){}},addEventListener(){},console};
vm.runInNewContext(fs.readFileSync(require.resolve('../app.js'),'utf8'),context);
const press=dataset=>handlers.click({target:{closest:()=>({dataset})}});
press({digit:'1'});press({op:'+'});press({digit:'2'});press({action:'equals'});
assert.equal(elements['#gtFlag'].textContent,'GT');
for(let i=0;i<5;i++)press({action:'allclear'});
assert.equal(elements['#gtFlag'].textContent,'GT','AC를 반복해도 GT 표시가 유지되어야 함');
press({action:'gt'});
assert.equal(elements['#display'].textContent,'3.0000');
assert.equal(elements['#gtFlag'].textContent,'GT');
console.log('AX-120ST repeated AC preserves GT: passed');
