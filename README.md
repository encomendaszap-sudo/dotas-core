<div align="center">

# Dotas Core

**Um núcleo. Múltiplos serviços. Dois ambientes.**

![Versão](https://img.shields.io/badge/versão-1.2.0-blue)
![JavaScript](https://img.shields.io/badge/JavaScript-nativo-F7DF1E)
![Node](https://img.shields.io/badge/Node.js-CommonJS-339933)
![Dependências](https://img.shields.io/badge/dependências_do_núcleo-0-success)

[Arquitetura](#arquitetura) · [Utilização](#utilização) · [API](#api) · [Evolução](#evolução) · [Agentes](AGENTS.md)

</div>

## Visão geral

Biblioteca JavaScript extensível, projetada para compartilhar serviços entre navegador e Node.js, com contratos simples e documentação especializada para desenvolvimento assistido por IA.

## Arquitetura

```mermaid
flowchart TD
    A[Aplicação web] --> C[Dotas Core]
    B[Aplicação Node.js] --> C
    C --> D[Registro de extensões]
    D --> E[AJAX]
    D -. futuro .-> F[SQLite]
    D -. futuro .-> G[Adaptadores de ambiente]
```

O núcleo permanece em [dotas.js](dotas.js). As extensões ficam em extensions/, com documentação própria. As aplicações consumidoras não precisam conhecer seus detalhes privados.

## Utilização

### Navegador

```html
<script src="./dotas.js"></script>
<script>
dotas.extend("math", { sum: (a, b) => a + b });
console.log(dotas.math.sum(2, 3));
</script>
```

### Node.js (CommonJS)

```js
const dotas = require("./dotas.js");
dotas.extend("math", { sum: (a, b) => a + b });
console.log(dotas.math.sum(2, 3));
```

Copie dotas.js e as extensões necessárias para o projeto consumidor. Não há pacote npm publicado nem suporte ESM formalizado nesta versão. O exemplo registra um serviço demonstrativo, não incluído por padrão.

## API

| Recurso | Contrato |
| --- | --- |
| `dotas(name)` | Retorna serviço registrado ou undefined |
| `dotas.extend(name, service)` | Registra objeto ou função; retorna o serviço |
| `dotas.has(name)` | Verifica registro |
| `dotas.list()` | Lista nomes em ordem de registro |
| `dotas.version` | Versão do núcleo |
| `dotas.environment` | browser, node, worker ou unknown |

Nomes inválidos, reservados e duplicados são rejeitados. O registro é local ao contexto de execução; não compartilha memória entre navegador e servidor.

## Evolução

- [x] Núcleo extensível 1.1.0
- [x] Documentação e contrato de extensões
- [x] Testes iniciais em contextos simulados
- [ ] Testes reais automatizados em navegador e Node.js
- [x] Serviço AJAX nativo (1.0.0; testes pendentes)
- [ ] Migração das 78 funções SQLite existentes
- [ ] Adaptadores específicos de ambiente e integração com aplicações

A ordem é indicativa, não autorização automática de implementação.

## Estrutura

```text
dotas-core/
├── dotas.js   # Núcleo universal
├── extensions/ajax.js # Transporte HTTP
├── AGENTS.md  # Instruções para agentes
└── README.md  # Visão geral e integração
```

## Desenvolvimento e agentes

Leia [AGENTS.md](AGENTS.md) e os cabeçalhos internos de [dotas.js](dotas.js). Preserve a API, use chamadas diretas entre serviços e mantenha documentação e versões coerentes. Não introduza dependências, Observer ou arquivos de implementação fora do padrão extensions/ sem autorização.

## Estado e limitações

Versão 1.2.0: núcleo com extensões AJAX e Migration. Testes reais de ambiente Node e Chromium executados no GitHub Actions; Migration usa adaptador simulado. SQLite, sincronização e integração de aplicações ainda não estão implementados. Nenhuma licença de distribuição foi definida.

---

**Dotas Core** · JavaScript universal · 1.2.0

## AJAX 1.0.0

No navegador, carregue `dotas.js` e depois `extensions/ajax.js`. No Node CommonJS, use `require('./extensions/ajax.js')` após importar o núcleo. A extensão registra `dotas.ajax` automaticamente. Exemplo: `await dotas.ajax.get('https://example.com/api')`. Retorna `{id,status,ok,url,headers,data}`. Consulte o cabeçalho da extensão para as 16 operações, opções e limites. Testes de integração pendentes.

## Dotas Migration — 1.0.4

Extensão independente em `extensions/migration.js`, com 108 funções públicas e zero dependências de produção. Carregue o Core antes da extensão no navegador; no Node.js, importe a extensão diretamente.

O manifesto declara a estrutura, o contrato define a interface e o adaptador executa as operações nativas. `migrate()`, `runMigration()` e `rollback()` produzem planos; `approvePlan(id, {allowDestructive:true})` autoriza o plano localmente e `executePlan(id)` executa sob bloqueio do adaptador. A aprovação local não substitui autorização do servidor.

Testes de contrato com adaptador simulado aprovados em Node.js 22 e 24 (Actions #31, Migration 1.0.4). Chromium aprovado no Actions #21 (Migration 1.0.2); regressão 1.0.4 pendente de confirmação. Nenhum adaptador de banco real foi certificado. Core 1.2.0 em validação.


## SQLite — 1.5.0 / Migration — 1.0.5
78 funções SQLite e 108 Migration. Node 22/24 e Chromium OPFS. Recuperação em destino separado; nunca sobrescrever banco ativo. Reconstrução restrita preserva índices simples e CHECK numéricos; UNIQUE por índice uq_, CHECK ck_, FK simples fk_ para chave primária única. Bloquear dependências de entrada, views, triggers e DDL não reconhecido. Carregar Migration antes de SQLite no navegador. Não misturar históricos legados. Versão 1.4.10 aprovada em Node 22/24; 1.5.0 aguarda CI. Não considerar pronta para produção sem validação adicional.


## Fechamento da etapa de estabilização — SQLite 1.5.1

Node 22, Node 24 e Chromium aprovados no commit 912106d. A fachada bloqueia chamadas durante migrações; OPFS não oferece acesso simultâneo garantido entre abas. Histórico legado ativo exige conversão explícita futura, sem conversão automática. Chaves compostas, cascatas, triggers, views e reconstrução complexa ficam para etapa estrutural; não são requisitos desta etapa. Testes específicos de concorrência adicionados, aguardando CI. Não declarar suporte integral nem prontidão de produção.


## Encerramento estrutural — SQLite 1.5.4

Versões de referência: Core 1.2.0, AJAX 1.0.0, Migration 1.0.5, SQLite 1.5.4. SQLite mantém 78 funções públicas e sete divisões ordenadas; núcleo compartilhado, Worker, navegador e fachada Node encapsulados. Carregamento explícito: Core, Migration (quando necessário, antes de SQLite), SQLite; AJAX antes do transporte HTTP. CI Node 22, Node 24 e Chromium aprovada no commit b3ebe4dfdf4afafc96ffbc962600fb0e105dd6e5. Encerrar refatoração estética: funções compactadas não impedem aceite desta etapa. Próxima etapa: auditoria final de contratos, documentação e evidências; não ampliar escopo. Limitações de OPFS entre abas, histórico legado e DDL complexo permanecem documentadas, sem promessa de suporte integral ou produção.
