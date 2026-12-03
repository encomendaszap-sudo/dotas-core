const {chromium}=require('playwright');
const http=require('node:http');
const fs=require('node:fs');
const path=require('node:path');
const assert=require('node:assert/strict');
(async()=>{
 let attempts=0;
 const server=http.createServer(async(req,res)=>{
  if(req.url==='/'){res.setHeader('content-type','text/html');return res.end('<html><script src="/dotas.js"></script><script src="/ajax.js"></script></html>')}
  if(['/dotas.js','/ajax.js'].includes(req.url)){res.setHeader('content-type','application/javascript');return res.end(fs.readFileSync(path.resolve(__dirname,req.url==='/dotas.js'?'../dotas.js':'../extensions/ajax.js')))}
  if(req.url==='/slow'){setTimeout(()=>res.end('slow'),500);return}
  if(req.url==='/retry'&&++attempts===1){res.writeHead(503);return res.end()}
  if(req.url==='/error'){res.writeHead(400);return res.end('bad')}
  if(req.url==='/file')return res.end('file');
  let body='';for await(const c of req)body+=c;
  res.setHeader('content-type','application/json');res.end(JSON.stringify({method:req.method,url:req.url,body,authorization:req.headers.authorization}));
 });
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 let browser;
 try{
 browser=await chromium.launch({headless:true});const page=await browser.newPage();
 await page.goto('http://127.0.0.1:'+server.address().port);
 const result=await page.evaluate(async()=>{
 const a=dotas.ajax;const check=(v,m)=>{if(!v)throw Error(m)};
 a.setup({baseURL:location.origin,token:'test'});
 check((await a.get('/echo',{params:{q:'a b'}})).data.url==='/echo?q=a+b','query');
 for(const m of ['post','put','patch']){const r=await a[m]('/echo',{x:1});check(r.data.method===m.toUpperCase()&&r.data.body==='{"x":1}','write '+m)}
 for(const m of ['delete','options'])check((await a[m]('/echo')).data.method===m.toUpperCase(),m);
 check((await a.head('/echo')).data===null,'head');
 check((await a.get('/echo')).data.authorization==='Bearer test','auth');
 check(await (await a.download('/file')).data.text()==='file','download');
 const form=new FormData();form.append('file',new Blob(['abc']),'a.txt');check((await a.upload('/echo',form)).data.body.includes('abc'),'upload');
 const rejects=async(p,code)=>{try{await p}catch(e){check(e.code===code,code);return}throw Error('expected '+code)};
 await rejects(a.get('/error'),'HTTP');await rejects(a.get('/slow',{timeout:20}),'TIMEOUT');
 const p=a.get('/slow');check(a.pending().length===1&&a.abort(p.requestId),'abort');await rejects(p,'ABORT');
 const q=a.get('/slow');check(a.abortAll()===1,'abortAll');await rejects(q,'ABORT');
 check((await a.get('/retry',{retries:1,retryDelay:1})).status===200,'retry');
 check(a.pending().length===0&&a.getConfig().baseURL===location.origin,'config');a.resetConfig();check(a.getConfig().baseURL==='','reset');
 return true;
 });assert.equal(result,true);console.log('PASS: AJAX Chromium HTTP real');
 }finally{if(browser)await browser.close();server.closeAllConnections();await new Promise(resolve=>server.close(resolve))}
})().catch(e=>{console.error(e);process.exitCode=1});
