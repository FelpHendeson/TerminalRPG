# Domínio do jogo (`lib/game`)

Regras do RPG em TypeScript puro, sem React, Next ou Supabase. A interface e a persistência só consomem estas classes.

| Arquivo | O que tem |
| --- | --- |
| `atributos.ts` | Atributos base, status derivados, `Modificador` e `calcularStatus` |
| `entidade.ts` | `Entidade`, base abstrata de tudo que luta (vida, mana, dano, cura) |
| `personagem.ts` | `Personagem`: XP e níveis, pontos, ouro, equipamentos, inventário, viagem, save |
| `inimigo.ts` | `Inimigo` (instância criada de um `DadosInimigo`), IA simples, recompensa e loot |
| `itens.ts` | `Item`, `Equipamento`, `Consumivel`, `Material` e a fábrica `criarItem` |
| `inventario.ts` | `Inventario` por espaços, com pilhas |
| `local.ts` | `Local` (encontros, conexões) e `Mundo` (regras de viagem) |
| `combate.ts` | Fórmulas puras: dano, crítico, esquiva, chance de fuga |
| `batalha.ts` | `Batalha` por turnos com log de eventos |
| `catalogo.ts` | `Registro<T>` e `Catalogo` com as definições estáticas (itens, inimigos) |
| `rng.ts` | Sorte injetável (`rngComSemente`, `rngFixo` para testes) |

## Como crescer em cima disso

- **Novo atributo ou status:** acrescente nas listas de `atributos.ts` e na fórmula de `derivarStatus`.
- **Buffs, classes, passivas:** expresse como `Modificador` e some em `modificadores()` da entidade.
- **Novo tipo de item:** crie a subclasse em `itens.ts`, acrescente o formato em `DadosItem` e o caso em `criarItem`.
- **Novo efeito de consumível:** acrescente em `EfeitoConsumivel` e em `Consumivel.usar`.
- **Novo comportamento de inimigo:** acrescente em `Comportamento` e em `Inimigo.escolherAcao`.
- **Nova ação de combate (habilidades, defender):** acrescente em `AcaoJogador` e em `Batalha.acaoDoJogador`, gerando um `EventoBatalha`.
- **Conteúdo (itens, inimigos, mapas):** é só dado. Saves guardam ids e resolvem pelo `Catalogo`.

Ações que podem falhar por regra de jogo retornam `Resultado` (`{ ok, motivo }`) em vez de lançar erro.

Testes: `npm run test:unit` (Vitest). Os testes e2e continuam em `tests/` com Playwright.
