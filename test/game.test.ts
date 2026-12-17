import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createHero, gainXp, buy, equip, attackOf, useItem, xpToNext } from "../src/hero.ts";
import { applyDefeat, playTurn, rollDamage, spawnMonster } from "../src/combat.ts";
import { loadGame, saveGame } from "../src/save.ts";
import { seeded } from "../src/rng.ts";

test("dano nunca é menor que 1", () => {
  const rng = seeded(1);
  for (let i = 0; i < 100; i++) assert.ok(rollDamage(rng, 1, 50) >= 1);
});

test("subir de nível aumenta atributos e cura", () => {
  const h = createHero("Teste", "guerreiro");
  h.hp = 1;
  const levels = gainXp(h, xpToNext(1));
  assert.equal(levels, 1);
  assert.equal(h.level, 2);
  assert.equal(h.hp, h.maxHp);
  assert.equal(h.maxHp, 40);
});

test("XP sobrando pode subir vários níveis", () => {
  const h = createHero("Teste", "mago");
  assert.equal(gainXp(h, 20 + 40 + 5), 2);
  assert.equal(h.level, 3);
  assert.equal(h.xp, 5);
});

test("comprar e equipar arma soma ataque", () => {
  const h = createHero("Teste", "ladino");
  h.gold = 100;
  const before = attackOf(h);
  assert.ok(buy(h, "espada"));
  assert.equal(h.gold, 40);
  assert.ok(equip(h, "espada"));
  assert.equal(attackOf(h), before + 4);
  assert.equal(h.inventory.espada, undefined);
});

test("sem ouro não compra", () => {
  const h = createHero("Teste", "ladino");
  h.gold = 5;
  assert.equal(buy(h, "espada"), null);
  assert.equal(h.gold, 5);
});

test("poção cura sem passar do máximo", () => {
  const h = createHero("Teste", "guerreiro");
  h.hp = h.maxHp - 3;
  assert.ok(useItem(h, "pocao"));
  assert.equal(h.hp, h.maxHp);
  assert.equal(h.inventory.pocao, 1);
});

test("habilidade sem mana não gasta o turno", () => {
  const h = createHero("Teste", "mago");
  h.mp = 0;
  const m = spawnMonster("slime");
  const r = playTurn(h, m, { type: "skill" }, seeded(3));
  assert.equal(r.outcome, "continue");
  assert.equal(m.hp, m.maxHp);
  assert.equal(h.hp, h.maxHp);
});

test("vencer dá XP e ouro", () => {
  const h = createHero("Teste", "guerreiro");
  const m = spawnMonster("slime");
  m.hp = 1;
  const gold = h.gold;
  const r = playTurn(h, m, { type: "attack" }, seeded(7));
  assert.equal(r.outcome, "won");
  assert.equal(h.xp, 6);
  assert.ok(h.gold > gold);
});

test("não dá para fugir do chefe", () => {
  const h = createHero("Teste", "guerreiro");
  h.maxHp = h.hp = 999;
  const m = spawnMonster("eclipse");
  for (let s = 0; s < 20; s++) {
    assert.notEqual(playTurn(h, m, { type: "flee" }, seeded(s)).outcome, "fled");
  }
});

test("derrota leva de volta à vila e custa metade do ouro", () => {
  const h = createHero("Teste", "ladino");
  h.gold = 51;
  h.location = "cavernas";
  h.hp = 0;
  assert.equal(applyDefeat(h), 25);
  assert.equal(h.gold, 26);
  assert.equal(h.location, "vila");
  assert.equal(h.hp, h.maxHp);
});

test("salvar e carregar mantém o herói", () => {
  const path = join(mkdtempSync(join(tmpdir(), "rpg-")), "save.json");
  const h = createHero("Salvo", "mago");
  h.gold = 77;
  saveGame(h, path);
  assert.deepEqual(loadGame(path), h);
});

test("um guerreiro nível 6 equipado vence o chefe na maioria das lutas", () => {
  let wins = 0;
  for (let s = 0; s < 50; s++) {
    const rng = seeded(s);
    const h = createHero("Sim", "guerreiro");
    gainXp(h, 20 + 40 + 60 + 80 + 100);
    h.weapon = "lamina_runica";
    h.armor = "malha";
    h.inventory = { pocao_grande: 3, eter: 2 };
    const m = spawnMonster("eclipse");
    for (let turn = 0; turn < 200; turn++) {
      let action: Parameters<typeof playTurn>[2] = h.mp >= 3 ? { type: "skill" } : { type: "attack" };
      if (h.hp < 30 && h.inventory.pocao_grande) action = { type: "item", itemId: "pocao_grande" };
      const r = playTurn(h, m, action, rng);
      if (r.outcome === "won") wins++;
      if (r.outcome !== "continue") break;
    }
  }
  assert.ok(wins >= 30, `venceu ${wins}/50`);
});
