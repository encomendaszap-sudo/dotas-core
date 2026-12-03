const {test}=require('node:test');
const assert=require('node:assert/strict');
const dotas=require('../dotas.js');
test('Node real e API',()=>{
 assert.equal(dotas.environment,'node');assert.equal(dotas.version,'1.0.0');
 assert.deepEqual(dotas.list(),[]);assert.equal(dotas('missing'),undefined);
 const service={sum:(a,b)=>a+b};assert.equal(dotas.extend('math',service),service);
 assert.equal(dotas('math'),service);assert.equal(dotas.math.sum(2,3),5);
 dotas.extend('consumer',()=>dotas.math.sum(4,5));assert.equal(dotas.consumer(),9);
 assert.equal(dotas.has('math'),true);assert.equal(dotas.has('missing'),false);
 assert.deepEqual(dotas.list(),['math','consumer']);
 for(const name of ['math','extend','constructor','then','bad-name','UPPER',''])assert.throws(()=>dotas.extend(name,{}));
 for(const value of [null,1,'x',undefined])assert.throws(()=>dotas.extend('invalid',value));
 assert.equal(dotas.has('invalid'),false);
 assert.equal(Object.getOwnPropertyDescriptor(dotas,'math').writable,false);
});
