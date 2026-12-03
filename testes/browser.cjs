const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const path=require('node:path');
(async()=>{
 const browser=await chromium.launch({headless:true});
 try{
 const page=await browser.newPage();
 await page.addScriptTag({path:path.resolve(__dirname,'../dotas.js')});
 const result=await page.evaluate(()=>{
 const d=window.dotas;const initial=d.list();
 const s={sum:(a,b)=>a+b};d.extend('math',s);d.extend('consumer',()=>d.math.sum(4,5));
 let rejected=0;for(const n of ['math','extend','constructor','then','bad-name','UPPER','']){try{d.extend(n,{})}catch{rejected++}}
 for(const v of [null,1,'x',undefined]){try{d.extend('invalid',v)}catch{rejected++}}
 return {environment:d.environment,version:d.version,initial,lookup:d('math')===s,missing:d('missing')===undefined,has:d.has('math'),sum:d.consumer(),list:d.list(),rejected,invalid:d.has('invalid'),immutable:!Object.getOwnPropertyDescriptor(d,'math').writable};
 });
 assert.deepEqual(result,{environment:'browser',version:'1.0.0',initial:[],lookup:true,missing:true,has:true,sum:9,list:['math','consumer'],rejected:11,invalid:false,immutable:true});
 console.log('PASS: Chromium real — registro, chamadas entre serviços, ambiente e proteções');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
