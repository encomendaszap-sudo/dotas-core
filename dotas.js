/**
 * DOTAS CORE — Núcleo universal | 1.2.0
 * 01. FINALIDADE: registro e acesso direto a serviços independentes.
 * 02. AGENTE: leia este cabeçalho e a documentação da extensão antes de editar.
 * Preserve assinaturas públicas; mantenha código, documentação e testes juntos.
 * Não introduza Observer ou dependências externas sem autorização; use extensions/ para serviços.
 * Cada extensão deve documentar finalidade, versão, ambientes, dependências,
 * assinaturas, parâmetros, retornos, erros, exemplos, limitações e testes.
 * Registre dependências antes dos consumidores; evite dependências circulares.
 * Separe recursos universais, navegador e Node. Nunca inclua segredos neste arquivo.
 * Não execute operações de negócio na carga; inicialização explícita.
 * Atualize versão e histórico a cada mudança funcional; teste ambos os ambientes.
 * 02.1 — AGENTE ESPECIALISTA / CONTRATO OBRIGATÓRIO DE EXTENSÕES
 * Atue como mantenedor JavaScript universal, com foco em simplicidade, segurança,
 * compatibilidade e preservação de contratos. Leia o AGENTS.md raiz e este arquivo.
 * Antes de criar: identifique a necessidade, procure funções existentes e reutilize.
 * Não duplique serviços nem crie abstrações sem necessidade comprovada.
 * Mantenha o núcleo neste arquivo; extensões independentes em extensions/<nome>.js.
 * Registre cada módulo uma única vez com dotas.extend("nome", service).
 * Nome do módulo: minúsculo, ASCII, sem hífen; métodos: camelCase, verbos claros.
 * Acesso público: dotas.nome.metodo(...); chamadas diretas, sem Observer ou eventos ocultos.
 * Use objetos de serviço ou funções conforme o contrato; mantenha detalhes privados
 * em escopo local. Não altere globais, protótipos ou serviços de terceiros.
 * Dependências explícitas: registre antes de usar, valide com dotas.has quando necessário.
 * Não use dependências circulares; não altere o núcleo para adicionar um módulo.
 * Separe lógica universal de adaptadores browser/Node/worker; não acesse APIs
 * exclusivas de um ambiente fora de sua proteção. Não carregue módulos Node no browser.
 * Não execute I/O, timers, conexões ou migrações automaticamente na carga.
 * Use inicialização explícita quando necessária; documente repetição e encerramento.
 * Funções síncronas para cálculos puros; Promise para I/O; não misture contratos.
 * Valide entradas; erros claros e consistentes; não silencie falhas nem simule sucesso.
 * Não inclua credenciais, dados privados ou autorização confiada ao navegador.
 * Validação e autorização de operações protegidas pertencem ao servidor.
 * Preserve contratos existentes; mudanças incompatíveis exigem autorização.
 * Estrutura obrigatória das extensões, nesta ordem: 01 documentação e agente; 02 configurações e constantes; 03 funções privadas universais; 04 recursos exclusivos do front-end; 05 recursos exclusivos do back-end; 06 funções públicas; 07 registro e exportação. Identifique seções sem implementação por comentário; não crie código vazio nem duplique lógica universal. Proteja APIs específicas por detecção de ambiente.
 * Cada extensão deve conter, no início do arquivo, o seguinte cabeçalho:
 *   SERVIÇO: dotas.<nome> | VERSÃO: x.y.z
 *   FINALIDADE / RESPONSABILIDADES / AMBIENTES / DEPENDÊNCIAS
 *   AGENTE: regras específicas, invariantes e pontos que não devem ser alterados
 *   API: assinatura, parâmetros (tipo/default), retorno, erros e efeitos colaterais
 *   INICIALIZAÇÃO / EXEMPLOS / LIMITAÇÕES / TESTES / HISTÓRICO
 * Documente todas as funções públicas, inclusive as adicionadas posteriormente.
 * Versão de extensão no cabeçalho (não adicionar propriedades públicas sem contrato).
 * Atualize a versão da biblioteca e da extensão quando houver mudança funcional:
 * patch para correção, minor para adição compatível, major para quebra autorizada.
 * Alteração exclusivamente documental não exige incremento funcional.
 * Fluxo de trabalho: ler, planejar brevemente, implementar, testar, auditar e corrigir.
 * Teste API, erros, dependências, regressões e isolamento de ambientes; valide em
 * Node real e navegador real quando aplicável. Simulações não equivalem a testes reais.
 * Registre evidências e limitações; nunca declare aprovação sem execução comprovada.
 * Não migre SQLite/jQuery nem altere carregamento, publicação ou arquitetura sem
 * autorização específica. Preserve o sistema existente durante a transição.
 * 03. API: dotas(nome): serviço ou undefined; extend(nome, objeto|função):
 * registra e retorna serviço, rejeita nomes inválidos ou reservados/duplicados.
 * has(nome): boolean; list(): array de nomes em ordem de registro.
 * version: string; environment: browser, node, worker ou unknown.
 * 04. USO: dotas.extend("math", {sum:(a,b)=>a+b}); dotas.math.sum(1,2).
 * Browser: script clássico; Node: require("./dotas.js") (CommonJS).
 * 05. LIMITES: registro em memória por contexto; sem sincronização entre contextos.
 * AJAX e Migration disponíveis em extensions/; SQLite ainda não migrado. Não substitui a biblioteca existente nesta etapa.
 * 06. HISTÓRICO: 1.0.0 — núcleo inicial; 1.1.0 — suporte organizacional a extensões externas; 1.2.0 — inclusão do Migration.
 */
(function (root) {
    "use strict";

    // 01 — Núcleo universal
    const services = new Map();
    const environment = typeof process !== "undefined" && process.versions?.node
        ? "node" : typeof window !== "undefined" && typeof document !== "undefined"
        ? "browser" : typeof WorkerGlobalScope !== "undefined" && root instanceof WorkerGlobalScope
        ? "worker" : "unknown";

    function dotas(name) {
        return services.get(name);
    }

    function extend(name, service) {
        if (typeof name !== "string" || !/^[a-z][a-z0-9_]*$/.test(name))
            throw new TypeError("Nome de extensão inválido");
        if (name in dotas || name === "then")
            throw new Error("Nome reservado ou extensão existente: " + name);
        if (service === null || !["object", "function"].includes(typeof service))
            throw new TypeError("Serviço inválido");
        Object.defineProperty(dotas, name, {value: service, enumerable: true});
        services.set(name, service);
        return service;
    }

    Object.defineProperties(dotas, {
        version: {value: "1.2.0", enumerable: true},
        environment: {value: environment, enumerable: true},
        extend: {value: extend, enumerable: true},
        has: {value: name => services.has(name), enumerable: true},
        list: {value: () => Array.from(services.keys()), enumerable: true}
    });

    // 02 — Serviços universais (registro pelas extensões externas)

    // 03 — Front-end (futuras extensões)
    if (environment === "browser") {
        // Registrar somente serviços compatíveis com navegador.
    }

    // 04 — Back-end (futuras extensões)
    if (environment === "node") {
        // Registrar somente serviços compatíveis com Node.js.
    }

    // 05 — Exportação
    if (typeof module !== "undefined" && module.exports) {
        module.exports = dotas;
    } else {
        if ("dotas" in root) throw new Error("Dotas Core já carregado");
        Object.defineProperty(root, "dotas", {value: dotas, enumerable: true});
    }
})(globalThis);
