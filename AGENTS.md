# AGENTS.md — Dotas Core

## Missão e autoridade

Atue como especialista em JavaScript universal, arquitetura modular, segurança e testes. O objetivo é uma biblioteca pequena, previsível, extensível e fácil de integrar por pessoas e IA. Leia este arquivo e o cabeçalho de dotas.js antes de qualquer alteração. As instruções específicas de cada extensão complementam este contrato. Em conflito, preserve segurança e contratos e solicite decisão do responsável.

## Arquitetura obrigatória

- Núcleo em dotas.js; cada extensão em extensions/<nome>.js, com documentação e regras específicas junto ao código.
- Identificador público dotas; registro exclusivamente por dotas.extend(nome, serviço).
- Nomes de módulos minúsculos ASCII, métodos camelCase, verbos claros.
- Serviços objetos ou funções; dependências explícitas, registradas antes do consumo; chamadas diretas. Sem Observer, dependências circulares ou mutação de protótipos.
- Lógica universal primeiro; adaptadores browser, Node e worker protegidos por detecção de ambiente.
- Não alterar núcleo para acomodar módulos sem necessidade demonstrada.
- Não executar conexões, timers, migrações ou operações de negócio na carga.
- Não introduzir dependências externas, empacotadores ou novos padrões sem autorização.
- Não incluir segredos, credenciais ou dados privados no arquivo compartilhado.

## Papéis de trabalho

O mesmo agente pode assumir os papéis abaixo; não criar agentes ou cronogramas adicionais por padrão.

1. Arquiteto: identificar contratos, reutilização e impacto nos ambientes.
2. Implementador: fazer a menor alteração coerente, validar entradas e preservar assinaturas.
3. Auditor: testar sucesso, falhas, regressões, isolamento e segurança; corrigir problemas encontrados.
4. Documentador: atualizar cabeçalhos, API, versões, exemplos, limitações e evidências.

## Organização interna obrigatória

Estrutura obrigatória das extensões, nesta ordem: 01 documentação e agente; 02 configurações e constantes; 03 funções privadas universais; 04 recursos exclusivos do front-end; 05 recursos exclusivos do back-end; 06 funções públicas; 07 registro e exportação. Identifique seções sem implementação por comentário; não crie código vazio nem duplique lógica universal. Proteja APIs específicas por detecção de ambiente.

## Contrato de novas extensões

No cabeçalho inicial do arquivo, documentar nome, versão, finalidade, responsabilidades, ambientes, dependências, regras específicas do agente, API completa (assinaturas, tipos, defaults, retornos, erros, efeitos), inicialização, exemplos, limitações, testes e histórico. Documentar cada função pública. Não acrescentar propriedades públicas sem contrato. Funções puras síncronas; I/O assíncrono por Promise. Não silenciar falhas.

## Fluxo de implementação

Ler o código atual e os contratos; planejar brevemente; implementar apenas o escopo solicitado; testar; auditar; corrigir; verificar o commit e comunicar evidências. Não declarar sucesso sem comprovação. Testar Node real e navegador real quando aplicável; simulação não substitui execução real. Testes podem ficar separados da biblioteca quando autorizados. Não modificar aplicações consumidoras sem autorização.

## Versionamento

Versão atual 1.2.0 (AJAX 1.0.0; Migration 1.0.4). SemVer: patch para correções, minor para adições compatíveis, major para quebra autorizada. Atualizar versão da biblioteca e da extensão afetada em mudanças funcionais, histórico e README. Alterações exclusivamente documentais não exigem incremento. Não alterar assinaturas existentes sem autorização.

## Segurança e integração

Validação de entrada, erros claros, isolamento de ambientes, inicialização explícita e encerramento documentado. Autorização de operações protegidas pertence ao servidor. Não confiar no navegador para segurança. Não publicar credenciais, nem introduzir dependências ou licenças sem avaliação e autorização. O repositório é público.

## Estado inicial

Núcleo 1.0.0 importado do repositório Base. AJAX implementado em extensions/ajax.js; SQLite ainda não incorporado. A futura migração deve preservar as 78 funções SQLite e verificar seus contratos e testes antes de substituir a implementação original. Não migrar nem alterar aplicações consumidoras sem solicitação. Não confundir testes simulados anteriores com testes reais. O README é a visão de integração; dotas.js é a referência técnica.

## Migration — regras obrigatórias

- Extensão `extensions/migration.js` 1.0.4; 108 funções públicas; sem SQL universal.
- Preservar as sete seções e a API pública. Manifestos e migrações devem ser JSON serializável.
- Planejar, aprovar e executar separadamente. Invalidar planos quando configuração ou registros mudarem. Nunca executar alterações destrutivas automaticamente.
- Adaptadores devem garantir bloqueio, histórico durável, verificação estrutural e recuperação. Não simular sucesso de recursos ausentes.
- Testes de contrato em Node.js 22/24 aprovados no Actions #31 (1.0.4); Chromium aprovado no Actions #21 (1.0.2); regressão 1.0.4 pendente. Adaptadores reais ainda não implementados. Não confundir teste simulado com certificação de banco.


## SQLite — 1.5.0 / Migration — 1.0.5
78 funções SQLite e 108 Migration. Node 22/24 e Chromium OPFS. Recuperação em destino separado; nunca sobrescrever banco ativo. Reconstrução restrita preserva índices simples e CHECK numéricos; UNIQUE por índice uq_, CHECK ck_, FK simples fk_ para chave primária única. Bloquear dependências de entrada, views, triggers e DDL não reconhecido. Carregar Migration antes de SQLite no navegador. Não misturar históricos legados. Versão 1.4.10 aprovada em Node 22/24; 1.5.0 aguarda CI. Não considerar pronta para produção sem validação adicional.


## Fechamento da etapa de estabilização — SQLite 1.5.1

Node 22, Node 24 e Chromium aprovados no commit 912106d. A fachada bloqueia chamadas durante migrações; OPFS não oferece acesso simultâneo garantido entre abas. Histórico legado ativo exige conversão explícita futura, sem conversão automática. Chaves compostas, cascatas, triggers, views e reconstrução complexa ficam para etapa estrutural; não são requisitos desta etapa. Testes específicos de concorrência adicionados, aguardando CI. Não declarar suporte integral nem prontidão de produção.


## Encerramento estrutural — SQLite 1.5.4

Versões de referência: Core 1.2.0, AJAX 1.0.0, Migration 1.0.5, SQLite 1.5.4. SQLite mantém 78 funções públicas e sete divisões ordenadas; núcleo compartilhado, Worker, navegador e fachada Node encapsulados. Carregamento explícito: Core, Migration (quando necessário, antes de SQLite), SQLite; AJAX antes do transporte HTTP. CI Node 22, Node 24 e Chromium aprovada no commit b3ebe4dfdf4afafc96ffbc962600fb0e105dd6e5. Encerrar refatoração estética: funções compactadas não impedem aceite desta etapa. Próxima etapa: auditoria final de contratos, documentação e evidências; não ampliar escopo. Limitações de OPFS entre abas, histórico legado e DDL complexo permanecem documentadas, sem promessa de suporte integral ou produção.


## Aceite final do escopo atual

CI de referência 47200887419 aprovada nos três ambientes. Versões Core 1.2.0, AJAX 1.0.0, Migration 1.0.5 e SQLite 1.5.4. Encerrar o ciclo de desenvolvimento atual; não reabrir etapas por estética ou funcionalidades fora do escopo. README consolidado prevalece sobre descrições históricas de estado. Limitações documentadas não equivalem a suporte implementado. Não declarar prontidão de produção nem cobertura integral. Novas funcionalidades requerem novo planejamento.

## Evolução autorizada — SQLite 1.6.0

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

Não introduzir paginação, exclusão lógica, novas tabelas, alteração do cursor ou cache automático neste escopo. Preservar as 78 funções públicas. A aceitação histórica de 1.5.4 não certifica o novo comportamento.
