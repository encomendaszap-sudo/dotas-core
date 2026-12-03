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


## SQLite — 1.4.2 / Migration — 1.0.5
SQLite mantém 78 funções legadas, OPFS no navegador e node:sqlite no Node 22/24. Adaptador Migration suporta oito operações estruturais; carregue Migration antes de SQLite no navegador. Node usa transação de plano inteiro e bloqueio SQLite; navegador usa Web Locks para coordenar planos, sem garantia de isolamento de CRUD entre abas. Backup exportável; restauração e conversão de histórico legado ainda não habilitadas. A versão anterior 1.4.1 passou nos três ambientes no commit 9d177c4; novas versões aguardam regressão. Não usar em produção sem validação adicional.
