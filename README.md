# Crônicas de Pedravale

Um pequeno RPG de texto para rodar no terminal, feito em TypeScript com Node.

> Esta branch é um projeto separado do RPG web que fica na `main`.

## Como jogar

Precisa de Node 20 ou mais novo.

```bash
npm install
npm start
```

Tudo é por menus numerados: digite o número da opção e aperte Enter.

## O jogo

- **3 classes:** Guerreiro (resistente), Mago (magia que ignora defesa) e Ladino (críticos frequentes), cada uma com uma habilidade especial que gasta mana.
- **4 locais:** a Vila de Pedravale (estalagem e loja), a Floresta Sussurrante, as Cavernas de Cinza (nível 3+) e a Torre do Eclipse (nível 5+).
- **Combate por turnos:** atacar, usar a habilidade, usar item ou fugir.
- **Progressão:** XP e níveis, ouro, poções, armas e armaduras.
- **Objetivo:** subir os andares da torre e derrotar o Senhor do Eclipse.
- **Save:** o jogo salva em `saves/save.json` e pergunta se quer continuar ao abrir.

Se cair em combate, você acorda na vila e perde metade do ouro.

## Estrutura

```
src/
  main.ts    laço do jogo, menus e telas
  data.ts    classes, itens, monstros e locais
  hero.ts    herói: níveis, inventário, loja, equipamento
  combat.ts  regras de combate (puras, testáveis)
  save.ts    salvar e carregar
  rng.ts     aleatoriedade com semente para testes
  io.ts      entrada/saída no terminal e cores
test/        testes (node:test)
```

## Scripts

- `npm start` roda o jogo
- `npm test` roda os testes
- `npm run typecheck` checa os tipos
