/**
 * 01 — Documentação e instruções do agente
 * SERVIÇO: dotas.ajax | VERSÃO: 1.0.0
 * FINALIDADE: transporte HTTP independente, browser e Node >=22, fetch nativo.
 * AGENTE: preserve contratos, não misture regras de negócio, não grave segredos.
 * Dependência: dotas.js carregado antes no browser; CommonJS resolve automaticamente.
 * API: ajax(url, options) ou ajax({url,...options}); Promise com requestId.
 * Options: method, baseURL, params, headers, token, data, body, timeout (ms),
 * retries (0 por padrão), retryDelay (ms), responseType (auto/json/text/blob/arrayBuffer),
 * signal, credentials, redirect. Timeout cobre corpo e tentativas.
 * get/head/options/delete(url, options); post/put/patch/upload(url,data,options);
 * download(url,options): Blob por padrão; upload aceita FormData/Blob.
 * setup(options), getConfig(), resetConfig(): configurações por contexto.
 * abort(id), abortAll(), pending(): cancelamento e inspeção sem expor credenciais.
 * Retorno: {id,status,ok,url,headers,data}; erro: Error com code, status e response.
 * Retry apenas GET/HEAD/OPTIONS em falha de rede ou HTTP 429/502/503/504.
 * Tokens padrão exigem baseURL e não são enviados a outra origem.
 * CORS e cookies seguem fetch; sem progresso percentual de upload.
 * Exemplo: await dotas.ajax.post('/clientes',{nome:'Ana'});
 * TESTES: integração HTTP local em Node e Chromium; evidência via Actions.
 * HISTÓRICO: 1.0.0 — implementação inicial.
 */
(function(root){
 "use strict";
 const dotas=typeof module!=="undefined"&&module.exports?require("../dotas.js"):root.dotas;
 if(!dotas)throw new Error("Carregue Dotas Core primeiro");
 // 02 — Configurações e constantes
 const defaults={baseURL:"",timeout:30000,retries:0,retryDelay:300,responseType:"auto",headers:{}};
 let config={...defaults,headers:{}};
 const active=new Map();
 const keys=["baseURL","timeout","retries","retryDelay","responseType","headers","token","credentials","redirect"];
 const types=["auto","json","text","blob","arrayBuffer"];
 // 03 — Funções privadas universais
 function validate(o){
  for(const k of ["timeout","retries","retryDelay"])if(!Number.isSafeInteger(o[k])||o[k]<0)throw new TypeError(k+" inválido");
  if(o.retries>10||o.timeout>2147483647||o.retryDelay>2147483647)throw new RangeError("Limite excedido");
  if(!types.includes(o.responseType))throw new TypeError("responseType inválido");
 }
 function snapshot(){return {...config,headers:Object.fromEntries(new Headers(config.headers))}}
 function setup(o={}){
  for(const k of Object.keys(o))if(!keys.includes(k))throw new TypeError("Configuração inválida: "+k);
  const next={...config,...o,headers:Object.fromEntries(new Headers(o.headers??config.headers))};
  validate(next);
  if((next.token||new Headers(next.headers).has("authorization"))&&!next.baseURL)throw new Error("Autenticação padrão exige baseURL");
  if(next.baseURL){const u=new URL(next.baseURL,root.location?.href);if(!["http:","https:"].includes(u.protocol))throw new TypeError("baseURL inválida")}
  config=next;return snapshot();
 }
 function error(code,message,extra={}){return Object.assign(new Error(message),{name:"DotasAjaxError",code,...extra})}
 async function execute(id,controller,url,options){
  const o={...config,...options};validate(o);
  const method=String(o.method??"GET").toUpperCase();
  if(!/^[A-Z]+$/.test(method))throw new TypeError("Método inválido");
  if(typeof url!=="string"||!url)throw new TypeError("URL obrigatória");
  const base=o.baseURL?new URL(o.baseURL,root.location?.href):root.location?.href;
  const target=new URL(url,base);
  if(!["http:","https:"].includes(target.protocol)||target.username||target.password)throw new TypeError("URL HTTP inválida");
  if(o.params)for(const [k,v] of Object.entries(o.params))for(const item of Array.isArray(v)?v:[v])if(item!=null)target.searchParams.append(k,String(item));
  const headers=new Headers(config.headers);
  const configuredOrigin=config.baseURL?new URL(config.baseURL,root.location?.href).origin:null;
  if(configuredOrigin!==target.origin){headers.delete("authorization");headers.delete("cookie");headers.delete("proxy-authorization")}
  for(const [k,v] of new Headers(options.headers))headers.set(k,v);
  const token=options.token??(configuredOrigin===target.origin?config.token:undefined);
  if(token)headers.set("authorization","Bearer "+token);
  let body=options.body;
  if(body!==undefined&&options.data!==undefined)throw new TypeError("Use body ou data");
  if(options.data!==undefined){
   const d=options.data;
   if(d instanceof FormData||d instanceof Blob||d instanceof URLSearchParams||d instanceof ArrayBuffer||ArrayBuffer.isView(d)||typeof d==="string")body=d;
   else{body=JSON.stringify(d);if(!headers.has("content-type"))headers.set("content-type","application/json")}
  }
  if(["GET","HEAD"].includes(method)&&body!=null)throw new TypeError("Método não aceita corpo");
  const external=o.signal;
  const cancel=()=>controller.abort();
  if(external?.aborted)cancel();else external?.addEventListener("abort",cancel,{once:true});
  let timedOut=false;
  const timer=o.timeout?setTimeout(()=>{timedOut=true;controller.abort()},o.timeout):null;
  active.set(id,{controller,method,startedAt:Date.now()});
  const safe=["GET","HEAD","OPTIONS"].includes(method);
  try{
   for(let attempt=0;;attempt++){
    let res;
    try{res=await fetch(target,{method,headers,body,signal:controller.signal,credentials:o.credentials,redirect:o.redirect??"error"})}
    catch(e){if(controller.signal.aborted)throw e;if(!safe||attempt>=o.retries)throw error("NETWORK","Falha de comunicação",{cause:e});}
    if(res&&!(safe&&attempt<o.retries&&[429,502,503,504].includes(res.status))){
     const type=o.responseType==="auto"?(/json/i.test(res.headers.get("content-type")??"")?"json":"text"):o.responseType;
     let data=null;
     if(method!=="HEAD"&&![204,205,304].includes(res.status)){
      try{if(type==="json"){const t=await res.text();data=t?JSON.parse(t):null}else data=await res[type]()}
      catch(e){if(controller.signal.aborted)throw e;if(res.ok)throw error("PARSE","Resposta inválida",{status:res.status,cause:e})}
     }
     const result={id,status:res.status,ok:res.ok,url:res.url,headers:Object.fromEntries(res.headers),data};
     if(!res.ok)throw error("HTTP","HTTP "+res.status,{status:res.status,response:result});
     return result;
    }
    if(res)await res.body?.cancel();
    await new Promise((resolve,reject)=>{
     if(controller.signal.aborted)return reject(error("ABORT","Cancelado"));
     const stop=()=>{clearTimeout(t);reject(error("ABORT","Cancelado"))};
     const t=setTimeout(()=>{controller.signal.removeEventListener("abort",stop);resolve()},o.retryDelay);
     controller.signal.addEventListener("abort",stop,{once:true});
    });
   }
  }catch(e){if(controller.signal.aborted)throw error(timedOut?"TIMEOUT":"ABORT",timedOut?"Tempo limite excedido":"Requisição cancelada",{id});throw e}
  finally{clearTimeout(timer);external?.removeEventListener("abort",cancel);active.delete(id)}
 }
 // 04 — Recursos exclusivos do front-end
 // Nenhum: fetch e tipos de dados são compartilhados.
 // 05 — Recursos exclusivos do back-end
 // Nenhum: fetch nativo do Node.js atende ao contrato universal.
 // 06 — Funções públicas
 function ajax(url,options={}){
  if(url&&typeof url==="object"){options=url;url=options.url}
  const id=root.crypto.randomUUID(), controller=new AbortController();
  const promise=execute(id,controller,url,options);
  Object.defineProperty(promise,"requestId",{value:id});
  return promise;
 }
 for(const method of ["get","head","options","delete"])ajax[method]=(url,o={})=>ajax(url,{...o,method:method.toUpperCase()});
 for(const method of ["post","put","patch"])ajax[method]=(url,data,o={})=>ajax(url,{...o,method:method.toUpperCase(),data});
 ajax.upload=(url,data,o={})=>ajax(url,{...o,method:o.method??"POST",data});
 ajax.download=(url,o={})=>ajax(url,{...o,method:"GET",responseType:o.responseType??"blob"});
 ajax.setup=setup;ajax.getConfig=snapshot;ajax.resetConfig=()=>{config={...defaults,headers:{}};return snapshot()};
 ajax.abort=id=>{const r=active.get(id);if(!r)return false;r.controller.abort();return true};
 ajax.abortAll=()=>{const n=active.size;for(const r of active.values())r.controller.abort();return n};
 ajax.pending=()=>Array.from(active,([id,r])=>({id,method:r.method,startedAt:r.startedAt}));
 // 07 — Registro e exportação
 dotas.extend("ajax",ajax);
 if(typeof module!=="undefined"&&module.exports)module.exports=ajax;
})(globalThis);
