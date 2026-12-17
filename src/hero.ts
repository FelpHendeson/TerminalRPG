import { CLASSES, ITEMS, type ClassId, type LocationId } from "./data.ts";

export interface Hero {
  name: string;
  classId: ClassId;
  level: number;
  xp: number;
  hp: number;
  mp: number;
  maxHp: number;
  maxMp: number;
  baseAtk: number;
  baseDef: number;
  gold: number;
  inventory: Record<string, number>;
  weapon: string | null;
  armor: string | null;
  location: LocationId;
  towerFloor: number;
  bossDefeated: boolean;
}

export function createHero(name: string, classId: ClassId): Hero {
  const c = CLASSES[classId];
  return {
    name,
    classId,
    level: 1,
    xp: 0,
    hp: c.base.maxHp,
    mp: c.base.maxMp,
    maxHp: c.base.maxHp,
    maxMp: c.base.maxMp,
    baseAtk: c.base.atk,
    baseDef: c.base.def,
    gold: 20,
    inventory: { pocao: 2 },
    weapon: null,
    armor: null,
    location: "vila",
    towerFloor: 0,
    bossDefeated: false,
  };
}

export function attackOf(h: Hero): number {
  return h.baseAtk + (h.weapon ? ITEMS[h.weapon].atk ?? 0 : 0);
}

export function defenseOf(h: Hero): number {
  return h.baseDef + (h.armor ? ITEMS[h.armor].def ?? 0 : 0);
}

export function xpToNext(level: number): number {
  return 20 * level;
}

/** Soma XP e sobe de nível quantas vezes for preciso. Retorna os níveis ganhos. */
export function gainXp(h: Hero, amount: number): number {
  h.xp += amount;
  let gained = 0;
  while (h.xp >= xpToNext(h.level)) {
    h.xp -= xpToNext(h.level);
    h.level += 1;
    gained += 1;
    const g = CLASSES[h.classId].growth;
    h.maxHp += g.maxHp;
    h.maxMp += g.maxMp;
    h.baseAtk += g.atk;
    h.baseDef += g.def;
  }
  if (gained > 0) {
    h.hp = h.maxHp;
    h.mp = h.maxMp;
  }
  return gained;
}

export function addItem(h: Hero, id: string, qty = 1): void {
  h.inventory[id] = (h.inventory[id] ?? 0) + qty;
}

export function removeItem(h: Hero, id: string): boolean {
  if (!h.inventory[id]) return false;
  h.inventory[id] -= 1;
  if (h.inventory[id] <= 0) delete h.inventory[id];
  return true;
}

/** Usa um consumível. Retorna a mensagem do efeito, ou null se não pôde usar. */
export function useItem(h: Hero, id: string): string | null {
  const item = ITEMS[id];
  if (!item || item.kind !== "consumable" || !h.inventory[id]) return null;
  removeItem(h, id);
  const parts: string[] = [];
  if (item.heal) {
    const before = h.hp;
    h.hp = Math.min(h.maxHp, h.hp + item.heal);
    parts.push(`+${h.hp - before} de vida`);
  }
  if (item.mana) {
    const before = h.mp;
    h.mp = Math.min(h.maxMp, h.mp + item.mana);
    parts.push(`+${h.mp - before} de mana`);
  }
  return `Você usou ${item.name}: ${parts.join(", ")}.`;
}

/** Equipa uma arma ou armadura do inventário; a peça antiga volta para a mochila. */
export function equip(h: Hero, id: string): string | null {
  const item = ITEMS[id];
  if (!item || !h.inventory[id] || item.kind === "consumable") return null;
  removeItem(h, id);
  const slot = item.kind === "weapon" ? "weapon" : "armor";
  const old = h[slot];
  if (old) addItem(h, old);
  h[slot] = id;
  return `Você equipou ${item.name}.`;
}

export function buy(h: Hero, id: string): string | null {
  const item = ITEMS[id];
  if (!item || h.gold < item.price) return null;
  h.gold -= item.price;
  addItem(h, id);
  return `Você comprou ${item.name} por ${item.price} de ouro.`;
}
