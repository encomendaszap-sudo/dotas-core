<div align="center">

# Dotas Core

**Um núcleo. Múltiplos serviços. Dois ambientes.**

![Versão](https://img.shields.io/badge/versão-1.0.0-blue)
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
    D -. futuro .-> E[AJAX]
    D -. futuro .-> F[SQLite]
    D -. futuro .-> G[Adaptadores de ambiente]
```

Toda a implementação da biblioteca permanece em um único arquivo, [dotas.js](dotas.js). As extensões são registradas internamente, com documentação própria. As aplicações consumidoras não precisam conhecer seus detalhes privados.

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

Copie o mesmo arquivo para o projeto consumidor. Não há pacote npm publicado nem suporte ESM formalizado nesta versão. O exemplo registra um serviço demonstrativo, não incluído por padrão.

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

- [x] Núcleo extensível 1.0.0
- [x] Documentação e contrato de extensões
- [x] Testes iniciais em contextos simulados
- [ ] Testes reais automatizados em navegador e Node.js
- [ ] Serviço AJAX nativo
- [ ] Migração das 78 funções SQLite existentes
- [ ] Adaptadores específicos de ambiente e integração com aplicações

A ordem é indicativa, não autorização automática de implementação.

## Estrutura

```text
dotas-core/
├── dotas.js   # Núcleo, extensões e documentação técnica
├── AGENTS.md  # Instruções para agentes
└── README.md  # Visão geral e integração
```

## Desenvolvimento e agentes

Leia [AGENTS.md](AGENTS.md) e os cabeçalhos internos de [dotas.js](dotas.js). Preserve a API, use chamadas diretas entre serviços e mantenha documentação e versões coerentes. Não introduza dependências, Observer ou arquivos adicionais de implementação sem autorização.

## Estado e limitações

Versão 1.0.0: núcleo inicial. Testes simulados de registro, consulta, ambientes e rejeição de nomes foram realizados no projeto de origem. Testes reais ainda pendentes. AJAX, SQLite, sincronização e integração de aplicações não estão implementados neste repositório. Nenhuma licença de distribuição foi definida.

---

**Dotas Core** · JavaScript universal · 1.0.0
