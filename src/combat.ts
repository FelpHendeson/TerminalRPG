import { CLASSES, ITEMS, MONSTERS, type MonsterTemplate } from "./data.ts";
import { attackOf, defenseOf, gainXp, addItem, useItem, type Hero } from "./hero.ts";
import { randInt, type Rng } from "./rng.ts";

export interface Monster {
  template: MonsterTemplate;
  name: string;
  hp: number;
  maxHp: number;
  atk: number;
  def: number;
}

export function spawnMonster(id: string, heroLevel = 1): Monster {
  const t = MONSTERS[id];
  // Monstros comuns crescem um pouco com o herói, para não virar passeio.
  const scale = t.boss ? 1 : 1 + Math.max(0, heroLevel - 1) * 0.05;
  const hp = Math.round(t.hp * scale);
  return {
    template: t,
    name: t.name,
    hp,
    maxHp: hp,
    atk: Math.round(t.atk * scale),
    def: t.def,
  };
}

/** Dano base: ataque menos metade da defesa, com variação e mínimo de 1. */
export function rollDamage(rng: Rng, atk: number, def: number): number {
  const base = atk - Math.floor(def / 2);
  const variance = randInt(rng, -1, 2);
  return Math.max(1, base + variance);
}

export type PlayerAction =
  | { type: "attack" }
  | { type: "skill" }
  | { type: "item"; itemId: string }
  | { type: "flee" };

export type TurnOutcome = "continue" | "won" | "lost" | "fled";

export interface TurnResult {
  log: string[];
  outcome: TurnOutcome;
}

/** Resolve um turno completo: ação do herói e, se o monstro sobreviver, o contra-ataque. */
export function playTurn(hero: Hero, monster: Monster, action: PlayerAction, rng: Rng): TurnResult {
  const log: string[] = [];
  const cls = CLASSES[hero.classId];

  switch (action.type) {
    case "attack": {
      const crit = rng() < cls.critChance;
      let dmg = rollDamage(rng, attackOf(hero), monster.def);
      if (crit) dmg = Math.round(dmg * 1.8);
      monster.hp -= dmg;
      log.push(`${crit ? "CRÍTICO! " : ""}Você causa ${dmg} de dano em ${monster.name}.`);
      break;
    }
    case "skill": {
      if (hero.mp < cls.skill.cost) {
        log.push(`Mana insuficiente para ${cls.skill.name}.`);
        return { log, outcome: "continue" };
      }
      hero.mp -= cls.skill.cost;
      let dmg: number;
      if (hero.classId === "guerreiro") {
        dmg = rollDamage(rng, attackOf(hero) * 2, monster.def);
      } else if (hero.classId === "mago") {
        dmg = 10 + hero.level * 3 + randInt(rng, 0, 3);
      } else {
        dmg = Math.round(rollDamage(rng, attackOf(hero), monster.def) * 1.8);
      }
      monster.hp -= dmg;
      log.push(`Você usa ${cls.skill.name} e causa ${dmg} de dano!`);
      break;
    }
    case "item": {
      const msg = useItem(hero, action.itemId);
      if (!msg) {
        log.push("Você não tem esse item.");
        return { log, outcome: "continue" };
      }
      log.push(msg);
      break;
    }
    case "flee": {
      if (monster.template.boss) {
        log.push("Não há como fugir desta luta!");
      } else if (rng() < 0.5) {
        log.push("Você conseguiu fugir!");
        return { log, outcome: "fled" };
      } else {
        log.push("Você tentou fugir, mas não conseguiu.");
      }
      break;
    }
  }

  if (monster.hp <= 0) {
    monster.hp = 0;
    log.push(...reward(hero, monster, rng));
    return { log, outcome: "won" };
  }

  // Contra-ataque. O chefe às vezes solta um golpe mais forte.
  let atk = monster.atk;
  let prefix = "";
  if (monster.template.boss && rng() < 0.25) {
    atk = Math.round(atk * 1.6);
    prefix = "O Senhor do Eclipse invoca a escuridão! ";
  }
  const dmg = rollDamage(rng, atk, defenseOf(hero));
  hero.hp = Math.max(0, hero.hp - dmg);
  log.push(`${prefix}${monster.name} causa ${dmg} de dano em você.`);

  if (hero.hp <= 0) return { log, outcome: "lost" };
  return { log, outcome: "continue" };
}

function reward(hero: Hero, monster: Monster, rng: Rng): string[] {
  const t = monster.template;
  const gold = randInt(rng, t.gold[0], t.gold[1]);
  hero.gold += gold;
  const log = [`Você derrotou ${monster.name}! +${t.xp} XP, +${gold} de ouro.`];
  if (t.drop && rng() < t.drop.chance) {
    addItem(hero, t.drop.item);
    log.push(`${monster.name} deixou cair: ${ITEMS[t.drop.item].name}.`);
  }
  const levels = gainXp(hero, t.xp);
  if (levels > 0) log.push(`Você subiu para o nível ${hero.level}! Vida e mana restauradas.`);
  return log;
}

/** Penalidade de derrota: perde metade do ouro e acorda na vila. */
export function applyDefeat(hero: Hero): number {
  const lost = Math.floor(hero.gold / 2);
  hero.gold -= lost;
  hero.hp = hero.maxHp;
  hero.mp = hero.maxMp;
  hero.location = "vila";
  hero.towerFloor = 0;
  return lost;
}
