const http=require('node:http');
const assert=require('node:assert/strict');
const dotas=require('../dotas.js');
require('../extensions/ajax.js');
const ajax=dotas.ajax;
(async()=>{
 let attempts=0;
 const server=http.createServer(async(req,res)=>{
  if(req.url==='/slow'){setTimeout(()=>res.end('slow'),500);return}
  if(req.url==='/retry'&&++attempts===1){res.writeHead(503);res.end();return}
  if(req.url==='/error'){res.writeHead(400);res.end('bad');return}
  if(req.url==='/file'){res.end('file');return}
  let body='';for await(const c of req)body+=c;
  res.setHeader('content-type','application/json');res.end(JSON.stringify({method:req.method,url:req.url,body,authorization:req.headers.authorization}));
 });
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 try{
 const baseURL='http://127.0.0.1:'+server.address().port;
 ajax.setup({baseURL,token:'test'});
 assert.equal((await ajax.get('/',{params:{q:'a b'}})).data.url,'/?q=a+b');
 assert.equal((await ajax.post('/',{x:1})).data.body,'{"x":1}');
 for(const m of ['put','patch'])assert.equal((await ajax[m]('/',{x:1})).data.method,m.toUpperCase());
 for(const m of ['delete','options'])assert.equal((await ajax[m]('/')).data.method,m.toUpperCase());
 assert.equal((await ajax.head('/')).data,null);
 assert.equal((await ajax.get('/')).data.authorization,'Bearer test');
 assert.equal(await (await ajax.download('/file')).data.text(),'file');
 const form=new FormData();form.append('file',new Blob(['abc']),'a.txt');
 assert.match((await ajax.upload('/',form)).data.body,/abc/);
 await assert.rejects(ajax.get('/error'),{code:'HTTP',status:400});
 await assert.rejects(ajax.get('/slow',{timeout:20}),{code:'TIMEOUT'});
 const p=ajax.get('/slow');assert.equal(ajax.pending().length,1);assert.equal(ajax.abort(p.requestId),true);await assert.rejects(p,{code:'ABORT'});
 const q=ajax.get('/slow');assert.equal(ajax.abortAll(),1);await assert.rejects(q,{code:'ABORT'});
 assert.equal((await ajax.get('/retry',{retries:1,retryDelay:1})).status,200);
 assert.equal(ajax.pending().length,0);assert.equal(ajax.getConfig().baseURL,baseURL);ajax.resetConfig();assert.equal(ajax.getConfig().baseURL,'');
 console.log('PASS: AJAX Node HTTP real');
 }finally{server.closeAllConnections();await new Promise(resolve=>server.close(resolve))}
})().catch(e=>{console.error(e);process.exitCode=1});
