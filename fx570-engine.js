(function(root,factory){
  const api=factory();
  if(typeof module==='object'&&module.exports)module.exports=api;
  root.FX570Engine=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(){
  'use strict';

  class CalcError extends Error { constructor(message='Math ERROR'){ super(message); this.name='CalcError'; } }
  class Complex {
    constructor(re=0,im=0){ this.re=Number(re); this.im=Number(im); }
    add(z){z=Complex.from(z);return new Complex(this.re+z.re,this.im+z.im)}
    sub(z){z=Complex.from(z);return new Complex(this.re-z.re,this.im-z.im)}
    mul(z){z=Complex.from(z);return new Complex(this.re*z.re-this.im*z.im,this.re*z.im+this.im*z.re)}
    div(z){z=Complex.from(z);const d=z.re*z.re+z.im*z.im;if(!d)throw new CalcError();return new Complex((this.re*z.re+this.im*z.im)/d,(this.im*z.re-this.re*z.im)/d)}
    neg(){return new Complex(-this.re,-this.im)}
    abs(){return Math.hypot(this.re,this.im)}
    pow(n){if(Number.isInteger(n)){let r=new Complex(1,0),b=this,k=Math.abs(n);while(k){if(k&1)r=r.mul(b);b=b.mul(b);k>>=1}return n<0?new Complex(1,0).div(r):r}const a=this.abs(),p=Math.atan2(this.im,this.re);return Complex.polar(a**n,p*n)}
    sqrt(){const r=this.abs();return new Complex(Math.sqrt((r+this.re)/2),Math.sign(this.im||1)*Math.sqrt((r-this.re)/2))}
    toString(precision=10){
      const clean=n=>Math.abs(n)<1e-12?0:Number(n.toPrecision(precision));
      const re=clean(this.re),im=clean(this.im);
      if(!im)return String(re);if(!re)return im===1?'i':im===-1?'-i':`${im}i`;
      return `${re}${im<0?'−':'+'}${Math.abs(im)===1?'':Math.abs(im)}i`;
    }
    static from(v){return v instanceof Complex?v:new Complex(v,0)}
    static polar(r,t){return new Complex(r*Math.cos(t),r*Math.sin(t))}
  }

  const isComplex=v=>v instanceof Complex;
  const real=v=>isComplex(v)?(Math.abs(v.im)<1e-12?v.re:(()=>{throw new CalcError()})()):v;
  const add=(a,b)=>isComplex(a)||isComplex(b)?Complex.from(a).add(b):a+b;
  const sub=(a,b)=>isComplex(a)||isComplex(b)?Complex.from(a).sub(b):a-b;
  const mul=(a,b)=>isComplex(a)||isComplex(b)?Complex.from(a).mul(b):a*b;
  const div=(a,b)=>isComplex(a)||isComplex(b)?Complex.from(a).div(b):(b===0?(()=>{throw new CalcError()})():a/b);
  const pow=(a,b)=>isComplex(a)||isComplex(b)?Complex.from(a).pow(real(b)):a**b;
  const neg=a=>isComplex(a)?a.neg():-a;

  function factorial(n){n=real(n);if(n<0||!Number.isInteger(n)||n>170)throw new CalcError();let r=1;for(let i=2;i<=n;i++)r*=i;return r}
  function nCr(n,r){n=real(n);r=real(r);if(!Number.isInteger(n)||!Number.isInteger(r)||n<0||r<0||r>n)throw new CalcError();r=Math.min(r,n-r);let x=1;for(let i=1;i<=r;i++)x=x*(n-r+i)/i;return x}
  function nPr(n,r){return nCr(n,r)*factorial(r)}
  function gcd(a,b){a=Math.abs(a);b=Math.abs(b);while(b){const t=b;b=a%b;a=t}return a}
  function fraction(value,maxDen=100000){
    value=real(value);if(!Number.isFinite(value))throw new CalcError();const sign=value<0?-1:1;value=Math.abs(value);
    let h1=1,h0=0,k1=0,k0=1,x=value;
    for(let i=0;i<32;i++){const a=Math.floor(x),h=a*h1+h0,k=a*k1+k0;if(k>maxDen)break;h0=h1;h1=h;k0=k1;k1=k;const f=x-a;if(f<1e-12)break;x=1/f}
    const g=gcd(h1,k1);return {numerator:sign*h1/g,denominator:k1/g,toString(){return this.denominator===1?String(this.numerator):`${this.numerator}/${this.denominator}`}};
  }
  function formatNumber(value,digits=10){
    if(isComplex(value))return value.toString(digits);
    if(!Number.isFinite(value))throw new CalcError();if(Math.abs(value)<1e-14)value=0;
    const a=Math.abs(value);if(a!==0&&(a>=1e10||a<1e-9))return value.toExponential(Math.max(1,digits-1)).replace(/\.0+e/,'e').replace(/(\.\d*?)0+e/,'$1e');
    return String(Number(value.toPrecision(digits)));
  }

  function normalize(src){return String(src).replace(/[×·]/g,'*').replace(/÷/g,'/').replace(/[−–]/g,'-').replace(/√/g,'sqrt').replace(/π/g,'pi').replace(/Ans/g,'ans').replace(/\s+/g,'')}
  function tokenize(src){
    src=normalize(src);const out=[];let i=0;
    while(i<src.length){const s=src.slice(i);let m=s.match(/^(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?/);if(m){out.push({t:'num',v:Number(m[0])});i+=m[0].length;continue}
      m=s.match(/^[A-Za-z_][A-Za-z_0-9]*/);if(m){out.push({t:'id',v:m[0].toLowerCase()});i+=m[0].length;continue}
      const ch=src[i];if('+-*/^!(),%'.includes(ch)){out.push({t:ch,v:ch});i++;continue}throw new CalcError('Syntax ERROR')
    }
    const implicit=[];const left=x=>x&&(x.t==='num'||x.t==='id'||x.t===')'||x.t==='!'||x.t==='%');const right=x=>x&&(x.t==='num'||x.t==='id'||x.t==='(');
    for(let j=0;j<out.length;j++){const a=out[j],b=out[j+1];implicit.push(a);if(left(a)&&right(b)&&!(a.t==='id'&&b.t==='('))implicit.push({t:'*',v:'*'})}
    implicit.push({t:'eof'});return implicit;
  }

  class Parser {
    constructor(src,ctx){this.tokens=tokenize(src);this.i=0;this.ctx=ctx}
    peek(t){return this.tokens[this.i].t===t} take(t){if(!this.peek(t))throw new CalcError('Syntax ERROR');return this.tokens[this.i++]}
    parse(){const v=this.expr(0);if(!this.peek('eof'))throw new CalcError('Syntax ERROR');return v}
    expr(min){
      let left=this.prefix();
      while(true){const t=this.tokens[this.i].t;if(t==='!'||t==='%'){if(50<min)break;this.i++;left=t==='!'?factorial(left):div(left,100);continue}
        const bp={'+':10,'-':10,'*':20,'/':20,'^':30}[t];if(bp===undefined||bp<min)break;this.i++;const right=this.expr(t==='^'?bp:bp+1);left=t==='+'?add(left,right):t==='-'?sub(left,right):t==='*'?mul(left,right):t==='/'?div(left,right):pow(left,right)
      }return left;
    }
    prefix(){
      if(this.peek('+')){this.i++;return this.expr(40)}if(this.peek('-')){this.i++;return neg(this.expr(40))}
      if(this.peek('num'))return this.take('num').v;
      if(this.peek('(')){this.i++;const v=this.expr(0);this.take(')');return v}
      if(this.peek('id')){
        const id=this.take('id').v;if(this.peek('(')){this.i++;const args=[];if(!this.peek(')')){do{args.push(this.expr(0));if(!this.peek(','))break;this.i++}while(true)}this.take(')');return this.call(id,args)}
        if(id==='pi')return Math.PI;if(id==='e')return Math.E;if(id==='i')return new Complex(0,1);
        if(Object.prototype.hasOwnProperty.call(this.ctx.vars,id))return this.ctx.vars[id];throw new CalcError('Variable ERROR')
      }throw new CalcError('Syntax ERROR');
    }
    call(id,a){
      const angle=this.ctx.angle||'DEG',toRad=x=>angle==='DEG'?x*Math.PI/180:angle==='GRA'?x*Math.PI/200:x,fromRad=x=>angle==='DEG'?x*180/Math.PI:angle==='GRA'?x*200/Math.PI:x;
      const unary=(f)=>{if(a.length!==1)throw new CalcError('Argument ERROR');return f(real(a[0]))};
      const f={sin:()=>unary(x=>Math.sin(toRad(x))),cos:()=>unary(x=>Math.cos(toRad(x))),tan:()=>unary(x=>Math.tan(toRad(x))),asin:()=>unary(x=>fromRad(Math.asin(x))),acos:()=>unary(x=>fromRad(Math.acos(x))),atan:()=>unary(x=>fromRad(Math.atan(x))),sinh:()=>unary(Math.sinh),cosh:()=>unary(Math.cosh),tanh:()=>unary(Math.tanh),sqrt:()=>{if(a.length!==1)throw new CalcError();return isComplex(a[0])?a[0].sqrt():(a[0]<0?new Complex(a[0],0).sqrt():Math.sqrt(a[0]))},cbrt:()=>unary(Math.cbrt),root:()=>pow(a[1],div(1,a[0])),frac:()=>div(a[0],a[1]),dms:()=>a[0],abs:()=>a.length===1?(isComplex(a[0])?a[0].abs():Math.abs(a[0])):(()=>{throw new CalcError()})(),ln:()=>unary(Math.log),log:()=>a.length===1?Math.log10(real(a[0])):Math.log(real(a[1]))/Math.log(real(a[0])),exp:()=>unary(Math.exp),pow10:()=>unary(x=>10**x),fact:()=>factorial(a[0]),ncr:()=>nCr(a[0],a[1]),npr:()=>nPr(a[0],a[1]),rnd:()=>unary(x=>Number(x.toPrecision(10))),floor:()=>unary(Math.floor),ceil:()=>unary(Math.ceil)}[id];
      if(!f)throw new CalcError('Function ERROR');const v=f();if(typeof v==='number'&&!Number.isFinite(v))throw new CalcError();return v;
    }
  }
  function evaluate(expr,options={}){return new Parser(expr,{angle:options.angle||'DEG',vars:{ans:0,...(options.vars||{})}}).parse()}

  function integrate(expr,a,b,options={}){a=Number(a);b=Number(b);const n=options.steps||1000,h=(b-a)/n;let s=0;for(let i=0;i<=n;i++){const x=a+i*h,y=real(evaluate(expr,{...options,vars:{...(options.vars||{}),x}}));s+=(i===0||i===n?1:i%2?4:2)*y}return s*h/3}
  function derivative(expr,x,options={}){const h=Math.cbrt(Number.EPSILON)*Math.max(1,Math.abs(x));const vars=options.vars||{};return (real(evaluate(expr,{...options,vars:{...vars,x:x+h}}))-real(evaluate(expr,{...options,vars:{...vars,x:x-h}})))/(2*h)}
  function sigma(expr,start,end,options={}){start=Math.trunc(start);end=Math.trunc(end);if(end-start>100000)throw new CalcError();let s=0;for(let x=start;x<=end;x++)s+=real(evaluate(expr,{...options,vars:{...(options.vars||{}),x}}));return s}
  function solve(expr,guess=0,options={}){let x=Number(guess);for(let i=0;i<80;i++){const y=real(evaluate(expr,{...options,vars:{...(options.vars||{}),x}}));if(Math.abs(y)<1e-12)return x;const d=derivative(expr,x,options);if(!Number.isFinite(d)||Math.abs(d)<1e-14)x+=0.1;else x-=y/d;if(!Number.isFinite(x))throw new CalcError('Can’t Solve')}throw new CalcError('Can’t Solve')}

  function solveLinear(matrix,vector){const n=vector.length,a=matrix.map((r,i)=>r.map(Number).concat(Number(vector[i])));for(let c=0;c<n;c++){let p=c;for(let r=c+1;r<n;r++)if(Math.abs(a[r][c])>Math.abs(a[p][c]))p=r;[a[c],a[p]]=[a[p],a[c]];if(Math.abs(a[c][c])<1e-12)throw new CalcError('No Solution');const q=a[c][c];for(let j=c;j<=n;j++)a[c][j]/=q;for(let r=0;r<n;r++)if(r!==c){const k=a[r][c];for(let j=c;j<=n;j++)a[r][j]-=k*a[c][j]}}return a.map(r=>r[n])}
  function quadratic(a,b,c){if(Math.abs(a)<1e-14)return solveLinear([[b]],[ -c ]);const d=b*b-4*a*c;if(d>=0)return [(-b+Math.sqrt(d))/(2*a),(-b-Math.sqrt(d))/(2*a)];const s=Math.sqrt(-d);return [new Complex(-b/(2*a),s/(2*a)),new Complex(-b/(2*a),-s/(2*a))]}
  function cubic(a,b,c,d){if(Math.abs(a)<1e-14)return quadratic(b,c,d);b/=a;c/=a;d/=a;const p=c-b*b/3,q=2*b*b*b/27-b*c/3+d,disc=q*q/4+p*p*p/27,off=-b/3;if(disc>=0){const u=Math.cbrt(-q/2+Math.sqrt(disc)),v=Math.cbrt(-q/2-Math.sqrt(disc)),x=u+v+off,re=-(u+v)/2+off,im=Math.sqrt(3)*(u-v)/2;return [x,new Complex(re,im),new Complex(re,-im)]}const r=2*Math.sqrt(-p/3),phi=Math.acos((3*q/(2*p))*Math.sqrt(-3/p));return [0,1,2].map(k=>r*Math.cos((phi+2*k*Math.PI)/3)+off)}

  function stats(values){const v=values.map(Number).filter(Number.isFinite),n=v.length;if(!n)throw new CalcError('Data ERROR');const sum=v.reduce((a,b)=>a+b,0),mean=sum/n,ss=v.reduce((a,x)=>a+(x-mean)**2,0);return {n,sum,sumSq:v.reduce((a,x)=>a+x*x,0),mean,populationSD:Math.sqrt(ss/n),sampleSD:n>1?Math.sqrt(ss/(n-1)):NaN,min:Math.min(...v),max:Math.max(...v)} }
  function linearRegression(points){const n=points.length;if(n<2)throw new CalcError('Data ERROR');const sx=points.reduce((s,p)=>s+p[0],0),sy=points.reduce((s,p)=>s+p[1],0),sxx=points.reduce((s,p)=>s+p[0]*p[0],0),syy=points.reduce((s,p)=>s+p[1]*p[1],0),sxy=points.reduce((s,p)=>s+p[0]*p[1],0),den=n*sxx-sx*sx;if(!den)throw new CalcError();const b=(n*sxy-sx*sy)/den,a=(sy-b*sx)/n,r=(n*sxy-sx*sy)/Math.sqrt((n*sxx-sx*sx)*(n*syy-sy*sy));return {a,b,r}}
  function baseConvert(value,from,to,bits=32){let n=parseInt(String(value),from);if(Number.isNaN(n))throw new CalcError('Syntax ERROR');if(n>=2**(bits-1))n-=2**bits;if(to===10)return String(n);return (n<0?n+2**bits:n).toString(to).toUpperCase()}
  function bitwise(a,op,b,bits=32){a=Number(a)|0;b=Number(b)|0;const r=op==='and'?a&b:op==='or'?a|b:op==='xor'?a^b:op==='xnor'?~(a^b):op==='not'?~a:op==='neg'?-a:(()=>{throw new CalcError()})();return bits===16?r&0xffff:r|0}
  function table(expr,start,end,step,options={}){start=Number(start);end=Number(end);step=Number(step);if(!step||(end-start)/step<0)throw new CalcError('Range ERROR');const out=[];for(let x=start;step>0?x<=end+1e-12:x>=end-1e-12;x+=step){if(out.length>=30)throw new CalcError('Range ERROR');out.push([x,evaluate(expr,{...options,vars:{...(options.vars||{}),x}})])}return out}
  function matrixMultiply(a,b){if(!a.length||a[0].length!==b.length)throw new CalcError('Dimension ERROR');return a.map(r=>b[0].map((_,j)=>r.reduce((s,x,k)=>s+x*b[k][j],0)))}
  function determinant(m){const n=m.length;if(!n||m.some(r=>r.length!==n))throw new CalcError('Dimension ERROR');const a=m.map(r=>r.slice()),sign={v:1};let det=1;for(let c=0;c<n;c++){let p=c;for(let r=c+1;r<n;r++)if(Math.abs(a[r][c])>Math.abs(a[p][c]))p=r;if(Math.abs(a[p][c])<1e-12)return 0;if(p!==c){[a[p],a[c]]=[a[c],a[p]];sign.v*=-1}det*=a[c][c];for(let r=c+1;r<n;r++){const k=a[r][c]/a[c][c];for(let j=c;j<n;j++)a[r][j]-=k*a[c][j]}}return det*sign.v}
  function vectorDot(a,b){if(a.length!==b.length)throw new CalcError('Dimension ERROR');return a.reduce((s,x,i)=>s+x*b[i],0)}
  function vectorCross(a,b){if(a.length!==3||b.length!==3)throw new CalcError('Dimension ERROR');return [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]}

  return {CalcError,Complex,evaluate,formatNumber,fraction,factorial,nCr,nPr,integrate,derivative,sigma,solve,solveLinear,quadratic,cubic,stats,linearRegression,baseConvert,bitwise,table,matrixMultiply,determinant,vectorDot,vectorCross};
});
