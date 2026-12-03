const {chromium}=require("playwright");
const path=require("node:path");
(async()=>{const browser=await chromium.launch({headless:true});try{
const page=await browser.newPage();
await page.route("http://localhost:8765/",route=>route.fulfill({contentType:"text/html",body:"<html></html>"}));
await page.goto("http://localhost:8765/");
await page.addScriptTag({path:path.resolve(__dirname,"../dotas.js")});
await page.addScriptTag({path:path.resolve(__dirname,"../extensions/migration.js")});
await page.evaluate(async()=>{
const migration=dotas.migration;
const assert={equal(a,b){if(a!==b)throw Error("equal: "+a+" != "+b)},deepEqual(a,b){if(JSON.stringify(a)!==JSON.stringify(b))throw Error("deepEqual")},throws(fn,expected){try{fn()}catch(e){if(expected&&e.code!==expected.code)throw e;return}throw Error("Expected throw")},async rejects(p,expected){try{await p}catch(e){if(expected&&e.code!==expected.code)throw e;return}throw Error("Expected rejection")}};
async function main(){
 const schema={tables:{}},journal=[];
 const a={capabilities:{},async getSchema(){return structuredClone(schema)},async getMigrationHistory(){return structuredClone(journal)},async withLock(fn){return fn()},async applyMigration(m,d,c){for(const o of m[d]){if(o.type==="createTable")schema.tables[o.args[0]]=o.args[1];else if(o.type==="dropTable")delete schema.tables[o.args[0]];else throw Error("unsupported")}journal.push({id:m.id,version:m.version,checksum:c.checksum,status:d==="up"?"applied":"rolledBack"})}};
 assert.equal(Object.keys(migration).length,108);
 migration.registerAdapter("test",a);migration.init({adapter:"test"});
 assert.throws(()=>migration.validateManifest({version:"1",tables:{x:{columns:{id:null}}}}));
 const table={columns:{id:{type:"integer"}}};
 migration.registerManifest({version:"1",tables:{x:table}});
 migration.registerMigration({id:"a",version:"1",up:[migration.createTable("x",table)],down:[migration.dropTable("x")]});
 let p=await migration.migrate();
 await assert.rejects(migration.executePlan(p.id),{code:"APPROVAL"});
 assert.throws(()=>migration.approvePlan(p.id),{code:"APPROVAL"});
 migration.approvePlan(p.id,{allowDestructive:true});
 migration.updateManifest({version:"1",tables:{x:table}});
 await assert.rejects(migration.executePlan(p.id),{code:"PLAN"});
 p=await migration.dryRun();assert.deepEqual(schema.tables,{});
 migration.approvePlan(p.id,{allowDestructive:true});
 assert.equal((await migration.executePlan(p.id)).completed,1);
 assert.deepEqual(await migration.compareSchema(),[]);
 assert.equal((await migration.getPendingMigrations()).length,0);
 p=await migration.rollbackMigration("a");migration.approvePlan(p.id,{allowDestructive:true});
 await migration.executePlan(p.id);assert.deepEqual(schema.tables,{});
 p=await migration.migrate();migration.approvePlan(p.id,{allowDestructive:true});
 schema.tables.external=table;
 await assert.rejects(migration.executePlan(p.id),{code:"STALE"});
 await assert.rejects(migration.backup(),{code:"UNSUPPORTED"});
 console.log("PASS: Migration contract, approval, stale plans, rollback");
}

await main();
});
console.log("PASS: Migration Chromium contract");
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});
