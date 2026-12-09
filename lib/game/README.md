# Domínio do jogo (`lib/game`)

Regras do RPG em TypeScript puro, sem React, Next ou Supabase. A interface e a persistência só consomem estas classes.

Base de regras: a webnovel AURORUS (Bíblia v4.1 no Notion). Números de balanceamento são do jogo, não da novel.

| Arquivo | O que tem |
| --- | --- |
| `atributos.ts` | Atributos base, status derivados (inclui vazão, controle e recuperação de mana), `Modificador` |
| `racas.ts` | As 7 raças jogáveis da Fase 1: atributos iniciais, limites naturais, modificadores e passivas |
| `afinidade.ts` | Elementos (Sombras = Trevas = Escuridão) e graus de afinidade |
| `perigo.ts` | Classificação universal de perigo (10 classes) e valor-base em pontos |
| `habilidades.ts` | Habilidades Especiais, técnicas e maestria |
| `magia.ts` | Magias por aba, custo, vazão, Sobrecarga e Descontrole |
| `loja.ts` | Livros da Loja do Sistema |
| `calibracao.ts` | Questionário de calibração que sugere raça, afinidade e Habilidade Especial |
| `entidade.ts` | `Entidade`, base de tudo que luta; efeitos temporários e Esgotamento |
| `personagem.ts` | `Personagem` (transmigrador): estímulo de atributos, XP com trava de Despertar, pontos, técnicas, necessidades, bestiário |
| `criatura.ts` | `Criatura`: origem, perigo, comportamento ecológico, partes aproveitáveis |
| `itens.ts`, `inventario.ts` | Itens, consumíveis (saciar, hidratar, ferir) e inventário |
| `local.ts` | `Local` (bioma, água, abrigo, populações finitas, coleta) e `Mundo` |
| `combate.ts`, `batalha.ts` | Fórmulas e `Batalha` por turnos: atacar, conjurar, observar, defender, Habilidade Especial, item, fugir |
| `jornada.ts` | `Jornada`: tempo, necessidades, exploração, encontros, descanso, treino, Guia de chegada e save |
| `conteudo/aurorus.ts` | Conteúdo da Fase 1: região inicial, criaturas, itens, magias e livros |
| `catalogo.ts`, `rng.ts`, `resultado.ts` | Registro de definições, sorte injetável, resultado de ações |

Guardas do cânone que o código respeita: sem distribuição manual de atributos, sem loot mágico automático, pontos vêm do valor-base da criatura (inclusive flora), Bênção Elemental não se compra, o jogo não usa o protagonista nem a região reservada ao autor.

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

## Fase 3 (Social)

- `social.ts`: perfil público derivado do save (só nome, raça, nível e feitos) e critérios de ranking.
- Rotas em `app/api/jogo/social/*` (ranking, busca, amigos, mensagens, grupos) usam a sessão do usuário; o RLS da migração `20261209180000_social.sql` decide o que é permitido.

## Fase 4 (Armas da Alma, União, contratos, Despertar)

- `alma.ts`: Arma da Alma (selada → Primeira Liberação → Liberação Superior), forma verdadeira por Habilidade Especial e afinidade, habilidade exclusiva da arma, vínculo oculto (reconhecimento, compreensão, confiança, integração), cenas do mundo interior e condições do Modo União.
- `contratos.ts`: companheiro por contrato de besta (precisa comer) ou espiritual.
- `batalha.ts`: ações `liberar` e `uniao`; o companheiro ataca depois do jogador.
- `jornada.ts`: Forja Guiada, meditar e responder cenas, nomear o espírito, propor e desfazer contratos, provação do Despertar (falha lesiona, não mata).
