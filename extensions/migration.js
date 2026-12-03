/**
 * 01 — Documentação e agente
 * SERVIÇO: dotas.migration | VERSÃO: 1.0.5
 * Gerenciador universal; sem SQL próprio. Adaptadores confiáveis são responsáveis
 * por persistência, bloqueio distribuído, atomicidade e recuperação.
 * AGENTE: nunca simule execução; preserve dados; não execute DDL na carga.
 * Manifesto JSON: {version:string,tables:object,views?:object,triggers?:object}.
 * Migração JSON: {id:string,version:string,dependsOn?:string[],up:operation[],down?:operation[]}.
 * Operação: {type:string,args:array}; adaptador valida semântica e dialeto.
 * API: funções de registro/consulta locais síncronas; checksum e I/O assíncronos.
 * init({adapter, ...config}); registerAdapter(name,adapter); configure(options).
 * Adaptador obrigatório: capabilities, getSchema(), getMigrationHistory(),
 * withLock(async callback), applyMigration(definition, direction, context).
 * applyMigration deve registrar histórico durável e verificar pós-condições;
 * falhas parciais devem bloquear novas execuções até recuperação explícita.
 * Métodos opcionais delegados recebem os argumentos originais; ausência rejeita.
 * Planos vinculados ao checksum e à estrutura observada; aprovação local não
 * substitui autorização no servidor. Operações destrutivas exigem aprovação explícita.
 * Índices: {nome:{columns:[nomeColuna]}}; relações: {nome:{columns:[nomeColuna],references:{table,columns}}}.
 * Restrições: mapa de definições; semântica específica validada pelo adaptador.
 * API PÚBLICA — parâmetros e retornos
 * P = Promise; erros rejeitam P ou lançam Error com code. JSON inválido pode
 * lançar erro nativo. Consultas de banco exigem adaptador selecionado.
 * init(options={}) -> config; configure({adapter}) -> config; getConfig() -> config.
 * close() -> P<void>; encerra adaptador opcional e invalida planos.
 * getContract() -> objeto; getContractVersion() -> string; validateContract(manifest) -> true.
 * checkCompatibility(manifest) -> P<resultado do adaptador>.
 * createManifest(manifest) -> cópia; registerManifest(manifest) -> cópia e registra.
 * getManifest() -> objeto|null; updateManifest(manifest) -> cópia e substitui.
 * validateManifest(manifest) -> true; normalizeManifest(manifest) -> JSON ordenado.
 * getManifestVersion() -> string|null; getManifestChecksum() -> P<string SHA-256>.
 * registerAdapter(name,adapter) -> nome; removeAdapter(name) -> boolean.
 * getAdapter(name) -> metadados|null; listAdapters() -> nomes.
 * validateAdapter(adapter) -> true; getCapabilities() -> objeto.
 * getSchema() -> P<estrutura>; getSchemaVersion() -> P<string|null>.
 * listTables() -> P<string[]>; describeTable(name) -> P<objeto|null>.
 * listColumns(name), listIndexes(name), listConstraints(name), listRelations(name)
 * -> P<mapa>; listViews(), listTriggers() -> P<mapa>.
 * compareSchema(expected=manifest,actual?) -> P<diferenças>.
 * detectDrift(), getDifferences() -> P<diferenças>; generateMigration() -> P<proposta do adaptador>.
 * createMigration(definition) -> cópia; registerMigration(definition) -> cópia registrada.
 * removeMigration(id) -> P<boolean>; protege histórico e dependências.
 * getMigration(id) -> definição|null; listMigrations() -> definições.
 * validateMigration(definition), validateMigrations() -> true.
 * getPendingMigrations() -> P<definições>; getAppliedMigrations() -> P<registros>.
 * getFailedMigrations() -> P<registros históricos de falha>.
 * getMigrationStatus(id) -> P<registro>; getMigrationHistory() -> P<registros>.
 * resolveDependencies() -> definições ordenadas; verifyChecksum(definition,hash) -> P<boolean>.
 * createPlan(ids[]) -> P<plano>; validatePlan(id) -> P<boolean>.
 * previewMigration(id) -> definição|null; dryRun(ids?) -> P<plano sem escrita no banco>.
 * analyzeRisk(operations[]) -> high|low; approvePlan(id,{allowDestructive:false}) -> plano.
 * executePlan(id|plano) -> P<{total,completed}>; exige aprovação e bloqueio.
 * runMigration(id), migrate(), migrateTo(version) -> P<plano>, NÃO executam.
 * retryMigration(id) -> P<plano> se adaptador confirmar segurança.
 * resumeMigration(id) -> P<proposta de recuperação do adaptador>.
 * cancelMigration() -> boolean; solicita abort, não garante interrupção de DDL.
 * Operações abaixo recebem argumentos JSON conforme contrato do adaptador,
 * retornam {type,args}, não executam SQL. Assinaturas sugeridas:
 * createTable(table,definition); alterTable(table,changes); dropTable(table).
 * renameTable(table,newName); addColumn(table,column,definition).
 * removeColumn(table,column); renameColumn(table,column,newName).
 * alterColumn(table,column,definition); createIndex(table,name,definition).
 * dropIndex(table,name); addConstraint(table,definition); removeConstraint(table,name).
 * createView(name,definition); dropView(name); createTrigger(name,definition).
 * dropTrigger(name); executeNative(command,parameters?).
 * rollback(count=1), rollbackMigration(id), rollbackTo(version) -> P<plano>.
 * canRollback(id) -> P<boolean>; não garante reversibilidade física.
 * createCheckpoint(...args), listCheckpoints(...args), restoreCheckpoint(...args),
 * backup(...args), restore(...args), verifyBackup(...args), recover(...args)
 * -> P<resultado do adaptador>; parâmetros específicos do adaptador.
 * lock(...args), unlock(...args), isLocked(...args), getLockInfo(...args)
 * -> P<resultado do adaptador>; não substituem withLock na execução.
 * validateOperation(operation) -> true; checkIntegrity() -> P<resultado do adaptador>.
 * audit() -> P<{differences,history,integrity}>; getAuditLog() -> registros locais.
 * getStatus() -> {busy,adapter,manifest}; getProgress() -> progresso|null.
 * getErrors() -> erros locais; getExecutionHistory() -> P<histórico do banco>.
 * importManifest(JSON|string) -> manifesto registrado; exportManifest() -> string JSON.
 * importMigrations(array|string) -> quantidade; exportMigrations() -> string JSON.
 * exportHistory() -> P<string JSON>.
 * Erros principais: CONFIG, ADAPTER, JSON, MANIFEST, MIGRATION, OPERATION,
 * DUPLICATE, DEPENDENCY, CYCLE, HISTORY, DRIFT, PLAN, APPROVAL, STALE,
 * BUSY, ABORT, RECOVERY, VERIFY, ROLLBACK, VERSION, UNSUPPORTED.
 * Registro, planos e auditoria local são voláteis; histórico durável é do adaptador.
 * HISTÓRICO: 1.0.5 — confirmação após liberação do bloqueio e invalidação em falha.
 * 1.0.4 — validação de referências estruturais.
 * 1.0.3 — proteção durante fechamento e invalidação após recuperação; estado mais recente do histórico.
 * 1.0.2 — invalidação de planos após mudanças de configuração e registros.
 * 1.0.1 — validação JSON, colunas, risco conservador e checksums.
 * Limites: sem adaptadores reais nesta versão inicial; testes de contrato não
 * comprovam atomicidade, persistência ou compatibilidade de bancos.
 */
(function(root){
"use strict";
const dotas=typeof module!=="undefined"&&module.exports?require("../dotas.js"):root.dotas;
if(!dotas)throw Error("Carregue Dotas Core primeiro");
// 02 — Configurações e constantes
const adapters=new Map(), migrations=new Map(), plans=new Map(), auditLog=[];
let config={adapter:null},manifest=null,busy=false,progress=null,controller=null,revision=0;
const structural=["createTable","alterTable","dropTable","renameTable","addColumn","removeColumn","renameColumn","alterColumn","createIndex","dropIndex","addConstraint","removeConstraint","createView","dropView","createTrigger","dropTrigger","executeNative"];
const required=["getSchema","getMigrationHistory","withLock","applyMigration"];
const contract=Object.freeze({version:"1.0.0",required:Object.freeze(required.slice())});
// 03 — Funções privadas universais
const fail=(code,message)=>{throw Object.assign(Error(message),{code})};
const clone=x=>JSON.parse(JSON.stringify(x));
const identifier=x=>typeof x==="string"&&/^[A-Za-z_][A-Za-z0-9_]*$/.test(x)&&!["__proto__","constructor","prototype"].includes(x);
function jsonValue(x,seen=new Set()){
 if(x===null||typeof x==="string"||typeof x==="boolean"||(typeof x==="number"&&Number.isFinite(x)))return;
 if(typeof x!=="object"||seen.has(x)||(!Array.isArray(x)&&![Object.prototype,null].includes(Object.getPrototypeOf(x))))fail("JSON","Definição não serializável");
 seen.add(x);for(const [k,v] of Object.entries(x)){if(["__proto__","constructor","prototype"].includes(k))fail("JSON","Chave reservada");jsonValue(v,seen)}seen.delete(x);
}
const object=x=>x!==null&&typeof x==="object"&&!Array.isArray(x);
const canonical=x=>Array.isArray(x)?x.map(canonical):object(x)?Object.fromEntries(Object.keys(x).sort().map(k=>[k,canonical(x[k])])):x;
const checksum=async x=>Array.from(new Uint8Array(await root.crypto.subtle.digest("SHA-256",new TextEncoder().encode(JSON.stringify(canonical(x))))),b=>b.toString(16).padStart(2,"0")).join("");
const idle=()=>{if(busy)fail("BUSY","Execução ativa")};
const changed=()=>{revision++;plans.clear()};
const adapter=()=>adapters.get(config.adapter)||fail("ADAPTER","Adaptador não selecionado");
const call=async(name,...args)=>{const a=adapter();if(typeof a[name]!=="function")fail("UNSUPPORTED",name);return a[name](...args)};
const record=(type,data)=>{auditLog.push({type,time:new Date().toISOString(),...data})};
// Índices e relações opcionais usam mapas de nomes para definições.
function validateReferences(tables){
 for(const [name,t] of Object.entries(tables)){
  for(const group of ["indexes","relations","constraints"]){
   if(t[group]===undefined)continue;
   if(!object(t[group]))fail("MANIFEST","Mapa inválido: "+name+"."+group);
   for(const [key,def] of Object.entries(t[group])){
    if(!identifier(key)||!object(def))fail("MANIFEST","Definição inválida: "+key);
    if(group==="indexes"||group==="relations"||def.columns!==undefined){
     if(!Array.isArray(def.columns)||!def.columns.length||new Set(def.columns).size!==def.columns.length||!def.columns.every(c=>typeof c==="string"&&Object.hasOwn(t.columns,c)))fail("MANIFEST","Colunas inválidas: "+key);
    }
    if(group==="relations"){
     const ref=def.references;
     if(!object(ref)||typeof ref.table!=="string"||!Object.hasOwn(tables,ref.table)||!Array.isArray(ref.columns)||ref.columns.length!==def.columns.length||!ref.columns.every(c=>typeof c==="string"&&Object.hasOwn(tables[ref.table].columns,c)))fail("MANIFEST","Referência inválida: "+key);
    }
   }
  }
 }
}
const validManifest=m=>{jsonValue(m);if(!object(m)||typeof m.version!=="string"||!m.version||!object(m.tables))fail("MANIFEST","Manifesto inválido");for(const [name,t] of Object.entries(m.tables)){if(!identifier(name)||!object(t)||!object(t.columns)||!Object.keys(t.columns).length)fail("MANIFEST","Tabela inválida: "+name);for(const [column,def] of Object.entries(t.columns)){if(!identifier(column)||!object(def)||typeof def.type!=="string"||!def.type.trim())fail("MANIFEST","Coluna inválida: "+column)}}validateReferences(m.tables);return true};
const validOperation=o=>{jsonValue(o);if(!object(o)||!structural.includes(o.type)||!Array.isArray(o.args))fail("OPERATION","Operação inválida");return true};
const validMigration=m=>{jsonValue(m);if(!object(m)||typeof m.id!=="string"||!m.id||typeof m.version!=="string"||!m.version||!Array.isArray(m.up)||!m.up.length||!Array.isArray(m.dependsOn??[])||!(m.dependsOn??[]).every(x=>typeof x==="string"))fail("MIGRATION","Migração inválida");m.up.forEach(validOperation);if(m.down!==undefined){if(!Array.isArray(m.down))fail("MIGRATION","down inválido");m.down.forEach(validOperation)}return true};
const ordered=()=>{const result=[],seen=new Set(),visiting=new Set();function visit(id){if(seen.has(id))return;if(visiting.has(id))fail("CYCLE",id);const m=migrations.get(id)||fail("DEPENDENCY",id);visiting.add(id);for(const d of m.dependsOn??[])visit(d);visiting.delete(id);seen.add(id);result.push(m)}for(const id of migrations.keys())visit(id);return result};
const history=async()=>{const h=await call("getMigrationHistory");if(!Array.isArray(h))fail("HISTORY","Histórico inválido");return h};
const applied=async()=>{const map=new Map();for(const h of await history()){if(h.status==="applied")map.set(h.id,h);if(h.status==="rolledBack")map.delete(h.id)}return map};
const pending=async()=>{const a=await applied();for(const [id,h] of a){const m=migrations.get(id);if(!m||h.checksum!==await checksum(m))fail("DRIFT","Histórico divergente: "+id)}return ordered().filter(m=>!a.has(m.id))};
const risk=ops=>ops.length?"high":"low"; // Conservador até análise específica do adaptador.
const diff=(expected,actual)=>{const out=[];for(const group of ["tables","views","triggers"]){const e=expected[group]??{},a=actual[group]??{};for(const k of new Set([...Object.keys(e),...Object.keys(a)])){if(!Object.hasOwn(a,k))out.push({group,name:k,kind:"missing"});else if(!Object.hasOwn(e,k))out.push({group,name:k,kind:"extra"});else if(JSON.stringify(canonical(e[k]))!==JSON.stringify(canonical(a[k])))out.push({group,name:k,kind:"changed"})}}return out};
async function makePlan(ids,direction="up"){
 idle();if(!Array.isArray(ids)||!["up","down"].includes(direction))fail("PLAN","Plano inválido");const selected=config.adapter,stamp=revision;await pending();const a=await applied();const list=ids.map(id=>migrations.get(id)||fail("MIGRATION",id));
 if(new Set(ids).size!==ids.length)fail("PLAN","IDs duplicados");
 const state=new Set(a.keys());
 for(const m of list){if(direction==="up"){if(state.has(m.id)||!(m.dependsOn??[]).every(d=>state.has(d)))fail("PLAN","Ordem inválida: "+m.id);state.add(m.id)}else{if(!state.has(m.id)||!m.down?.length||ordered().some(x=>state.has(x.id)&&(x.dependsOn??[]).includes(m.id)))fail("ROLLBACK",m.id);state.delete(m.id)}}
 const ops=list.flatMap(m=>m[direction]);const p={id:root.crypto.randomUUID(),adapter:config.adapter,direction,ids:ids.slice(),schema:await checksum(await call("getSchema")),history:await checksum(await history()),definitions:await checksum(list),risk:risk(ops),approved:false};
 idle();if(selected!==config.adapter||stamp!==revision)fail("STALE","Adaptador alterado");plans.set(p.id,p);return clone(p);
}
async function execute(id){
 idle();const p=plans.get(typeof id==="string"?id:id?.id)||fail("PLAN","Plano inexistente");
 if(!p.approved||p.adapter!==config.adapter)fail("APPROVAL","Plano não autorizado");
 busy=true;controller=new AbortController();progress={total:p.ids.length,completed:0};
 const confirmed=[];let invoked=false;
 try{await call("withLock",async()=>{if(invoked)fail("LOCK","Callback duplicado");invoked=true;
 await pending();const list=p.ids.map(x=>migrations.get(x)||fail("MIGRATION",x));
 if(p.schema!==await checksum(await call("getSchema"))||p.history!==await checksum(await history())||p.definitions!==await checksum(list))fail("STALE","Plano desatualizado");
 for(const m of list){if(controller.signal.aborted)fail("ABORT","Cancelado entre migrações");const h=await history();const latestById=new Map(h.map(x=>[x.id,x]));if(Array.from(latestById.values()).some(x=>["partial","running","unknown"].includes(x.status)))fail("RECOVERY","Recuperação necessária");
 const hash=await checksum(m);await call("applyMigration",clone(m),p.direction,{checksum:hash,signal:controller.signal,planId:p.id});
 const latest=(await history()).filter(x=>x.id===m.id).at(-1);if(latest?.status!==(p.direction==="up"?"applied":"rolledBack")||latest.checksum!==hash)fail("VERIFY","Histórico não confirmado: "+m.id);
 confirmed.push(m.id);if(!adapter().capabilities.atomicPlan)progress.completed++;}
 return true;
 });if(!invoked)fail("LOCK","Callback não executado");progress.completed=confirmed.length;for(const id of confirmed)record("migration",{id,direction:p.direction});plans.delete(p.id);return clone(progress);}catch(e){plans.delete(p.id);record("error",{code:e.code??"ERROR",message:String(e.message)});throw e}finally{busy=false;controller=null}
}
// 04 — Front-end: sem APIs exclusivas.
// 05 — Back-end: execução nativa delegada.
// 06 — Funções públicas
const api={
 init(o={}){idle();return api.configure(o)},
 configure(o={}){idle();if(!object(o)||Object.keys(o).some(k=>k!=="adapter"))fail("CONFIG","Configuração inválida");if(o.adapter!=null&&!adapters.has(o.adapter))fail("ADAPTER","Desconhecido");config={...config,...o};changed();return api.getConfig()},
 getConfig:()=>clone(config),async close(){idle();busy=true;try{if(config.adapter&&typeof adapter().close==="function")await call("close");config={adapter:null};changed()}finally{busy=false}},
 getContract:()=>clone(contract),getContractVersion:()=>contract.version,validateContract:m=>validManifest(m),
 checkCompatibility:async m=>{validManifest(m);return call("checkCompatibility",clone(m))},
 createManifest:m=>{validManifest(m);return clone(m)},registerManifest(m){idle();manifest=api.createManifest(m);changed();return clone(manifest)},getManifest:()=>clone(manifest),updateManifest:m=>api.registerManifest(m),validateManifest:validManifest,normalizeManifest:m=>{validManifest(m);return canonical(clone(m))},getManifestVersion:()=>manifest?.version??null,getManifestChecksum:()=>checksum(manifest),
 validateAdapter:a=>{if(!object(a)||!object(a.capabilities)||required.some(k=>typeof a[k]!=="function"))fail("ADAPTER","Contrato inválido");return true},
 registerAdapter(n,a){idle();if(typeof n!=="string"||!n||adapters.has(n))fail("ADAPTER","Nome inválido ou duplicado");api.validateAdapter(a);adapters.set(n,a);return n},
 removeAdapter(n){idle();if(config.adapter===n)fail("ADAPTER","Adaptador em uso");return adapters.delete(n)},getAdapter:n=>adapters.has(n)?{name:n,capabilities:clone(adapters.get(n).capabilities)}:null,listAdapters:()=>Array.from(adapters.keys()),getCapabilities:()=>clone(adapter().capabilities),
 getSchema:()=>call("getSchema"),getSchemaVersion:async()=>{const a=await applied();return Array.from(a.values()).at(-1)?.version??null},
 listTables:async()=>Object.keys((await api.getSchema()).tables??{}),describeTable:async n=>clone((await api.getSchema()).tables?.[n]??null),
 compareSchema:async(e=manifest,a)=>{validManifest(e);return diff(e,a??await api.getSchema())},detectDrift:()=>api.compareSchema(),getDifferences:()=>api.compareSchema(),
 generateMigration:async()=>call("generateMigration",clone(manifest),await api.compareSchema()),
 createMigration:m=>{validMigration(m);return clone(m)},registerMigration(m){idle();validMigration(m);if(migrations.has(m.id))fail("DUPLICATE",m.id);migrations.set(m.id,clone(m));changed();return clone(m)},
 async removeMigration(id){idle();const stamp=revision;if((await history()).some(h=>h.id===id)||Array.from(migrations.values()).some(m=>(m.dependsOn??[]).includes(id)))fail("MIGRATION","Registro protegido");idle();if(stamp!==revision)fail('STALE','Registro alterado');const removed=migrations.delete(id);if(removed)changed();return removed},
 getMigration:id=>clone(migrations.get(id)??null),listMigrations:()=>clone(Array.from(migrations.values())),validateMigration:validMigration,validateMigrations:()=>{ordered();return true},getPendingMigrations:async()=>clone(await pending()),getAppliedMigrations:async()=>clone(Array.from((await applied()).values())),getFailedMigrations:async()=>(await history()).filter(h=>["failed","partial","unknown"].includes(h.status)),getMigrationStatus:async id=>(await history()).filter(h=>h.id===id).at(-1)??{id,status:"pending"},getMigrationHistory:history,resolveDependencies:()=>clone(ordered()),verifyChecksum:async(m,h)=>await checksum(m)===h,
 createPlan:ids=>makePlan(ids),validatePlan:async id=>{const p=plans.get(id);return !!p&&p.adapter===config.adapter&&p.schema===await checksum(await api.getSchema())&&p.history===await checksum(await history())&&p.definitions===await checksum(p.ids.map(x=>migrations.get(x)))},previewMigration:id=>api.getMigration(id),dryRun:async ids=>makePlan(ids??(await pending()).map(m=>m.id)),analyzeRisk:ops=>{ops.forEach(validOperation);return risk(ops)},
 approvePlan(id,o={}){idle();const p=plans.get(id)||fail("PLAN","Inexistente");if(p.risk==="high"&&o.allowDestructive!==true)fail("APPROVAL","Risco elevado");p.approved=true;return clone(p)},
 executePlan:execute,runMigration:id=>makePlan([id]),migrate:async()=>makePlan((await pending()).map(m=>m.id)),migrateTo:async version=>{const list=ordered();const i=list.findLastIndex(m=>m.version===version);if(i<0)fail("VERSION","Desconhecida");const a=await applied();return makePlan(list.slice(0,i+1).filter(m=>!a.has(m.id)).map(m=>m.id))},
 retryMigration:async id=>{if(await call("canRetry",id)!==true)fail("RECOVERY","Retry inseguro");return makePlan([id])},resumeMigration:async id=>{idle();return call("planRecovery",id)},cancelMigration:()=>{if(!controller)return false;controller.abort();return true},
 rollback:async(n=1)=>{if(!Number.isSafeInteger(n)||n<1)fail("ROLLBACK","Quantidade inválida");return makePlan(Array.from((await applied()).keys()).reverse().slice(0,n),"down")},rollbackMigration:id=>makePlan([id],"down"),rollbackTo:async v=>{const a=Array.from((await applied()).values());const i=a.findLastIndex(h=>h.version===v);if(i<0)fail("VERSION","Desconhecida");return makePlan(a.slice(i+1).reverse().map(h=>h.id),"down")},canRollback:async id=>{try{const p=await makePlan([id],"down");plans.delete(p.id);return true}catch{return false}},
 validateOperation:validOperation,checkIntegrity:()=>call("checkIntegrity"),audit:async()=>({differences:await api.compareSchema(),history:await history(),integrity:await api.checkIntegrity()}),getAuditLog:()=>clone(auditLog),getStatus:()=>({busy,adapter:config.adapter,manifest:manifest?.version??null}),getProgress:()=>clone(progress),getErrors:()=>clone(auditLog.filter(x=>x.type==="error")),getExecutionHistory:history,
 importManifest:m=>api.registerManifest(typeof m==="string"?JSON.parse(m):m),exportManifest:()=>JSON.stringify(manifest),importMigrations(items){idle();const list=typeof items==="string"?JSON.parse(items):items;if(!Array.isArray(list))fail("MIGRATION","Lista inválida");const ids=new Set(migrations.keys());for(const m of list){validMigration(m);if(ids.has(m.id))fail("DUPLICATE",m.id);ids.add(m.id)}const copies=clone(list);for(const m of copies)migrations.set(m.id,m);changed();return copies.length},exportMigrations:()=>JSON.stringify(api.listMigrations()),exportHistory:async()=>JSON.stringify(await history())
};
for(const [method,key] of [["listColumns","columns"],["listIndexes","indexes"],["listConstraints","constraints"],["listRelations","relations"]])api[method]=async n=>clone((await api.describeTable(n))?.[key]??{});
for(const [method,key] of [["listViews","views"],["listTriggers","triggers"]])api[method]=async()=>clone((await api.getSchema())[key]??{});
for(const type of structural)api[type]=(...args)=>{const o={type,args:clone(args)};validOperation(o);return o};
for(const name of ["listCheckpoints","verifyBackup","isLocked","getLockInfo"])api[name]=(...args)=>call(name,...args);
for(const name of ["createCheckpoint","backup","restoreCheckpoint","restore","recover","lock","unlock"])api[name]=async(...args)=>{idle();busy=true;try{return await call(name,...args)}finally{changed();busy=false}};
// 07 — Registro e exportação
dotas.extend("migration",Object.freeze(api));
if(typeof module!=="undefined"&&module.exports)module.exports=api;
})(globalThis);
