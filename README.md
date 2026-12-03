<div align="center">

# Dotas Core

**Um núcleo. Múltiplos serviços. Dois ambientes.**

![Core](https://img.shields.io/badge/Core-1.2.0-blue)
![AJAX](https://img.shields.io/badge/AJAX-1.0.0-blue)
![Migration](https://img.shields.io/badge/Migration-1.0.5-blue)
![SQLite](https://img.shields.io/badge/SQLite-1.6.0-blue)
[![Testes](https://github.com/encomendaszap-sudo/dotas-core/actions/workflows/core-tests.yml/badge.svg)](https://github.com/encomendaszap-sudo/dotas-core/actions/workflows/core-tests.yml)

[Arquitetura](#arquitetura) · [Utilização](#utilização) · [Contratos](#contratos) · [Limitações](#limitações) · [Agentes](AGENTS.md)

</div>

## Arquitetura

Biblioteca JavaScript modular para navegador e Node.js, com carregamento seletivo e documentação interna para desenvolvimento assistido por IA.

```mermaid
flowchart TD
 A[Aplicação] --> C[Dotas Core]
 C --> H[AJAX]
 C --> M[Migration]
 C --> S[SQLite]
 M -->|Adaptador explícito| S
 S --> N[Node SQLite]
 S --> W[Worker / WASM / OPFS]
 S -. transporte opcional .-> H
```

| Módulo | Versão | Contrato |
| --- | --- | --- |
| [Core](dotas.js) | 1.2.0 | Registro e acesso a serviços |
| [AJAX](extensions/ajax.js) | 1.0.0 | 16 recursos HTTP |
| [Migration](extensions/migration.js) | 1.0.5 | 108 funções de contratos, planos e execução delegada |
| [SQLite](extensions/sqlite.js) | 1.6.0 | 78 funções de persistência, sincronização e migração |

## Utilização

### Node.js (22 ou 24)

```js
const dotas = require('./dotas.js');
require('./extensions/migration.js'); // opcional, antes de SQLite
require('./extensions/sqlite.js');
// require('./extensions/ajax.js'); // necessário para transporte HTTP
async function main() {
  await dotas.sqlite.init('demo');
  await dotas.sqlite.createTable('clientes', {nome:'TEXT'});
  await dotas.sqlite.create('clientes', {nome:'Exemplo'});
  console.log(await dotas.sqlite.read('clientes'));
}
main().catch(console.error);
```

### Navegador

```html
<script src="./dotas.js"></script>
<script src="./extensions/migration.js"></script>
<script src="./extensions/sqlite.js"></script>
<script src="./extensions/ajax.js"></script>
<script>
  dotas.sqlite.init('demo').catch(console.error);
</script>
```

Sirva os arquivos em contexto seguro (HTTPS ou localhost). SQLite no navegador utiliza Worker e WASM remoto fixado, com persistência OPFS. Não há pacote npm publicado nem contrato ESM formal.

## Contratos

- Core: `dotas(name)`, `dotas.extend(name,service)`, `dotas.has(name)`, `dotas.list()`, `dotas.version`, `dotas.environment`.
- AJAX: fetch nativo, cancelamento, timeout e retentativas restritas.
- Migration: manifesto declarativo, adaptadores por dialeto, planos com aprovação explícita, histórico e verificação de integridade. Não gera SQL universal.
- SQLite: inicialização explícita, CRUD local, fila por destino, backup e recuperação em destino separado. Migrações simples com bloqueios conservadores. Node utiliza transação para o plano; navegador não garante atomicidade do plano inteiro.

As assinaturas completas e regras de cada módulo estão no cabeçalho dos respectivos arquivos. A existência de uma função não implica cobertura individual completa.

### SQLite 1.6.0 — consulta local e fallback remoto

`await dotas.sqlite.read(table, filters, options)` consulta primeiro o SQLite local. Se houver registros, retorna imediatamente. Se o resultado estiver vazio, consulta o primeiro servidor vinculado e habilitado, por prioridade. Sem servidor ativo vinculado, retorna a lista local vazia. `localOnly: true` ou `limit: 0` impede o fallback.

O servidor deve implementar `POST query`, recebendo `{table, filters, options}` e retornando `{rows: [...]}`, inclusive uma lista vazia quando não houver resultados. Deve validar filtros, tabelas e permissões. AJAX precisa estar carregado. Os resultados remotos não são gravados automaticamente no cache; cursor, fila e sincronização permanecem independentes.

Falhas NETWORK e TIMEOUT são convertidas em `error.code === 'OFFLINE'`, indicando que a ausência de dados locais não confirma ausência no servidor. Erros HTTP, cancelamento e outros erros não são classificados como offline. Resposta com formato inválido gera INVALID_RESPONSE. O Worker preserva mensagem, código e status HTTP. Paginação e apresentação de mensagens são responsabilidades da aplicação; não foi acrescentada paginação à biblioteca.

```js
try {
  const registros = await dotas.sqlite.read('clientes', {nome: 'Exemplo'});
  console.log(registros);
} catch (error) {
  if (error.code === 'OFFLINE') console.warn(error.message);
  else throw error;
}
```

Implementação: [commit f3d1950](https://github.com/encomendaszap-sudo/dotas-core/commit/f3d1950e0b052691a36fb50ce0c467038845f0c6). Validação de sintaxe realizada; testes específicos do fallback e integração com servidor real ainda pendentes.

## Evolução

- [x] Planejamento
- [x] Implementação
- [x] Integração
- [x] Melhorias e estabilização
- [x] Auditoria estrutural
- [x] Auditoria final do escopo atual

## Evidências

[Execução histórica de referência 47200887419 (SQLite 1.5.4)](https://github.com/encomendaszap-sudo/dotas-core/actions/runs/47200887419): Node 22, Node 24 e Chromium aprovados, incluindo as suítes Core, AJAX, Migration e SQLite. Playwright é dependência de teste, não de execução da biblioteca.

## Limitações

- Sem garantia de acesso simultâneo ao mesmo banco OPFS entre abas ou recarga totalmente offline.
- Sem conversão automática de históricos legados.
- DDL complexo, chaves compostas, cascatas, autorreferências, triggers e views não possuem suporte integral de reconstrução.
- Adaptadores MySQL/PostgreSQL e integração real com servidores remotos não validados nesta entrega.
- Sem certificação de segurança, cobertura integral de funções ou aceite de produção.

## Desenvolvimento

Núcleo em dotas.js, extensões em extensions/, testes em testes/ e instruções em [AGENTS.md](AGENTS.md). Preserve cinco divisões do núcleo e sete divisões das extensões. Não introduza Observer, carregamento implícito ou novas dependências sem autorização. O ciclo anterior está encerrado no escopo validado; SQLite 1.6.0 é uma evolução posterior com validação específica pendente.
