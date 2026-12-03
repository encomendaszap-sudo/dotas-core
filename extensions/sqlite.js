/*
01 — Documentação e agente
SERVIÇO: dotas.sqlite | VERSÃO: 1.6.0
Portabilidade Base: navegador/OPFS e Node >=22 com node:sqlite. Adaptador Migration Node e navegador; Node usa BEGIN IMMEDIATE no plano inteiro, navegador bloqueio local. Não converte histórico legado automaticamente. Backup Node via VACUUM INTO. Restauração Node para arquivo novo, sem substituir banco ativo; OPFS recupera em destino separado.
As funções estruturais legadas continuam disponíveis; não misturar os dois históricos.
Dependências: Dotas Core, Dotas AJAX para rede, SQLite WASM remoto fixado.

Dotas SQLite — versão 1.6.0

# AGENTS.md — Serviço SQLite / Dotas

## Escopo e fonte de verdade
Leia ../AGENTS.md e este arquivo integralmente antes de alterar o módulo. Este arquivo rege alterações nesta extensão. A documentação local deve refletir o código real, distinguindo proposta, implementação e validação. Não criar cronogramas ou agentes adicionais.

## Contrato arquitetural aprovado
- SQLite WASM persistente no navegador (OPFS), Worker dedicado, fachada assíncrona dotas.sqlite, Dotas AJAX para comunicação HTTP. A interface da aplicação é independente.
- Local-first: toda mutação de negócio passa pelo SQLite antes de transmissão. Gravação e inclusão na fila na mesma transação; falha reverte ambas.
- ID permanente; CREATE explícito; UPDATE somente campos solicitados; DELETE por ID; READ local ou consulta remota para sincronização. Nunca converter UPDATE inexistente em CREATE. Não introduzir hash ou revisão de registros sem autorização.
- Fila universal CRUD persistente, com identificador único da operação, destino, tabela, registro, dados, dependências, data e estado. Cada destino confirma individualmente; remover somente a entrada confirmada após gravação efetiva. Não descartar falhas ou pendências ao desativar/remover servidor. Retentativas devem preservar o ID da operação.
- Múltiplos servidores configuráveis, prioridade e vínculos por tabela. Autoridade entre destinos ainda não definida. Não presumir replicação nem implementar MySQL ou endpoints reais sem autorização.
- Recebimento remoto não gera nova fila. Preservar alterações locais pendentes, impedir ciclos e tratar conflitos de mesmo campo conforme regras do software. Dependências devem respeitar ordem e atomicidade.
- Permissões, validações de negócio e deduplicação definitiva são responsabilidades do servidor. Não aceitar SQL arbitrário do cliente, não expor credenciais, não usar dados privados em ambiente demonstrativo.
- Não substituir OPFS por armazenamento volátil silenciosamente. Não prometer funcionamento offline integral sem testar recarga e dependências.
- Preservar as 78 assinaturas públicas catalogadas neste arquivo. Alterações incompatíveis exigem autorização. Não confundir função exposta com funcionalidade validada.

## Manutenção e versão própria
Versão atual do módulo: 1.6.0, registrada no cabeçalho deste arquivo. A cada alteração funcional ou correção do módulo, incrementar sua versão própria (patch para correção, minor para adição compatível; major somente mediante autorização de quebra). Atualizar o cabeçalho, documentação interna, referências de cache e versão/cache global conforme regras do projeto. A versão do módulo é independente da versão geral. Alterações exclusivamente documentais não incrementam versão funcional.
A cada alteração, atualizar imediatamente a documentação local: assinaturas, parâmetros, retornos, efeitos, erros, invariantes, limitações, exemplos e evidências de testes afetados. Registrar mudanças na seção de histórico local. Esta manutenção documental do módulo é expressamente autorizada pelo responsável, mesmo durante desenvolvimento; não implica liberar outros documentos congelados.
Antes de concluir, conferir código e documentação, executar testes disponíveis e registrar os não executados. Não afirmar validação sem evidência. Não alterar infraestrutura, fase, outros módulos ou autenticação fora do escopo autorizado.


# Serviço SQLite — extensão Dotas

Versão própria do módulo: **1.6.0** (independente da versão geral). Ambiente: desenvolvimento. Estado: primeira bateria funcional Chromium aprovada; cobertura parcial. Não utilizar dados privados reais.

## Manutenção obrigatória

As regras de trabalho para IAs estão no cabeçalho deste arquivo. Ler antes de editar. Cada mudança funcional exige atualização da versão própria, cabeçalho, cache e documentação interna no mesmo trabalho. O catálogo abaixo é o contrato público; limitações não devem ser ocultadas.

## Arquitetura

Interface React → dotas.sqlite → Worker dedicado → SQLite WASM / OPFS → fila CRUD → Dotas AJAX → servidores → MySQL (futuro).

Carregue Core, Migration (opcional, antes do SQLite) e AJAX (necessário apenas para transporte), explicitamente. A fachada e o núcleo estão neste arquivo, executado também como Worker. A inicialização é explícita; todas as chamadas da fachada retornam Promise. Não há hash nem revisão de registros. UPDATE envia apenas os campos solicitados. IDs são permanentes. O armazenamento OPFS depende de navegador compatível e contexto seguro; não há fallback volátil.

## API original (49 funções), complementada abaixo

```js
// Banco
dotas.sqlite.init(database, options)
dotas.sqlite.createTable(table, schema, options)
dotas.sqlite.updateTable(table, changes)
dotas.sqlite.dropTable(table)
dotas.sqlite.listTables()
dotas.sqlite.describeTable(table)
// CRUD
dotas.sqlite.create(table, data)
dotas.sqlite.read(table, filters, options)
dotas.sqlite.update(table, id, changes)
dotas.sqlite.delete(table, id)
dotas.sqlite.count(table, filters)
dotas.sqlite.exists(table, filters)
dotas.sqlite.transaction(operations)
// Servidores
dotas.sqlite.addServer(id, url, options)
dotas.sqlite.updateServer(id, changes)
dotas.sqlite.removeServer(id)
dotas.sqlite.listServers()
dotas.sqlite.enableServer(id)
dotas.sqlite.disableServer(id)
dotas.sqlite.checkServer(id)
dotas.sqlite.setServerPriority(id, priority)
dotas.sqlite.setTableServers(table, serverIds)
// Fila
dotas.sqlite.enqueue(operation, table, id, data, dependencies)
dotas.sqlite.getQueue(filters)
dotas.sqlite.processQueue(serverId)
dotas.sqlite.retryOperation(operationId, serverId)
dotas.sqlite.confirmOperation(operationId, serverId, response)
dotas.sqlite.removeOperation(operationId)
dotas.sqlite.getQueueStatus(serverId)
// Sincronização
dotas.sqlite.sync()
dotas.sqlite.syncServer(serverId)
dotas.sqlite.syncTable(table, serverId)
dotas.sqlite.push(serverId, options)
dotas.sqlite.pull(serverId, table, filters)
dotas.sqlite.applyRemote(serverId, operations)
dotas.sqlite.startSync(interval)
dotas.sqlite.stopSync()
dotas.sqlite.getSyncStatus(serverId)
// AJAX
dotas.sqlite.request(serverId, method, endpoint, data, options)
dotas.sqlite.sendOperation(serverId, operation)
dotas.sqlite.sendBatch(serverId, operations)
dotas.sqlite.receiveUpdates(serverId, table, cursor)
dotas.sqlite.checkConnection(serverId)
dotas.sqlite.abortRequest(requestId)
// Manutenção
dotas.sqlite.backup(options)
dotas.sqlite.restore(file, options)
dotas.sqlite.checkIntegrity()
dotas.sqlite.optimize()
dotas.sqlite.getStorageInfo()
```

As assinaturas acima representam a interface pretendida. Alguns parâmetros ainda não têm efeito no núcleo: opções de criação de tabela, filtros de pull e opções de backup. restore exige confirmação e destino novo. updateTable somente adiciona colunas de tipos básicos.

## Exemplo de teste manual (dados fictícios)

Execute node server.js e abra http://127.0.0.1:3000. No console do navegador:

```js
await dotas.sqlite.init("dotas_teste", {autoSync:false});
await dotas.sqlite.createTable("pedidos", {cliente:"TEXT", status:"TEXT", valor:"REAL"});
const id = await dotas.sqlite.create("pedidos", {cliente:"Teste",status:"pendente",valor:50});
await dotas.sqlite.update("pedidos",id,{status:"coletado"});
await dotas.sqlite.read("pedidos",{id});
await dotas.sqlite.checkIntegrity();
```

Recarregue a página, inicialize o mesmo banco e consulte novamente. Roteiro ilustrativo; cenários equivalentes foram aprovados na CI. Sem vínculo a servidor, os registros são exclusivamente locais.

## Fila e comunicação

Tabelas internas: _dotas_servers, _dotas_links, _dotas_queue, _dotas_cursor. Cada destino possui uma entrada de fila própria, com ID de operação, servidor, payload, estado e erro. CREATE, UPDATE e DELETE locais são gravados na mesma transação da fila. READ consulta localmente; consultas remotas usam pull/receiveUpdates, não são enfileiradas automaticamente. Confirmação exige confirmed:true e operationId correspondente; remove apenas a entrada do destino confirmado. Falhas permanecem na fila. Atualizações remotas não geram novas operações.

Contrato HTTP preliminar, ainda sem servidor implementado:
- POST operations: operação individual.
- POST operations/batch: conjunto de operações.
- GET updates: table e cursor; resposta com operations e cursor.
- GET health: disponibilidade.
- POST query: {table,filters,options}; resposta {rows: [...]}. Consulta autorizada pelo servidor, sem alterar cursor ou fila.

O servidor futuro deverá validar permissões, contratos e dependências, executar transações e deduplicar IDs de operação. O modelo de autoridade entre servidores ainda não está definido.

## Pontos para revisão do código

- Ampliar testes de SQLite WASM/OPFS; concorrência entre abas pendente.
- Verificar transações, rollback, IDs, validação de tipos e alterações parciais.
- Testar dependências entre servidores; envio transacional de grupos pendente.
- Evitar sincronizações concorrentes por servidor, duplicação de operações remotas e bloqueio de outros destinos quando um falha.
- Testar conciliação de campos distintos e implementar resolução de conflitos bloqueados.
- Definir carga inicial de registros ao vincular servidor, consultas remotas enfileiradas; datas automáticas já implementadas.
- Revisar segurança do transporte, configuração de servidores, confirmação de gravação e validação de contratos.
- Implementar restauração segura de backup; validar exportação e integridade.
- Testar disponibilidade offline da aplicação completa: scripts CDN e ausência de service worker impedem garantir recarga offline.
- Executar testes de regressão e versionamento. O Worker reutiliza a URL do próprio script, incluindo seu parâmetro de cache.

Primeira bateria de navegador aprovada; integração MySQL não executada. Não há autorização real nem publicação de produção. A documentação descreve o estado inicial e não constitui aceite técnico.

## Correções 1.0.2

Datas automáticas e migração aditiva de tabelas existentes; bloqueio por servidor; confirmação restrita ao retorno do transporte; deduplicação de recebimento e eco; dependências explícitas aguardam todas as confirmações; campos distintos são conciliados, conflitos estruturais ou de mesmo campo bloqueiam o cursor sem descartar dados. Ainda não há resolução manual de conflitos, restauração, fila READ automática, carga inicial, atomicidade remota de grupos ou cobertura completa de navegador. Datas migradas são estimadas no momento da migração, não datas históricas recuperadas.

## Migrações 1.5.4
API adicional (29): createMigration registerMigration runMigration migrate rollbackMigration rollback listMigrations getMigration getMigrationStatus getMigrationHistory getPendingMigrations validateMigration validateMigrations getSchemaVersion compareSchema previewMigration exportMigrations importMigrations renameTable addColumn removeColumn renameColumn alterColumn createIndex dropIndex listIndexes addConstraint removeConstraint getSchema.
Definição JSON {id,name,dependencies,up,down}; ações declarativas, sem SQL arbitrário. Registro imutável, ordenação topológica, histórico persistente, transação por migração e verificação de integridade. migrate/rollback podem concluir parcialmente o conjunto, nunca uma migração individual. getSchemaVersion retorna IDs aplicados. previewMigration retorna plano, não executa simulação SQL. compareSchema compara representação exata. Alterações estruturais em tabelas vinculadas ou com fila são bloqueadas; migração remota não implementada. Confirmação confirmDestructive:true necessária para remoções em migrações. alterColumn/addConstraint/removeConstraint suportam estruturas simples; estruturas não reconhecidas são bloqueadas. Primeira bateria SQLite/OPFS aprovada.
## Catálogo operacional completo (78 funções)

Todas as chamadas públicas retornam Promise; use await e trate rejeições. Inicialize um único banco por Worker antes de acessar dados. Os exemplos são fictícios. A estrutura deve evoluir por migrações declarativas, não por DDL espalhado pelas páginas.

### Banco e CRUD (13)
- init(database='dotas', options={}) — abre OPFS; autoSync e interval opcionais; retorna true na fachada.
- createTable(table,schema,options={}) — cria tabela com ID e datas automáticas; opções ainda ignoradas.
- updateTable(table,changes) — adiciona colunas básicas; bloqueia tabela vinculada/pendente.
- dropTable(table) — remove tabela e dados; uso direto destrutivo, preferir migração confirmada.
- listTables() — nomes de tabelas de negócio.
- describeTable(table) — metadados de colunas SQLite.
- create(table,data) — insere e retorna ID permanente.
- read(table,filters={},options={}) — array de registros; igualdade/null, orderBy, order ASC/DESC, limit. Resultado local vazio consulta o primeiro servidor vinculado ativo; localOnly:true desativa fallback. NETWORK/TIMEOUT retornam OFFLINE; outros erros preservados. Resultado remoto não altera cache nem cursor.
- update(table,id,changes) — altera campos informados; não cria registro ausente.
- delete(table,id) — exclusão física por ID.
- count(table,filters) — quantidade de registros.
- exists(table,filters) — booleano de existência.
- transaction(operations) — conjunto local atômico; itens {operation,table,id,data}; não garante lote remoto atômico.

### Servidores (9)
- addServer(id,url,options={}) — cadastra destino HTTPS ou HTTP localhost; priority e enabled.
- updateServer(id,changes) — modifica configuração.
- removeServer(id) — remove destino sem fila pendente.
- listServers() — configurações ordenadas por prioridade.
- enableServer(id) — habilita destino.
- disableServer(id) — desabilita sem apagar fila.
- checkServer(id) — consulta health remoto.
- setServerPriority(id,priority) — altera prioridade.
- setTableServers(table,serverIds) — substitui vínculos da tabela; não realiza carga inicial.

### Fila (7)
- enqueue(operation,table,id,data,dependencies) — enfileira explicitamente; não repetir para CRUD já enfileirado.
- getQueue(filters={}) — operações por destino, com estado/erro; filtros por igualdade.
- processQueue(serverId) — sincroniza destino.
- retryOperation(operationId,serverId) — volta ao estado pendente.
- confirmOperation(operationId,serverId,response) — confirmação interna vinculada ao transporte; não forjar confirmação.
- removeOperation(operationId) — rejeita remoção de pendência não confirmada.
- getQueueStatus(serverId) — {pending,failed}.

### Sincronização (9)
- sync() — percorre destinos habilitados e retorna resultados individuais.
- syncServer(serverId) — envia fila e recebe atualizações de tabelas vinculadas.
- syncTable(table,serverId) — envia e recebe para uma tabela.
- push(serverId,options={}) — envia fila; options.table limita tabela.
- pull(serverId,table,filters={}) — recebe atualizações por cursor; filtros ainda ignorados.
- applyRemote(serverId,operations) — aplica lote remoto localmente sem gerar eco; não usar como CRUD de interface.
- startSync(interval=5000) — inicia sincronização periódica, mínimo 1000 ms.
- stopSync() — interrompe temporizador.
- getSyncStatus(serverId) — contadores e indicador automatic.

### Transporte (6)
- request(serverId,method,endpoint,data,options={}) — AJAX no mesmo origin do destino; timeout e requestId opcionais.
- sendOperation(serverId,operation) — POST operations.
- sendBatch(serverId,operations) — POST operations/batch.
- receiveUpdates(serverId,table,cursor) — GET updates.
- checkConnection(serverId) — GET health.
- abortRequest(requestId) — solicita cancelamento AJAX.

### Manutenção (5)
- backup(options) — exporta Blob SQLite; opções ignoradas.
- restore(file,options={}) — Node: valida Blob e copia para destino novo com confirm:true e destination; OPFS indisponível.
- checkIntegrity() — resultado PRAGMA integrity_check.
- optimize() — PRAGMA optimize.
- getStorageInfo() — estimativa de armazenamento da origem.

### Migrações (18)
- createMigration(definition) — valida e normaliza definição JSON.
- registerMigration(definition) — registra definição imutável, retorna ID.
- runMigration(id,options) — aplica uma migração pendente.
- migrate(options) — aplica pendentes em ordem de dependências; retorna IDs.
- rollbackMigration(id,options) — reverte uma migração aplicada, se não houver dependente aplicado.
- rollback(count=1,options) — reverte até count migrações em ordem inversa.
- listMigrations() — definições e indicador applied.
- getMigration(id) — definição ou null.
- getMigrationStatus() — {applied,pending}.
- getMigrationHistory() — histórico de execução.
- getPendingMigrations() — pendentes ordenadas.
- validateMigration(definition) — valida formato; não simula SQL.
- validateMigrations() — verifica grafo de dependências.
- getSchemaVersion() — IDs aplicados; não é versão SemVer.
- compareSchema(expected) — {equal,actual,expected}; igualdade da representação JSON.
- previewMigration(id) — plano up/down; não executa SQL.
- exportMigrations() — exporta definições, não registros nem histórico.
- importMigrations(items) — importa definições em transação e valida dependências.

### Estrutura (11)
- renameTable(table,name) — renomeia tabela.
- addColumn(table,column,type) — adiciona coluna.
- removeColumn(table,column,options={}) — remove coluna com confirmDestructive:true.
- renameColumn(table,column,name) — renomeia coluna.
- alterColumn(table,column,type) — reconstrução transacional restrita a tabelas simples, sem coerção de valores.
- createIndex(table,name,columns,options={}) — cria índice; unique opcional.
- dropIndex(table,name) — remove índice criado explicitamente.
- listIndexes(table) — metadados dos índices.
- addConstraint(table,constraint) — unique por índice nomeado uq_, sem reconstrução.
- removeConstraint(table,name) — remove índice unique compatível uq_.
- getSchema() — tabelas, colunas, índices e SQL de criação.

## Integração padrão no front-end

Exemplo de inicialização central, a ser chamado antes de montar módulos dependentes:
```js
await dotas.sqlite.init("dotas_base");
await dotas.sqlite.registerMigration({
  id:"001_clientes", name:"Clientes", dependencies:[],
  up:[{action:"createTable",table:"clientes",schema:{nome:"TEXT",telefone:"TEXT"}}],
  down:[{action:"dropTable",table:"clientes"}]
});
await dotas.sqlite.migrate();
const id = await dotas.sqlite.create("clientes",{nome:"Exemplo"});
await dotas.sqlite.update("clientes",id,{telefone:"000"});
const clientes = await dotas.sqlite.read("clientes",{}, {orderBy:"nome"});
```
Não inicializar em cada render React. Compartilhar uma Promise de inicialização por aplicação; mostrar carregamento/erro até concluir. Registrar todas as definições antes de migrate; não alterar definições registradas, criar nova migração dependente. Não usar localStorage para registros de negócio. Sem servidor vinculado, CRUD permanece local. Vincular servidores apenas quando contratos remotos estiverem definidos; não iniciar sincronização automática por padrão nesta fase. Nunca tratar dados locais como autorização real.

## Evidência de testes — 03/12/2026
GitHub Actions: https://github.com/encomendaszap-sudo/base/actions/runs/47174675592
Commit testado: a8220eaf3e73b508ad31ee80ac48dc2d6ce59e75. Ubuntu 24.04, Node 22, Playwright 1.51.1, Chromium. Seis testes de ambiente e oito grupos SQLite aprovados, zero falhas: 78 funções presentes e init OPFS, migração/idempotência, CRUD, dependência/preservação, rollback transacional, persistência após recarga, rollback/integridade, fila/proteção estrutural. Não equivale a 78 funções testadas individualmente. Testes de rede, conflitos remotos, concorrência entre abas, restauração, reconstrução de tabelas e recarga offline ainda pendentes. Publicação Pages aprovada em execução 47174675638, mas inclusão dos scripts no pacote publicado ainda não verificada/corrigida.

## Histórico do módulo
- 1.5.4 — motor declarativo de migrações e API estrutural; validação estática, reconstrução e simulação real pendentes.


- 0.0.1 — implementação inicial das 49 assinaturas, Worker, fila e AJAX; validação prática pendente. Regras locais de manutenção e versionamento estabelecidas.

- 1.0.1 — consolidação em arquivo único por solicitação do responsável; testes de navegador pendentes.
- 1.0.2 — correções de integridade e sincronização; validação estática.
*/
// 02 — Configurações e constantes
const SQLITE_MIGRATION_OPERATIONS=Object.freeze(['createTable','dropTable','renameTable','addColumn','renameColumn','removeColumn','createIndex','dropIndex','alterColumn','addConstraint','removeConstraint']);
// 03 — Funções privadas universais: validação, persistência, fila e migração.
// Núcleo compartilhado: executado em Node ou no Worker, nunca na thread da interface.
const errorPayload=e=>({message:String(e?.message||e),code:e?.code,status:e?.status});
const restoreError=e=>Object.assign(Error(typeof e==='string'?e:e.message),typeof e==='object'?{code:e.code,status:e.status}:{});
const isNode=typeof module!=='undefined'&&!!module.exports;
function createSQLiteRuntime(){
const service={};let internalMigration;
const requestsNode=new Map();
const requestTransport=options=>{if(!isNode)return self.dotasRequest(options);const dotas=require('../dotas.js');if(!dotas.ajax)throw Error('Carregue Dotas AJAX antes de usar transporte');const controller=new AbortController();requestsNode.set(options.requestId,controller);return dotas.ajax(options.url,{method:options.method,...(['GET','HEAD'].includes(options.method.toUpperCase())?{params:options.data}:{data:options.data}),timeout:options.timeout,responseType:'json',retries:0,signal:controller.signal}).then(r=>r.data).finally(()=>requestsNode.delete(options.requestId));};
/* SQLite OPFS, sem fallback volátil. */
(function($){
'use strict';

let db, engine, opening, timer, running, name, migrationLocked=false;
const locks=new Map(), receipts=new Map();
function locked(id,fn){const prev=locks.get(id)||Promise.resolve();const next=prev.catch(()=>{}).then(fn);locks.set(id,next);return next.finally(()=>{if(locks.get(id)===next)locks.delete(id);});}
const requests=new Map(), uid=()=>crypto.randomUUID(), now=()=>new Date().toISOString();
const ident=s=>{if(typeof s!=='string'||!/^[a-zA-Z_][a-zA-Z0-9_]*$/.test(s)||s.toLowerCase().startsWith('_dotas_')||s.toLowerCase().startsWith('sqlite_'))throw Error('Identificador inválido');return '"'+s+'"';};
const exec=(sql,bind=[])=>{if(!db)throw Error('SQLite não inicializado');return db.exec({sql,bind,rowMode:'object',returnValue:'resultRows'});};
const tx=fn=>{if(migrationLocked)throw Error('Migração em andamento');exec('BEGIN IMMEDIATE');try{const v=fn();exec('COMMIT');return v;}catch(e){exec('ROLLBACK');throw e;}};
const json=JSON.stringify, parse=JSON.parse;
const rows=(table,filters={},options={})=>{const keys=Object.keys(filters||{}), bind=[];let sql='SELECT * FROM '+ident(table);if(keys.length)sql+=' WHERE '+keys.map(k=>{if(filters[k]===null)return ident(k)+' IS NULL';bind.push(filters[k]);return ident(k)+' = ?';}).join(' AND ');if(options.orderBy)sql+=' ORDER BY '+ident(options.orderBy)+(options.order==='DESC'?' DESC':' ASC');if(options.limit!==undefined){if(!Number.isSafeInteger(options.limit)||options.limit<0)throw Error('Limite inválido');sql+=' LIMIT ?';bind.push(options.limit);}return exec(sql,bind);};
const server=id=>{const r=exec('SELECT * FROM _dotas_servers WHERE id=?',[id])[0];if(!r)throw Error('Servidor inexistente');return {...parse(r.config),id:r.id};};
const targets=table=>exec('SELECT server_id FROM _dotas_links WHERE table_name=? COLLATE NOCASE',[table]).map(r=>r.server_id);
function enqueue(operation,table,id,data,dependencies=[]){ident(table);if(!['create','read','update','delete'].includes(operation)||!Array.isArray(dependencies)||dependencies.some(d=>typeof d!=='string'))throw Error('Operação ou dependência inválida');for(const dep of dependencies){if(!api.getQueue({operationId:dep}).length&&!exec('SELECT 1 FROM _dotas_ack WHERE operation_id=?',[dep]).length)throw Error('Dependência desconhecida');}const op={operationId:uid(),operation,table,id,data,dependencies,createdAt:now()};for(const s of targets(table))exec('INSERT INTO _dotas_queue VALUES (?,?,?,?,?)',[op.operationId,s,json(op),'pending',null]);return op;}
function mutate(operation,table,id,data,remote=false){const t=ident(table);if(operation==='create'){data={...data,id:data.id||id||uid()};if(!remote){data.created_at=now();data.updated_at=data.created_at;data.synced_at=null;}else{data.created_at=data.created_at||now();data.updated_at=data.updated_at||data.created_at;data.synced_at=now();}const keys=Object.keys(data);exec('INSERT INTO '+t+' ('+keys.map(ident).join(',')+') VALUES ('+keys.map(()=>'?').join(',')+')',keys.map(k=>data[k]));id=data.id;}else if(operation==='update'){if(Object.hasOwn(data,'id')||(!remote&&['created_at','updated_at','synced_at'].some(k=>Object.hasOwn(data,k))))throw Error('Campo de controle imutável');data={...data,...(remote?{synced_at:now()}:{updated_at:now(),synced_at:null})};const keys=Object.keys(data);if(!keys.length)throw Error('Alteração vazia');if(!rows(table,{id}).length)throw Error('Registro inexistente');exec('UPDATE '+t+' SET '+keys.map(k=>ident(k)+'=?').join(',')+' WHERE id=?',[...keys.map(k=>data[k]),id]);}else if(operation==='delete'){exec('DELETE FROM '+t+' WHERE id=?',[id]);}else throw Error('Operação inválida');if(!remote){if(data){data={...data};delete data.synced_at;}enqueue(operation,table,id,data);}return id;}
// API interna de persistência e CRUD
const api={
async init(database='dotas',options={}){if(!/^[a-zA-Z0-9_-]+$/.test(database))throw Error('Nome inválido');if(db){if(name!==database)throw Error('Banco já aberto');return api;}if(opening)return opening;opening=(async()=>{if(isNode){const {DatabaseSync}=require('node:sqlite');const native=new DatabaseSync(require('node:path').resolve(options.directory??process.cwd(),database+'.sqlite3'));db={close:()=>native.close(),exec({sql,bind}){if(!bind.length&&!/^\s*(SELECT|PRAGMA|WITH)\b/i.test(sql)){native.exec(sql);return []}return native.prepare(sql).all(...bind)},native};}else{engine=await import('https://cdn.jsdelivr.net/npm/@sqlite.org/sqlite-wasm@3.50.4-build1/index.mjs').then(m=>m.default());const pool=await engine.installOpfsSAHPoolVfs({name:'dotas-'+database});db=new pool.OpfsSAHPoolDb('/'+database+'.sqlite3');}name=database;exec('PRAGMA foreign_keys=ON');exec('PRAGMA busy_timeout=5000');exec('CREATE TABLE IF NOT EXISTS _dotas_servers(id TEXT PRIMARY KEY,config TEXT NOT NULL); CREATE TABLE IF NOT EXISTS _dotas_links(table_name TEXT,server_id TEXT,PRIMARY KEY(table_name,server_id)); CREATE TABLE IF NOT EXISTS _dotas_queue(operation_id TEXT,server_id TEXT,payload TEXT,state TEXT,error TEXT,PRIMARY KEY(operation_id,server_id)); CREATE TABLE IF NOT EXISTS _dotas_cursor(server_id TEXT,table_name TEXT,cursor TEXT,PRIMARY KEY(server_id,table_name)); CREATE TABLE IF NOT EXISTS _dotas_ack(operation_id TEXT,server_id TEXT,PRIMARY KEY(operation_id,server_id)); CREATE TABLE IF NOT EXISTS _dotas_inbox(server_id TEXT,operation_id TEXT,PRIMARY KEY(server_id,operation_id));');exec('CREATE TABLE IF NOT EXISTS _dotas_migrations(id TEXT PRIMARY KEY,definition TEXT NOT NULL,applied INTEGER NOT NULL); CREATE TABLE IF NOT EXISTS _dotas_migration_history(seq INTEGER PRIMARY KEY,id TEXT,direction TEXT,status TEXT,at TEXT,duration INTEGER,error TEXT);');/* Não modificar tabelas existentes na inicialização: DDL exige migração explícita. */if(options.autoSync)api.startSync(options.interval||5000);return api;})();try{return await opening;}catch(e){db?.close();db=null;throw e;}finally{opening=null;}},
createTable(table,schema,options={}){const fields={...schema,id:'TEXT PRIMARY KEY NOT NULL',created_at:'TEXT NOT NULL',updated_at:'TEXT NOT NULL',synced_at:'TEXT'};const defs=Object.entries(fields).map(([k,v])=>{if(!/^(TEXT|INTEGER|REAL|BLOB|NUMERIC)( PRIMARY KEY)?( NOT NULL)?$/i.test(v))throw Error('Tipo inválido');return ident(k)+' '+v;});return exec('CREATE TABLE IF NOT EXISTS '+ident(table)+' ('+defs.join(',')+')');},
updateTable(table,changes){return tx(()=>structural('updateTable',{table,changes}));},
dropTable(table){return tx(()=>{tableGuard(table);exec('DROP TABLE '+ident(table));});},
listTables(){return exec("SELECT name FROM sqlite_master WHERE type='table' AND substr(name,1,7) <> '_dotas_' AND substr(name,1,7) <> 'sqlite_'").map(r=>r.name);},
describeTable(table){return exec('PRAGMA table_info('+ident(table)+')');},
create(table,data){return tx(()=>mutate('create',table,null,data));},
async read(table,filters={},options={}){
 const local=rows(table,filters,options);
 if(local.length||options.limit===0||options.localOnly===true)return local;
 const linked=targets(table);
 const destination=api.listServers().find(s=>s.enabled&&linked.includes(s.id));
 if(!destination)return local;
 let result;
 try{result=await api.request(destination.id,'POST','query',{table,filters,options:{...options,localOnly:undefined}});}
 catch(e){if(e.code==='NETWORK'||e.code==='TIMEOUT')throw Object.assign(Error('Servidor indisponível; podem existir dados não disponíveis localmente'),{code:'OFFLINE',cause:e});throw e;}
 if(!result||!Array.isArray(result.rows)||result.rows.some(row=>!row||typeof row!=='object'||Array.isArray(row)))throw Object.assign(Error('Resposta de consulta inválida'),{code:'INVALID_RESPONSE'});
 return result.rows;
 },update(table,id,changes){return tx(()=>mutate('update',table,id,changes));},
delete(table,id){return tx(()=>mutate('delete',table,id,null));},
count(table,filters){return rows(table,filters).length;},exists(table,filters){return rows(table,filters,{limit:1}).length>0;},
transaction(operations){return tx(()=>operations.map(o=>mutate(o.operation,o.table,o.id,o.data)));},
addServer(id,url,options={}){const u=new URL(url);if(u.protocol!=='https:'&&!(u.protocol==='http:'&&['localhost','127.0.0.1'].includes(u.hostname)))throw Error('URL insegura');exec('INSERT INTO _dotas_servers VALUES (?,?)',[id,json({priority:1,enabled:true,...options,url:u.href})]);},
updateServer(id,changes){const old=server(id);if(changes.url){const u=new URL(changes.url);if(u.protocol!=='https:'&&!(u.protocol==='http:'&&['localhost','127.0.0.1'].includes(u.hostname)))throw Error('URL insegura');}exec('UPDATE _dotas_servers SET config=? WHERE id=?',[json({...old,...changes,id}),id]);},
removeServer(id){return tx(()=>{if(api.getQueue({serverId:id}).length)throw Error('Servidor com pendências');exec('DELETE FROM _dotas_links WHERE server_id=?',[id]);exec('DELETE FROM _dotas_cursor WHERE server_id=?',[id]);exec('DELETE FROM _dotas_servers WHERE id=?',[id]);});},
listServers(){return exec('SELECT id FROM _dotas_servers').map(r=>server(r.id)).sort((a,b)=>a.priority-b.priority);},
enableServer(id){api.updateServer(id,{enabled:true});},disableServer(id){api.updateServer(id,{enabled:false});},checkServer(id){return api.checkConnection(id);},setServerPriority(id,priority){api.updateServer(id,{priority});},
setTableServers(table,serverIds){ident(table);return tx(()=>{for(const id of serverIds)server(id);exec('DELETE FROM _dotas_links WHERE table_name=?',[table]);for(const id of new Set(serverIds))exec('INSERT INTO _dotas_links VALUES (?,?)',[table,id]);});},
enqueue(operation,table,id,data,dependencies){return tx(()=>enqueue(operation,table,id,data,dependencies));},
getQueue(filters={}){return exec('SELECT * FROM _dotas_queue ORDER BY rowid').map(r=>({...parse(r.payload),serverId:r.server_id,state:r.state,error:r.error})).filter(r=>Object.entries(filters).every(([k,v])=>r[k]===v));},
async processQueue(serverId){return api.syncServer(serverId);},
retryOperation(operationId,serverId){exec("UPDATE _dotas_queue SET state='pending',error=NULL WHERE operation_id=? AND server_id=?",[operationId,serverId]);},
confirmOperation(operationId,serverId,response){const key=JSON.stringify([serverId,operationId]);if(receipts.get(key)!==response||!response||response.confirmed!==true||response.operationId!==operationId)throw Error('Confirmação inválida ou não recebida pelo transporte');return tx(()=>{const op=api.getQueue({operationId,serverId})[0];if(!op)return;exec('INSERT OR IGNORE INTO _dotas_ack VALUES (?,?)',[operationId,serverId]);exec('DELETE FROM _dotas_queue WHERE operation_id=? AND server_id=?',[operationId,serverId]);if(!api.getQueue().some(q=>q.table===op.table&&q.id===op.id))exec('UPDATE '+ident(op.table)+' SET synced_at=? WHERE id=?',[now(),op.id]);receipts.delete(key);});},
removeOperation(operationId){if(api.getQueue({operationId}).length)throw Error('Operação ainda não confirmada');},
getQueueStatus(serverId){const q=api.getQueue(serverId?{serverId}:{});return {pending:q.length,failed:q.filter(x=>x.state==='error').length};},
async sync(){if(running)return running;running=(async()=>{const results=[];for(const s of api.listServers().filter(s=>s.enabled)){try{await api.syncServer(s.id);results.push({serverId:s.id,ok:true});}catch(e){results.push({serverId:s.id,ok:false,error:e.message});}}return results;})();try{return await running;}finally{running=null;}},
async syncServer(serverId){return locked(serverId,async()=>{if(!server(serverId).enabled)return;await pushInternal(serverId);for(const r of exec('SELECT table_name FROM _dotas_links WHERE server_id=?',[serverId]))await pullInternal(serverId,r.table_name);});},
async syncTable(table,serverId){return locked(serverId,async()=>{await pushInternal(serverId,{table});return pullInternal(serverId,table);});},
async push(serverId,options={}){return locked(serverId,()=>pushInternal(serverId,options));},
async pull(serverId,table,filters={}){return locked(serverId,()=>pullInternal(serverId,table,filters));},
applyRemote(serverId,operations){return tx(()=>apply(serverId,operations));},
startSync(interval=5000){api.stopSync();timer=setInterval(()=>api.sync().catch(e=>console.warn('SQLite sync:',e.message)),Math.max(1000,interval));},stopSync(){clearInterval(timer);timer=null;},
getSyncStatus(serverId){return {...api.getQueueStatus(serverId),automatic:!!timer};},
request(serverId,method,endpoint,data,options={}){const s=server(serverId),requestId=options.requestId||uid();const url=new URL(endpoint,s.url.endsWith('/')?s.url:s.url+'/');if(url.origin!==new URL(s.url).origin)throw Error('Destino inválido');return requestTransport({requestId,url:url.href,method,data,timeout:options.timeout||15000});},
sendOperation(serverId,operation){return api.request(serverId,'POST','operations',operation);},sendBatch(serverId,operations){return api.request(serverId,'POST','operations/batch',{operations});},
receiveUpdates(serverId,table,cursor){return api.request(serverId,'GET','updates',{table,cursor});},checkConnection(serverId){return api.request(serverId,'GET','health');},abortRequest(requestId){if(isNode)requestsNode.get(requestId)?.abort();else self.postMessage({abort:requestId});},
backup(){if(isNode){const fs=require('node:fs'),os=require('node:os'),path=require('node:path');const dir=fs.mkdtempSync(path.join(os.tmpdir(),'dotas-backup-'));try{const file=path.join(dir,'backup.sqlite3');exec('VACUUM INTO ?',[file]);return new Blob([fs.readFileSync(file)],{type:'application/x-sqlite3'});}finally{fs.rmSync(dir,{recursive:true,force:true});}}return new Blob([engine.capi.sqlite3_js_db_export(db.pointer)],{type:'application/x-sqlite3'});},
async restore(file,options={}){if(options.confirm!==true)throw Error('Confirmação obrigatória');if(!isNode){if(!db||migrationLocked||running||timer||api.getQueue().length)throw Error('Banco ocupado ou fila pendente');if(!(file instanceof Blob))throw Error('Backup Blob obrigatório');const dest=options.destination;if(typeof dest!=='string'||!/^recover_[a-zA-Z0-9_-]+$/.test(dest)||dest===name)throw Error('Destino novo deve começar com recover_');const bytes=new Uint8Array(await file.arrayBuffer());if(new TextDecoder().decode(bytes.subarray(0,16))!=='SQLite format 3\u0000')throw Error('Arquivo SQLite inválido');const pool=await engine.installOpfsSAHPoolVfs({name:'dotas-'+dest});const filename='/'+dest+'.sqlite3';if(pool.getFileNames().length)throw Error('Destino existente');let candidate;try{pool.importDb(filename,bytes);candidate=new pool.OpfsSAHPoolDb(filename);const integrity=candidate.exec({sql:'PRAGMA integrity_check',rowMode:'array',returnValue:'resultRows'});const foreign=candidate.exec({sql:'PRAGMA foreign_key_check',rowMode:'array',returnValue:'resultRows'});if(integrity.length!==1||integrity[0][0]!=='ok'||foreign.length)throw Error('Backup inválido');candidate.close();candidate=null;return {restored:true,destination:dest,activeDatabaseUnchanged:true};}catch(e){candidate?.close();if(pool.getFileNames().includes(filename))pool.unlink(filename);throw e;}finally{await pool.pauseVfs?.();}}if(!db||migrationLocked||running||timer||api.getQueue().length)throw Error('Banco ocupado ou fila pendente');if(!(file instanceof Blob))throw Error('Backup Blob obrigatório');const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),{DatabaseSync}=require('node:sqlite');const bytes=Buffer.from(await file.arrayBuffer());if(bytes.subarray(0,16).toString()!=='SQLite format 3\u0000')throw Error('Arquivo SQLite inválido');const dir=fs.mkdtempSync(path.join(os.tmpdir(),'dotas-restore-'));try{const source=path.join(dir,'source.sqlite3');fs.writeFileSync(source,bytes);const check=new DatabaseSync(source,{readOnly:true});try{if(!check.prepare('PRAGMA integrity_check').all().every(r=>Object.values(r)[0]==='ok')||check.prepare('PRAGMA foreign_key_check').all().length)throw Error('Backup inválido');}finally{check.close()}if(typeof options.destination!=='string'||!options.destination.endsWith('.sqlite3'))throw Error('Informe destino novo .sqlite3');fs.copyFileSync(source,path.resolve(options.destination),fs.constants.COPYFILE_EXCL);return {restored:true,destination:path.resolve(options.destination),activeDatabaseUnchanged:true};}finally{fs.rmSync(dir,{recursive:true,force:true});}},
checkIntegrity(){return exec('PRAGMA integrity_check');},optimize(){exec('PRAGMA optimize');},getStorageInfo(){if(isNode)return {pageCount:exec('PRAGMA page_count')[0].page_count,pageSize:exec('PRAGMA page_size')[0].page_size};return navigator.storage.estimate();}
};
async function pushInternal(serverId,options={}){
 if(!server(serverId).enabled)return;
 for(const op of api.getQueue({serverId})){
  if(options.table&&op.table!==options.table)continue;
  if(!server(serverId).enabled)break;
  if(op.dependencies.some(dep=>api.getQueue({operationId:dep}).length))break;
  try{
   const result=await api.sendOperation(serverId,op);
   const key=JSON.stringify([serverId,op.operationId]);
   receipts.set(key,result);
   try{api.confirmOperation(op.operationId,serverId,result);}finally{receipts.delete(key);}
  }catch(e){exec("UPDATE _dotas_queue SET state='error',error=? WHERE operation_id=? AND server_id=?",[String(e.message||e),op.operationId,serverId]);throw e;}
 }
}
async function pullInternal(serverId,table,filters={}){
 if(!server(serverId).enabled)return;
 const cursor=exec('SELECT cursor FROM _dotas_cursor WHERE server_id=? AND table_name=?',[serverId,table])[0]?.cursor||null;
 const result=await api.receiveUpdates(serverId,table,cursor);
 if(!Array.isArray(result.operations)||typeof result.cursor!=='string'||result.operations.some(o=>o.table!==table))throw Error('Resposta inválida');
 return tx(()=>{apply(serverId,result.operations);exec('INSERT INTO _dotas_cursor VALUES (?,?,?) ON CONFLICT(server_id,table_name) DO UPDATE SET cursor=excluded.cursor',[serverId,table,result.cursor]);});
}
// Aplicação de operações remotas e conciliação
function apply(serverId,operations){
 for(const op of operations){
  if(!op.operationId||!op.id||!targets(op.table).includes(serverId))throw Error('Operação remota inválida');
  if(exec('SELECT 1 FROM _dotas_inbox WHERE server_id=? AND operation_id=?',[serverId,op.operationId]).length)continue;
  if(!exec('SELECT 1 FROM _dotas_ack WHERE server_id=? AND operation_id=?',[serverId,op.operationId]).length){
   const local=api.getQueue().filter(q=>q.table===op.table&&q.id===op.id);
   if(local.some(q=>q.operation==='create'||q.operation==='delete')||(local.length&&op.operation!=='update'))throw Error('Conflito estrutural pendente');
   if(op.operation==='update'&&local.length){
    const keys=new Set(local.flatMap(q=>Object.keys(q.data||{})).filter(k=>!['updated_at','synced_at'].includes(k)));
    if(Object.keys(op.data||{}).some(k=>keys.has(k)))throw Error('Conflito de campo pendente');
    const changes={...op.data};delete changes.updated_at;delete changes.synced_at;
    if(Object.keys(changes).length)mutate('update',op.table,op.id,changes,true);
    exec('UPDATE '+ident(op.table)+' SET synced_at=NULL WHERE id=?',[op.id]);
   }else{mutate(op.operation,op.table,op.id,op.data,true);}
  }
  exec('INSERT INTO _dotas_inbox VALUES (?,?)',[serverId,op.operationId]);
 }
}

// Motor declarativo de migrações. DDL local somente; nunca envia SQL ao servidor.
const controls=new Set(['id','created_at','updated_at','synced_at']);
const field=(k)=>{ident(k);if(controls.has(k.toLowerCase()))throw Error('Campo reservado');return ident(k);};
const type=v=>{if(typeof v!=='string'||!/^(TEXT|INTEGER|REAL|BLOB|NUMERIC)( NOT NULL)?$/i.test(v))throw Error('Tipo inválido');return v;};
const tableGuard=t=>{ident(t);if(!api.describeTable(t).length)throw Error('Tabela inexistente');if(locks.size||running||targets(t).length||api.getQueue().some(q=>q.table.toLowerCase()===t.toLowerCase()))throw Error('Alteração estrutural bloqueada: sincronização ou vínculo ativo');};
const actions=['createTable','updateTable','dropTable','renameTable','addColumn','removeColumn','renameColumn','alterColumn','createIndex','dropIndex','addConstraint','removeConstraint'];

// Reconstrução restrita: somente DDL simples produzido pelo próprio serviço.
// Não interpretar SQL arbitrário nem remover dependências silenciosamente.
function rebuildSimple(t,column,newType,check){
 tableGuard(t);if(!check){field(column);type(newType);}
 const cols=api.describeTable(t);
 if(!check&&!cols.some(c=>c.name===column))throw Error('Coluna inexistente');
 const objects=exec("SELECT type,name,sql FROM sqlite_master WHERE type IN ('table','view','trigger','index') AND sql IS NOT NULL");
 if(objects.some(o=>o.type==='view'||o.type==='trigger'))throw Error('Views ou triggers exigem reconstrução especializada');
 if(api.listTables().some(n=>exec('PRAGMA foreign_key_list('+ident(n)+')').some(f=>f.table.toLowerCase()===t.toLowerCase())))throw Error('Dependência referencial');
 const original=objects.find(o=>o.type==='table'&&o.name===t)?.sql;
 const def=c=>ident(c.name)+' '+type(c.type)+(c.pk?' PRIMARY KEY':'')+(c.notnull?' NOT NULL':'');
 const prefix='CREATE TABLE '+ident(t)+' ('+cols.map(def).join(',');
 const suffix=original?.startsWith(prefix)?original.slice(prefix.length,-1):null;
 const checks=[],foreignKeys=[];let rest=suffix;
 const fkSQL=v=>',CONSTRAINT '+ident(v.name)+' FOREIGN KEY ('+ident(v.column)+') REFERENCES '+ident(v.references.table)+' ('+ident(v.references.column)+')';
 const pattern=/^,CONSTRAINT "?(ck_[A-Za-z0-9_]+)"? CHECK \("?(\w+)"? (>=|<=|!=|=|>|<) (-?\d+(?:\.\d+)?(?:e[+-]?\d+)?)\)/i;
 while(rest){const m=rest.match(pattern);if(!m){const fk=rest.match(/^,CONSTRAINT "?(fk_[A-Za-z0-9_]+)"? FOREIGN KEY \("?(\w+)"?\) REFERENCES "?(\w+)"? \("?(\w+)"?\)/);if(!fk)break;const [,name,column,table,target]=fk;foreignKeys.push({name,column,references:{table,column:target}});rest=rest.slice(fk[0].length);continue;}const [,name,column,operator,value]=m;if(!cols.some(c=>c.name===column)||!Number.isFinite(Number(value)))break;checks.push({name,column,operator,value:Number(value)});rest=rest.slice(m[0].length);}
 const expected=prefix+checks.map(v=>',CONSTRAINT '+ident(v.name)+' CHECK ('+ident(v.column)+' '+v.operator+' '+String(v.value)+')').join('')+foreignKeys.map(fkSQL).join('')+')';
 const indexes=exec('PRAGMA index_list('+ident(t)+')').filter(i=>i.origin!=='pk');
 if(rest!==''||original!==expected||cols.some(c=>c.dflt_value!==null||c.pk>1)||indexes.some(i=>i.origin!=='c'||i.partial))throw Error('Estrutura não suportada para reconstrução');
 const indexSQL=indexes.map(i=>{
  const keys=exec('PRAGMA index_xinfo('+ident(i.name)+')').filter(x=>x.key);
  if(!keys.length||keys.some(x=>x.cid<0||x.desc||x.coll!=='BINARY'))throw Error('Índice complexo não suportado');
  return 'CREATE '+(i.unique?'UNIQUE ':'')+'INDEX '+ident(i.name)+' ON '+ident(t)+' ('+keys.map(x=>ident(x.name)).join(',')+')';
 });
 const tmp='rebuild_'+uid().replaceAll('-','');
 const names=cols.map(c=>ident(c.name)).join(',');
 const exact=cols.flatMap(c=>['typeof('+ident(c.name)+')','hex(CAST('+ident(c.name)+' AS BLOB))',ident(c.name)+' IS NULL']).join(',');
 const defs=cols.map(c=>!check&&c.name===column?ident(c.name)+' '+newType:def(c));
 if(check?.removeForeign){const i=foreignKeys.findIndex(v=>v.name===check.removeForeign);if(i<0)throw Error('FK inexistente');foreignKeys.splice(i,1);}else if(check?.type==='foreignKey'){const v=check;if(typeof v.name!=='string'||!v.name.startsWith('fk_')||!cols.some(c=>c.name===v.column)||!v.references||v.references.table.toLowerCase()===t.toLowerCase()||!api.describeTable(v.references.table).some(c=>c.name===v.references.column&&c.pk===1)||api.describeTable(v.references.table).filter(c=>c.pk).length!==1||foreignKeys.some(f=>f.name===v.name))throw Error('FK inválida');foreignKeys.push(v);}else if(check?.remove){const i=checks.findIndex(v=>v.name===check.remove);if(i<0)throw Error('CHECK inexistente');checks.splice(i,1);}else if(check){const {name,column,operator,value}=check;if(!cols.some(c=>c.name===column)||!['>=','<=','>','<','=','!='].includes(operator)||typeof value!=='number'||!Number.isFinite(value)||!name.startsWith('ck_'))throw Error('CHECK inválido');if(checks.some(v=>v.name===name))throw Error('CHECK duplicado');checks.push({name,column,operator,value});}
 for(const v of checks)defs.push('CONSTRAINT '+ident(v.name)+' CHECK ('+ident(v.column)+' '+v.operator+' '+String(v.value)+')');
 for(const v of foreignKeys)defs.push(fkSQL(v).slice(1));
 const before=exec('SELECT COUNT(*) AS n FROM '+ident(t))[0].n;
 exec('CREATE TABLE '+ident(tmp)+' ('+defs.join(',')+')');
 exec('INSERT INTO '+ident(tmp)+' ('+names+') SELECT '+names+' FROM '+ident(t));
 const after=exec('SELECT COUNT(*) AS n FROM '+ident(tmp))[0].n;
 if(before!==after)throw Error('Contagem divergente');
 // Não permitir coerção silenciosa de valores pelo novo tipo.
 if(exec('SELECT '+exact+' FROM '+ident(t)+' EXCEPT SELECT '+exact+' FROM '+ident(tmp)).length||exec('SELECT '+exact+' FROM '+ident(tmp)+' EXCEPT SELECT '+exact+' FROM '+ident(t)).length)throw Error('Conversão alteraria valores');
 exec('DROP TABLE '+ident(t));exec('ALTER TABLE '+ident(tmp)+' RENAME TO '+ident(t));
 for(const sql of indexSQL)exec(sql);
 if(exec('PRAGMA foreign_key_check').length||!exec('PRAGMA integrity_check').every(r=>Object.values(r)[0]==='ok'))throw Error('Integridade inválida');
}

function structural(action,a){
 const t=a.table;
 if(action==='createTable'){if(api.describeTable(t).length)throw Error('Tabela já existe');return api.createTable(t,a.schema);}
 tableGuard(t);const q=ident(t);
 switch(action){
 case 'updateTable':for(const [k,v] of Object.entries(a.changes))exec('ALTER TABLE '+q+' ADD COLUMN '+field(k)+' '+type(v));break;
 case 'dropTable':exec('DROP TABLE '+q);break;
 case 'renameTable':if(api.describeTable(a.name).length)throw Error('Destino existente');exec('ALTER TABLE '+q+' RENAME TO '+ident(a.name));break;
 case 'addColumn':exec('ALTER TABLE '+q+' ADD COLUMN '+field(a.column)+' '+type(a.type));break;
 case 'removeColumn':exec('ALTER TABLE '+q+' DROP COLUMN '+field(a.column));break;
 case 'renameColumn':exec('ALTER TABLE '+q+' RENAME COLUMN '+field(a.column)+' TO '+field(a.name));break;
 case 'createIndex':if(!Array.isArray(a.columns)||!a.columns.length)throw Error('Colunas obrigatórias');exec('CREATE '+(a.unique?'UNIQUE ':'')+'INDEX '+ident(a.name)+' ON '+q+' ('+a.columns.map(ident).join(',')+')');break;
 case 'dropIndex':if(!api.listIndexes(t).some(i=>i.name===a.name&&i.origin==='c'))throw Error('Índice não removível');exec('DROP INDEX '+ident(a.name));break;
 case 'alterColumn':return rebuildSimple(t,a.column,a.type);
 case 'addConstraint':{
 const v=a.constraint;
 if(v?.type==='foreignKey'){if(Object.keys(v).some(k=>!['type','name','column','references'].includes(k))||!v.references||Object.keys(v.references).some(k=>!['table','column'].includes(k)))throw Error('FK inválida');return rebuildSimple(t,null,null,v);}
 if(v?.type==='check'){if(Object.keys(v).some(k=>!['type','name','column','operator','value'].includes(k)))throw Error('CHECK inválido');return rebuildSimple(t,null,null,v);}
 if(!v||v.type!=='unique'||Object.keys(v).some(k=>!['type','name','columns'].includes(k)))throw Error('Somente restrição unique por índice suportada');
 ident(v.name);if(!v.name.startsWith('uq_'))throw Error('Nome de restrição deve começar com uq_');
 if(!Array.isArray(v.columns)||!v.columns.length||new Set(v.columns).size!==v.columns.length)throw Error('Colunas inválidas');
 return structural('createIndex',{table:t,name:v.name,columns:v.columns,unique:true});
 }
 case 'removeConstraint':{
 if(typeof a.name==='string'&&a.name.startsWith('fk_'))return rebuildSimple(t,null,null,{removeForeign:a.name});
 if(typeof a.name==='string'&&a.name.startsWith('ck_'))return rebuildSimple(t,null,null,{remove:a.name});
 if(typeof a.name!=='string'||!a.name.startsWith('uq_')||!exec('PRAGMA index_list('+q+')').some(i=>i.name===a.name&&i.unique&&i.origin==='c'))throw Error('Restrição unique removível inexistente');
 return structural('dropIndex',{table:t,name:a.name});
 }
 default:throw Error('Ação inválida');
 }
}
function validateDefinition(m){if(!m||typeof m.id!=='string'||!/^[a-zA-Z0-9_.-]+$/.test(m.id)||typeof m.name!=='string'||!m.name.trim()||!Array.isArray(m.up)||!m.up.length||!Array.isArray(m.down)||!Array.isArray(m.dependencies||[])||(m.dependencies||[]).some(d=>typeof d!=='string'||d===m.id))throw Error('Migração inválida');for(const a of [...m.up,...m.down]){if(!a||!actions.includes(a.action))throw Error('Ação inválida');ident(a.table);}return JSON.parse(JSON.stringify({...m,dependencies:m.dependencies||[]}));}
function definitions(){return exec('SELECT * FROM _dotas_migrations ORDER BY rowid').map(r=>({...parse(r.definition),applied:!!r.applied}));}
function ordered(){const all=definitions(),map=new Map(all.map(m=>[m.id,m])),visiting=new Set(),done=new Set(),out=[];function visit(m){if(done.has(m.id))return;if(visiting.has(m.id))throw Error('Dependência circular');visiting.add(m.id);for(const d of m.dependencies){if(!map.has(d))throw Error('Dependência ausente: '+d);visit(map.get(d));}visiting.delete(m.id);done.add(m.id);out.push(m);}all.forEach(visit);return out;}
function executeMigration(id,down,options={}){migrationJournal();if(exec('SELECT 1 FROM _dotas_core_history LIMIT 1').length)throw Error('Histórico Dotas Migration ativo: use dotas.migration');const m=definitions().find(x=>x.id===id);if(!m)throw Error('Migração inexistente');if(m.applied!==down)throw Error('Estado incompatível');if(down&&!m.down.length)throw Error('Migração irreversível');const all=ordered();if(down?all.some(x=>x.applied&&x.dependencies.includes(id)):m.dependencies.some(d=>!all.find(x=>x.id===d).applied))throw Error('Dependências impedem execução');const steps=down?m.down:m.up;if(steps.some(a=>['dropTable','removeColumn','alterColumn','removeConstraint'].includes(a.action))&&options.confirmDestructive!==true)throw Error('Confirmação destrutiva obrigatória');const started=Date.now();try{return tx(()=>{for(const a of steps)structural(a.action,a);if(exec('PRAGMA foreign_key_check').length)throw Error('Violação de chave estrangeira');if(!exec('PRAGMA integrity_check').every(r=>Object.values(r)[0]==='ok'))throw Error('Integridade inválida');exec('UPDATE _dotas_migrations SET applied=? WHERE id=?',[down?0:1,id]);exec('INSERT INTO _dotas_migration_history(id,direction,status,at,duration,error) VALUES (?,?,?,?,?,?)',[id,down?'down':'up','ok',now(),Date.now()-started,null]);return id;});}catch(e){exec('INSERT INTO _dotas_migration_history(id,direction,status,at,duration,error) VALUES (?,?,?,?,?,?)',[id,down?'down':'up','error',now(),Date.now()-started,e.message]);throw e;}}
// API interna de migrações legadas
const migrationApi={
 createMigration:validateDefinition,
 registerMigration(m){m=validateDefinition(m);const old=definitions().find(x=>x.id===m.id);if(old){delete old.applied;if(json(old)!==json(m))throw Error('Definição imutável');return m.id;}exec('INSERT INTO _dotas_migrations VALUES (?,?,0)',[m.id,json(m)]);return m.id;},
 runMigration(id,options){return executeMigration(id,false,options);},
 migrate(options){return ordered().filter(m=>!m.applied).map(m=>executeMigration(m.id,false,options));},
 rollbackMigration(id,options){return executeMigration(id,true,options);},
 rollback(count=1,options){if(!Number.isSafeInteger(count)||count<1)throw Error('Quantidade inválida');return ordered().filter(m=>m.applied).reverse().slice(0,count).map(m=>executeMigration(m.id,true,options));},
 listMigrations:definitions,getMigration(id){return definitions().find(m=>m.id===id)||null;},
 getMigrationStatus(){const all=definitions();return {applied:all.filter(m=>m.applied).length,pending:all.filter(m=>!m.applied).length};},
 getMigrationHistory(){return exec('SELECT * FROM _dotas_migration_history ORDER BY seq');},
 getPendingMigrations(){return ordered().filter(m=>!m.applied);},
 validateMigration:validateDefinition,validateMigrations(){ordered();return true;},
 getSchemaVersion(){return ordered().filter(m=>m.applied).map(m=>m.id);},
 compareSchema(expected){const actual=migrationApi.getSchema();return {equal:json(actual)===json(expected),actual,expected};},
 previewMigration(id){const m=migrationApi.getMigration(id);if(!m)throw Error('Migração inexistente');return {id,steps:m.applied?m.down:m.up,executed:false};},
 exportMigrations(){return definitions().map(({applied,...m})=>m);},
 importMigrations(items){if(!Array.isArray(items))throw Error('Lista inválida');return tx(()=>{const ids=items.map(m=>migrationApi.registerMigration(m));ordered();return ids;});},
 renameTable(table,name){return tx(()=>structural('renameTable',{table,name}));},
 addColumn(table,column,type){return tx(()=>structural('addColumn',{table,column,type}));},
 removeColumn(table,column,options={}){if(!options.confirmDestructive)throw Error('Confirmação obrigatória');return tx(()=>structural('removeColumn',{table,column}));},
 renameColumn(table,column,name){return tx(()=>structural('renameColumn',{table,column,name}));},
 alterColumn(table,column,type){return tx(()=>structural('alterColumn',{table,column,type}));},
 createIndex(table,name,columns,options={}){return tx(()=>structural('createIndex',{table,name,columns,unique:options.unique}));},
 dropIndex(table,name){return tx(()=>structural('dropIndex',{table,name}));},
 listIndexes(table){return exec('PRAGMA index_list('+ident(table)+')');},
 addConstraint(table,constraint){return tx(()=>structural('addConstraint',{table,constraint}));},
 removeConstraint(table,name){return tx(()=>structural('removeConstraint',{table,name}));},
 getSchema(){return api.listTables().sort().map(table=>({table,columns:api.describeTable(table),indexes:migrationApi.listIndexes(table),sql:exec('SELECT sql FROM sqlite_master WHERE type=? AND name=?',['table',table])[0]?.sql}));}
};
Object.assign(api,migrationApi);
 // Adaptador nativo: transação SQLite inclui DDL e histórico durável.
 const migrationJournal=()=>exec('CREATE TABLE IF NOT EXISTS _dotas_core_history(seq INTEGER PRIMARY KEY,id TEXT NOT NULL,version TEXT NOT NULL,checksum TEXT NOT NULL,status TEXT NOT NULL)');
 const coreHistory=()=>{migrationJournal();if(exec('SELECT 1 FROM _dotas_migrations WHERE applied=1 LIMIT 1').length)throw Error('Histórico legado ativo: conversão explícita necessária');return exec('SELECT id,version,checksum,status FROM _dotas_core_history ORDER BY seq')};
 const coreSchema=()=>({tables:Object.fromEntries(api.listTables().map(t=>[t,{
 columns:Object.fromEntries(api.describeTable(t).map(c=>[c.name,{type:c.type,notNull:!!c.notnull,primaryKey:!!c.pk,defaultValue:c.dflt_value}])),
 indexes:Object.fromEntries(exec('PRAGMA index_list('+ident(t)+')').filter(i=>i.origin==='c').map(i=>[i.name,{unique:!!i.unique,columns:exec('PRAGMA index_info('+ident(i.name)+')').map(x=>x.name),partial:!!i.partial}])),
 sql:exec('SELECT sql FROM sqlite_master WHERE type=? AND name=?',['table',t])[0]?.sql
 }]))});
 function coreApply(m,d,context){
  migrationJournal();
  const apply=()=>{
   if(context.signal?.aborted)throw Error('Migração cancelada');
   const latest=coreHistory().filter(h=>h.id===m.id).at(-1);
   if(d==='up'&&latest?.status==='applied'||d==='down'&&(latest?.status!=='applied'||latest.checksum!==context.checksum))throw Error('Histórico incompatível');
   for(const o of m[d]){
    const [t,a,b]=o.args;
    if(o.type==='createTable'){
     if(api.describeTable(t).length)throw Error('Tabela existente');
     if(Object.keys(a).some(k=>k!=='columns'))throw Error('Opções de tabela não suportadas');const defs=Object.entries(a.columns).map(([n,v])=>{if(Object.keys(v).some(k=>!['type','primaryKey','notNull'].includes(k)))throw Error('Opção de coluna não suportada');return ident(n)+' '+type(v.type)+(v.primaryKey?' PRIMARY KEY':'')+(v.notNull?' NOT NULL':'')});
     if(!defs.length)throw Error('Colunas obrigatórias');
     exec('CREATE TABLE '+ident(t)+' ('+defs.join(',')+')');
    }else if(o.type==='dropTable'){exec('DROP TABLE '+ident(t));}
    else if(o.type==='renameTable'){exec('ALTER TABLE '+ident(t)+' RENAME TO '+ident(a));}
    else if(o.type==='addColumn'){if(Object.keys(b).some(k=>!['type','notNull'].includes(k)))throw Error('Opção de coluna não suportada');exec('ALTER TABLE '+ident(t)+' ADD COLUMN '+ident(a)+' '+type(b.type)+(b.notNull?' NOT NULL':''));}
    else if(o.type==='renameColumn'){exec('ALTER TABLE '+ident(t)+' RENAME COLUMN '+ident(a)+' TO '+ident(b));}
    else if(o.type==='addConstraint'){structural('addConstraint',{table:t,constraint:a});}
    else if(o.type==='removeConstraint'){structural('removeConstraint',{table:t,name:a});}
    else if(o.type==='alterColumn'){if(!b||Object.keys(b).some(k=>!['type','notNull'].includes(k)))throw Error('Opção de coluna não suportada');rebuildSimple(t,a,b.type+(b.notNull?' NOT NULL':''));}
    else if(o.type==='removeColumn'){exec('ALTER TABLE '+ident(t)+' DROP COLUMN '+ident(a));}
    else if(o.type==='createIndex'){if(!Array.isArray(b.columns)||!b.columns.length)throw Error('Colunas obrigatórias');exec('CREATE '+(b.unique?'UNIQUE ':'')+'INDEX '+ident(a)+' ON '+ident(t)+' ('+b.columns.map(ident).join(',')+')');}
    else if(o.type==='dropIndex'){const found=exec('PRAGMA index_list('+ident(t)+')').some(i=>i.name===a);if(!found)throw Error('Índice inexistente na tabela');exec('DROP INDEX '+ident(a));}
    else throw Object.assign(Error('Operação não suportada: '+o.type),{code:'UNSUPPORTED'});
   }
   if(exec('PRAGMA foreign_key_check').length)throw Error('Integridade referencial inválida');
   exec('INSERT INTO _dotas_core_history(id,version,checksum,status) VALUES (?,?,?,?)',[m.id,m.version,context.checksum,d==='up'?'applied':'rolledBack']);
  };return migrationLocked?apply():tx(apply);
 }
 internalMigration={_coreSchema:coreSchema,_coreHistory:coreHistory,_coreApply:coreApply};
 if(isNode){
  const core=require('../dotas.js');
  let held=false;
  if(core.migration)core.migration.registerAdapter('sqlite',{capabilities:{transactionalDDL:true,operations:[...SQLITE_MIGRATION_OPERATIONS],distributedLock:true,atomicPlan:true},getSchema:async()=>coreSchema(),getMigrationHistory:async()=>coreHistory(),withLock:async fn=>{if(held||running||timer||locks.size)throw Error('SQLite ocupado');held=true;try{migrationJournal();exec('BEGIN IMMEDIATE');migrationLocked=true;try{const result=await fn();exec('COMMIT');return result}catch(e){exec('ROLLBACK');throw e}finally{migrationLocked=false}}finally{held=false}},applyMigration:async(m,d,ctx)=>coreApply(m,d,ctx),checkIntegrity:async()=>api.checkIntegrity()});
 }


$.sqlite=Object.freeze(Object.fromEntries(Object.entries(api).map(([key,fn])=>[key,(...args)=>{if(migrationLocked)throw Error('Migração em andamento');return fn(...args)}])));
})(service);

return {service,internalMigration};
}

// 04 — Front-end: Worker e fachada do navegador.
function installWorker({service,internalMigration}){
const pending=new Map();let seq=0;
self.dotasRequest=options=>new Promise((resolve,reject)=>{const id=++seq;pending.set(id,{resolve,reject});self.postMessage({network:id,options});});
self.onmessage=async ({data:m})=>{if(m.networkResult){const p=pending.get(m.networkResult);pending.delete(m.networkResult);if(p)m.error?p.reject(restoreError(m.error)):p.resolve(m.value);return;}try{const internal=internalMigration;const fn=Object.hasOwn(internal,m.method)?internal[m.method]:Object.hasOwn(service.sqlite,m.method)?service.sqlite[m.method]:null;if(typeof fn!=='function')throw Error('Método inválido');let value=await fn(...m.args);if(m.method==='init')value=true;self.postMessage({id:m.id,value});}catch(e){self.postMessage({id:m.id,error:errorPayload(e)});}};
}
function createBrowserFacade(dotas){'use strict';const scriptUrl=document.currentScript?.src;if(!dotas||!scriptUrl)throw Error('Carregue Dotas Core e SQLite por script externo');let worker,seq=0,held=false;const pending=new Map(),requests=new Map();const methods='init createTable updateTable dropTable listTables describeTable create read update delete count exists transaction addServer updateServer removeServer listServers enableServer disableServer checkServer setServerPriority setTableServers enqueue getQueue processQueue retryOperation confirmOperation removeOperation getQueueStatus sync syncServer syncTable push pull applyRemote startSync stopSync getSyncStatus request sendOperation sendBatch receiveUpdates checkConnection abortRequest backup restore checkIntegrity optimize getStorageInfo createMigration registerMigration runMigration migrate rollbackMigration rollback listMigrations getMigration getMigrationStatus getMigrationHistory getPendingMigrations validateMigration validateMigrations getSchemaVersion compareSchema previewMigration exportMigrations importMigrations renameTable addColumn removeColumn renameColumn alterColumn createIndex dropIndex listIndexes addConstraint removeConstraint getSchema'.split(' ');
function open(){if(worker)return;worker=new Worker(new URL(scriptUrl));worker.onmessage=({data:m})=>{if(m.abort){requests.get(m.abort)?.abort();return;}if(m.network){const o=m.options;const target=worker;const controller=new AbortController();requests.set(o.requestId,controller);Promise.resolve().then(()=>{if(!dotas.ajax)throw Error('Dotas AJAX não carregado');return dotas.ajax(o.url,{method:o.method,...(['GET','HEAD'].includes(o.method.toUpperCase())?{params:o.data}:{data:o.data}),responseType:'json',timeout:o.timeout,retries:0,signal:controller.signal});}).then(result=>{if(worker===target)target.postMessage({networkResult:m.network,value:result.data})},error=>{if(worker===target)target.postMessage({networkResult:m.network,error:errorPayload(error)})}).finally(()=>requests.delete(o.requestId));return;}const p=pending.get(m.id);if(p){pending.delete(m.id);m.error?p.reject(restoreError(m.error)):p.resolve(m.value);}};worker.onerror=e=>{for(const p of pending.values())p.reject(Error(e.message||'Falha no worker SQLite'));pending.clear();for(const controller of requests.values())controller.abort();requests.clear();worker.terminate();worker=null;};}
// Fachada do navegador: comunicação assíncrona com o Worker.
// Construção da fachada assíncrona.
const api=Object.freeze(Object.fromEntries(methods.map(method=>[method,(...args)=>held?Promise.reject(Error('Migração em andamento')):rpcCall(method,...args)])));
function rpcCall(method,...args){return new Promise((resolve,reject)=>{let id;try{open();id=++seq;pending.set(id,{resolve,reject});worker.postMessage({id,method,args});}catch(e){if(id!==undefined)pending.delete(id);reject(e);}});}
// Registro da fachada e adaptador do navegador.
 dotas.extend('sqlite',api);
 if(dotas.migration){const rpc=rpcCall;dotas.migration.registerAdapter('sqlite',{capabilities:{transactionalDDL:true,distributedLock:false,operations:[...SQLITE_MIGRATION_OPERATIONS]},getSchema:()=>rpc('_coreSchema'),getMigrationHistory:()=>rpc('_coreHistory'),withLock:async fn=>{if(held||pending.size||requests.size)throw Error('SQLite ocupado');if(!navigator.locks)throw Error('Web Locks indisponível');held=true;try{return await navigator.locks.request('dotas-sqlite-migration',fn)}finally{held=false}},applyMigration:(m,d,ctx)=>rpc('_coreApply',m,d,{checksum:ctx.checksum,planId:ctx.planId}),checkIntegrity:()=>rpc('checkIntegrity')});}

}

// 05 — Back-end: fachada CommonJS.
function installNode({service}){
const dotas=require('../dotas.js');const api=Object.freeze(Object.fromEntries(Object.entries(service.sqlite).map(([key,fn])=>[key,async(...args)=>{const result=await fn(...args);return key==='init'?true:result}])));dotas.extend('sqlite',api);module.exports=api;
}

// 06 — Funções públicas: seleção da fachada por ambiente.
const isWorker=typeof WorkerGlobalScope!=='undefined'&&self instanceof WorkerGlobalScope;

// 07 — Registro e exportação.
if(isNode)installNode(createSQLiteRuntime());
else if(isWorker)installWorker(createSQLiteRuntime());
else if(typeof document!=='undefined')createBrowserFacade(window.dotas);
