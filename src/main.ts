import { CLASSES, ITEMS, LOCATIONS, SHOP_STOCK, TOWER_FLOORS, type ClassId } from "./data.ts";
import { attackOf, buy, createHero, defenseOf, equip, useItem, xpToNext, type Hero } from "./hero.ts";
import { applyDefeat, playTurn, spawnMonster, type PlayerAction } from "./combat.ts";
import { hasSave, loadGame, saveGame } from "./save.ts";
import { defaultRng, pick, randInt } from "./rng.ts";
import { ask, bar, c, close, InputClosed, menu, print } from "./io.ts";

const rng = defaultRng;
const INN_PRICE = 8;

async function main(): Promise<void> {
  print(c.magenta(c.bold("\n  ⚔  CRÔNICAS DE PEDRAVALE  ⚔")));
  print(c.dim("  Um pequeno RPG de terminal\n"));

  let hero: Hero | null = null;
  if (hasSave()) {
    const choice = await menu("Encontrei um jogo salvo.", ["Continuar", "Novo jogo"]);
    if (choice === 0) hero = loadGame();
    if (choice === 0 && !hero) print(c.red("Não consegui ler o save. Começando um novo jogo."));
  }
  hero ??= await newGame();

  await gameLoop(hero);
}

async function newGame(): Promise<Hero> {
  let name = "";
  while (!name) name = (await ask("\nQual é o nome do seu herói? ")).slice(0, 20);
  const ids = Object.keys(CLASSES) as ClassId[];
  const idx = await menu(
    "Escolha sua classe:",
    ids.map((id) => `${c.bold(CLASSES[id].name)} ${c.dim("- " + CLASSES[id].description)}`),
  );
  const hero = createHero(name, ids[idx]);
  print(`\nBem-vindo, ${c.bold(hero.name)} o ${CLASSES[hero.classId].name}!`);
  print("Dizem que o Senhor do Eclipse aguarda no topo da torre ao norte.");
  print("Fortaleça-se na floresta, desça as cavernas e acabe com a escuridão.");
  return hero;
}

function showStatus(h: Hero): void {
  const cls = CLASSES[h.classId];
  print("");
  print(c.bold(`${h.name} · ${cls.name} nível ${h.level}`) + c.dim(`  (${LOCATIONS[h.location].name})`));
  print(`  Vida  ${bar(h.hp, h.maxHp, 20, c.green)}`);
  print(`  Mana  ${bar(h.mp, h.maxMp, 20, c.blue)}`);
  print(`  XP    ${bar(h.xp, xpToNext(h.level), 20, c.yellow)}`);
  print(`  Ataque ${attackOf(h)} · Defesa ${defenseOf(h)} · Ouro ${c.yellow(String(h.gold))}`);
  print(
    c.dim(
      `  Arma: ${h.weapon ? ITEMS[h.weapon].name : "nenhuma"} · Armadura: ${h.armor ? ITEMS[h.armor].name : "nenhuma"}`,
    ),
  );
}

async function gameLoop(hero: Hero): Promise<void> {
  for (;;) {
    if (hero.bossDefeated) {
      await ending(hero);
      return;
    }
    const loc = LOCATIONS[hero.location];
    print(`\n${c.bold(c.cyan("== " + loc.name + " =="))}`);
    print(c.dim(loc.description));

    const options: { label: string; run: () => Promise<boolean | void> }[] = [];
    if (loc.id === "vila") {
      options.push({ label: `Descansar na estalagem (${INN_PRICE} ouro)`, run: () => rest(hero) });
      options.push({ label: "Visitar a loja", run: () => shop(hero) });
    } else {
      options.push({ label: "Explorar", run: () => explore(hero) });
    }
    for (const n of loc.neighbors) {
      options.push({ label: `Ir para ${LOCATIONS[n].name}`, run: () => travel(hero, n) });
    }
    options.push({ label: "Ver status", run: async () => showStatus(hero) });
    options.push({ label: "Mochila", run: () => inventory(hero) });
    options.push({ label: "Salvar", run: async () => doSave(hero) });
    options.push({ label: "Sair do jogo", run: async () => true });

    const i = await menu("O que você faz?", options.map((o) => o.label));
    const quit = await options[i].run();
    if (quit) {
      const s = await menu("Salvar antes de sair?", ["Sim", "Não"]);
      if (s === 0) doSave(hero);
      print("Até a próxima aventura!");
      return;
    }
  }
}

function doSave(hero: Hero): void {
  saveGame(hero);
  print(c.green("Jogo salvo."));
}

async function rest(hero: Hero): Promise<void> {
  if (hero.hp === hero.maxHp && hero.mp === hero.maxMp) {
    print("Você já está descansado.");
    return;
  }
  if (hero.gold < INN_PRICE) {
    print(c.red("O estalajadeiro balança a cabeça: ouro insuficiente."));
    return;
  }
  hero.gold -= INN_PRICE;
  hero.hp = hero.maxHp;
  hero.mp = hero.maxMp;
  print(c.green("Você dorme uma noite tranquila. Vida e mana restauradas."));
}

async function shop(hero: Hero): Promise<void> {
  for (;;) {
    const labels = SHOP_STOCK.map((id) => {
      const it = ITEMS[id];
      const price = hero.gold >= it.price ? c.yellow(`${it.price}g`) : c.red(`${it.price}g`);
      return `${it.name} ${price} ${c.dim("- " + it.description)}`;
    });
    labels.push("Voltar");
    const i = await menu(`Loja do Bartolo (você tem ${hero.gold} de ouro)`, labels);
    if (i === SHOP_STOCK.length) return;
    const msg = buy(hero, SHOP_STOCK[i]);
    print(msg ? c.green(msg) : c.red("Você não tem ouro suficiente."));
    if (msg && ITEMS[SHOP_STOCK[i]].kind !== "consumable") {
      const e = await menu("Equipar agora?", ["Sim", "Não"]);
      if (e === 0) print(equip(hero, SHOP_STOCK[i]) ?? "");
    }
  }
}

async function inventory(hero: Hero): Promise<void> {
  for (;;) {
    const ids = Object.keys(hero.inventory);
    if (ids.length === 0) {
      print("Sua mochila está vazia.");
      return;
    }
    const labels = ids.map((id) => `${ITEMS[id].name} x${hero.inventory[id]} ${c.dim("- " + ITEMS[id].description)}`);
    labels.push("Voltar");
    const i = await menu("Mochila", labels);
    if (i === ids.length) return;
    const item = ITEMS[ids[i]];
    const msg = item.kind === "consumable" ? useItem(hero, item.id) : equip(hero, item.id);
    print(msg ?? "Nada acontece.");
  }
}

async function travel(hero: Hero, to: keyof typeof LOCATIONS): Promise<void> {
  const dest = LOCATIONS[to];
  if (dest.minLevel && hero.level < dest.minLevel) {
    print(c.yellow(`Um arrepio percorre sua espinha. Melhor voltar quando estiver no nível ${dest.minLevel}.`));
    const go = await menu("Ir mesmo assim?", ["Sim, sou corajoso", "Não"]);
    if (go === 1) return;
  }
  hero.location = to;
  if (to !== "torre") hero.towerFloor = 0;
}

async function explore(hero: Hero): Promise<void> {
  const loc = LOCATIONS[hero.location];

  if (loc.id === "torre") {
    hero.towerFloor += 1;
    if (hero.towerFloor > TOWER_FLOORS) {
      print(c.magenta("\nVocê chega ao topo da torre. O ar fica gelado..."));
      print(c.magenta("Uma silhueta envolta em sombras se vira: o Senhor do Eclipse!"));
      await fight(hero, "eclipse");
      return;
    }
    print(c.dim(`Você sobe para o andar ${hero.towerFloor} de ${TOWER_FLOORS}.`));
  }

  if (rng() < loc.encounterChance) {
    await fight(hero, pick(rng, loc.monsters));
    return;
  }
  const roll = rng();
  if (roll < 0.4) {
    const gold = randInt(rng, 3, 8 + hero.level * 2);
    hero.gold += gold;
    print(c.yellow(`Você encontra uma bolsinha esquecida com ${gold} de ouro.`));
  } else if (roll < 0.6) {
    hero.inventory.pocao = (hero.inventory.pocao ?? 0) + 1;
    print(c.green("Você encontra uma Poção entre as raízes."));
  } else {
    print(c.dim("Você explora a região, mas não encontra nada."));
  }
}

async function fight(hero: Hero, monsterId: string): Promise<void> {
  const m = spawnMonster(monsterId, hero.level);
  print(c.red(`\nUm ${m.name} aparece!`));
  const cls = CLASSES[hero.classId];

  for (;;) {
    print("");
    print(`  ${c.bold(m.name)}  ${bar(m.hp, m.maxHp, 20, c.red)}`);
    print(`  ${c.bold(hero.name)}  ${bar(hero.hp, hero.maxHp, 20, c.green)}  ${c.blue(`MP ${hero.mp}/${hero.maxMp}`)}`);

    const i = await menu("Sua vez:", [
      "Atacar",
      `${cls.skill.name} (${cls.skill.cost} MP)`,
      "Usar item",
      "Fugir",
    ]);
    let action: PlayerAction;
    if (i === 0) action = { type: "attack" };
    else if (i === 1) action = { type: "skill" };
    else if (i === 3) action = { type: "flee" };
    else {
      const usable = Object.keys(hero.inventory).filter((id) => ITEMS[id].kind === "consumable");
      if (usable.length === 0) {
        print("Você não tem itens usáveis.");
        continue;
      }
      const labels = usable.map((id) => `${ITEMS[id].name} x${hero.inventory[id]}`);
      labels.push("Voltar");
      const j = await menu("Qual item?", labels);
      if (j === usable.length) continue;
      action = { type: "item", itemId: usable[j] };
    }

    const result = playTurn(hero, m, action, rng);
    for (const line of result.log) print("  " + line);

    if (result.outcome === "won") {
      if (m.template.boss) hero.bossDefeated = true;
      return;
    }
    if (result.outcome === "fled") return;
    if (result.outcome === "lost") {
      const lost = applyDefeat(hero);
      print(c.red("\nVocê caiu em combate..."));
      print(`Você acorda na estalagem de Pedravale. Perdeu ${lost} de ouro.`);
      return;
    }
  }
}

async function ending(hero: Hero): Promise<void> {
  print(c.magenta(c.bold("\n  ☀  A luz volta a tocar a torre.  ☀")));
  print(`  ${hero.name} derrotou o Senhor do Eclipse no nível ${hero.level}.`);
  print("  Pedravale está a salvo, e seu nome será cantado nas tavernas.");
  print(c.dim("\n  Obrigado por jogar!"));
  doSave(hero);
}

main()
  .catch((err) => {
    if (err instanceof InputClosed) {
      print("\nAté a próxima!");
      return;
    }
    throw err;
  })
  .finally(close);
