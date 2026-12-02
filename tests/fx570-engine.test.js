const assert=require('node:assert/strict');
const E=require('../fx570-engine.js');
const approx=(actual,expected,eps=1e-8)=>assert.ok(Math.abs(actual-expected)<=eps,`${actual} != ${expected}`);

assert.equal(E.evaluate('2+3*4'),14);
assert.equal(E.evaluate('(2+3)^3'),125);
assert.equal(E.evaluate('5!'),120);
assert.equal(E.evaluate('nCr(10,3)'),120);
assert.equal(E.evaluate('nPr(6,2)'),30);
approx(E.evaluate('sin(30)',{angle:'DEG'}),0.5);
approx(E.evaluate('cos(pi)',{angle:'RAD'}),-1);
approx(E.evaluate('log(1000)'),3);
approx(E.evaluate('ln(e)'),1);
assert.equal(E.evaluate('2pi'),2*Math.PI);
assert.equal(E.fraction(0.125).toString(),'1/8');

const z=E.evaluate('(2+3i)*(1-i)');
approx(z.re,5);approx(z.im,1);
assert.equal(E.evaluate('sqrt(-4)').toString(),'2i');

approx(E.integrate('x^2',0,3),9,1e-7);
approx(E.derivative('sin(x)',0,{angle:'RAD'}),1,1e-7);
assert.equal(E.sigma('x^2',1,5),55);
approx(E.solve('x^2-2',1),Math.SQRT2,1e-9);

assert.deepEqual(E.solveLinear([[1,2],[2,3]],[3,4]).map(x=>Math.round(x)),[-1,2]);
assert.deepEqual(E.quadratic(1,-3,2).sort(),[1,2]);
const roots=E.cubic(1,-2,-1,2).map(Number).sort((a,b)=>a-b);
approx(roots[0],-1);approx(roots[1],1);approx(roots[2],2);

const s=E.stats([1,2,3,4]);approx(s.mean,2.5);approx(s.populationSD,Math.sqrt(1.25));
const reg=E.linearRegression([[1,3],[2,5],[3,7]]);approx(reg.a,1);approx(reg.b,2);approx(reg.r,1);
assert.equal(E.baseConvert('FF',16,10),'255');
assert.equal(E.baseConvert('15',10,2),'1111');
assert.deepEqual(E.table('x^2',-1,1,1).map(r=>r[1]),[1,0,1]);
assert.deepEqual(E.matrixMultiply([[1,2],[3,4]],[[2,0],[1,2]]),[[4,4],[10,8]]);
assert.equal(E.determinant([[1,2],[3,4]]),-2);
assert.equal(E.vectorDot([1,2,3],[4,5,6]),32);
assert.deepEqual(E.vectorCross([1,2,3],[4,5,6]),[-3,6,-3]);

console.log('fx-570ES PLUS 2 engine: all tests passed');
