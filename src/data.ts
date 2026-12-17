// Dados estáticos do jogo: classes, itens, monstros e locais.

export type ClassId = "guerreiro" | "mago" | "ladino";

export interface Stats {
  maxHp: number;
  maxMp: number;
  atk: number;
  def: number;
}

export interface HeroClass {
  id: ClassId;
  name: string;
  description: string;
  base: Stats;
  growth: Stats; // ganho por nível
  critChance: number;
  skill: { name: string; cost: number; description: string };
}

export const CLASSES: Record<ClassId, HeroClass> = {
  guerreiro: {
    id: "guerreiro",
    name: "Guerreiro",
    description: "Muita vida e defesa. Bate forte e aguenta pancada.",
    base: { maxHp: 32, maxMp: 6, atk: 6, def: 4 },
    growth: { maxHp: 8, maxMp: 1, atk: 2, def: 2 },
    critChance: 0.1,
    skill: { name: "Golpe Pesado", cost: 3, description: "Ataque com o dobro de força." },
  },
  mago: {
    id: "mago",
    name: "Mago",
    description: "Frágil, mas a magia ignora a defesa do inimigo.",
    base: { maxHp: 20, maxMp: 20, atk: 3, def: 2 },
    growth: { maxHp: 5, maxMp: 4, atk: 1, def: 1 },
    critChance: 0.05,
    skill: { name: "Bola de Fogo", cost: 5, description: "Dano mágico alto que ignora defesa." },
  },
  ladino: {
    id: "ladino",
    name: "Ladino",
    description: "Ágil e certeiro. Acerta críticos com frequência.",
    base: { maxHp: 25, maxMp: 10, atk: 5, def: 3 },
    growth: { maxHp: 6, maxMp: 2, atk: 2, def: 1 },
    critChance: 0.25,
    skill: { name: "Ataque Furtivo", cost: 4, description: "Crítico garantido." },
  },
};

export type ItemKind = "consumable" | "weapon" | "armor";

export interface Item {
  id: string;
  name: string;
  kind: ItemKind;
  price: number;
  description: string;
  heal?: number;
  mana?: number;
  atk?: number;
  def?: number;
}

export const ITEMS: Record<string, Item> = {
  pocao: { id: "pocao", name: "Poção", kind: "consumable", price: 10, heal: 15, description: "Recupera 15 de vida." },
  pocao_grande: { id: "pocao_grande", name: "Poção Grande", kind: "consumable", price: 25, heal: 40, description: "Recupera 40 de vida." },
  eter: { id: "eter", name: "Éter", kind: "consumable", price: 12, mana: 10, description: "Recupera 10 de mana." },
  adaga: { id: "adaga", name: "Adaga Afiada", kind: "weapon", price: 30, atk: 2, description: "+2 de ataque." },
  espada: { id: "espada", name: "Espada de Ferro", kind: "weapon", price: 60, atk: 4, description: "+4 de ataque." },
  lamina_runica: { id: "lamina_runica", name: "Lâmina Rúnica", kind: "weapon", price: 140, atk: 7, description: "+7 de ataque." },
  couro: { id: "couro", name: "Armadura de Couro", kind: "armor", price: 35, def: 2, description: "+2 de defesa." },
  malha: { id: "malha", name: "Cota de Malha", kind: "armor", price: 80, def: 4, description: "+4 de defesa." },
  placas: { id: "placas", name: "Armadura de Placas", kind: "armor", price: 150, def: 7, description: "+7 de defesa." },
};

export const SHOP_STOCK = ["pocao", "pocao_grande", "eter", "adaga", "espada", "lamina_runica", "couro", "malha", "placas"];

export interface MonsterTemplate {
  id: string;
  name: string;
  hp: number;
  atk: number;
  def: number;
  xp: number;
  gold: [number, number];
  boss?: boolean;
  drop?: { item: string; chance: number };
}

export const MONSTERS: Record<string, MonsterTemplate> = {
  slime: { id: "slime", name: "Slime Verde", hp: 12, atk: 4, def: 1, xp: 6, gold: [2, 5] },
  lobo: { id: "lobo", name: "Lobo Cinzento", hp: 16, atk: 6, def: 2, xp: 9, gold: [3, 7], drop: { item: "pocao", chance: 0.2 } },
  goblin: { id: "goblin", name: "Goblin Ladrão", hp: 18, atk: 7, def: 2, xp: 11, gold: [6, 12] },
  morcego: { id: "morcego", name: "Morcego de Cinza", hp: 22, atk: 9, def: 3, xp: 15, gold: [5, 10], drop: { item: "eter", chance: 0.25 } },
  aranha: { id: "aranha", name: "Aranha das Fendas", hp: 28, atk: 11, def: 4, xp: 19, gold: [8, 14], drop: { item: "pocao", chance: 0.3 } },
  golem: { id: "golem", name: "Golem de Pedra", hp: 40, atk: 12, def: 8, xp: 26, gold: [12, 20], drop: { item: "pocao_grande", chance: 0.3 } },
  espectro: { id: "espectro", name: "Espectro da Torre", hp: 38, atk: 15, def: 6, xp: 32, gold: [15, 25] },
  cavaleiro: { id: "cavaleiro", name: "Cavaleiro Oco", hp: 50, atk: 16, def: 10, xp: 40, gold: [20, 30], drop: { item: "pocao_grande", chance: 0.4 } },
  eclipse: { id: "eclipse", name: "Senhor do Eclipse", hp: 120, atk: 20, def: 10, xp: 200, gold: [200, 200], boss: true },
};

export type LocationId = "vila" | "floresta" | "cavernas" | "torre";

export interface Location {
  id: LocationId;
  name: string;
  description: string;
  safe: boolean;
  neighbors: LocationId[];
  monsters: string[];
  encounterChance: number;
  minLevel?: number;
}

export const LOCATIONS: Record<LocationId, Location> = {
  vila: {
    id: "vila",
    name: "Vila de Pedravale",
    description: "Casas de pedra, cheiro de pão e uma estalagem acolhedora.",
    safe: true,
    neighbors: ["floresta"],
    monsters: [],
    encounterChance: 0,
  },
  floresta: {
    id: "floresta",
    name: "Floresta Sussurrante",
    description: "Árvores antigas que parecem cochichar quando o vento passa.",
    safe: false,
    neighbors: ["vila", "cavernas"],
    monsters: ["slime", "lobo", "goblin"],
    encounterChance: 0.7,
  },
  cavernas: {
    id: "cavernas",
    name: "Cavernas de Cinza",
    description: "Túneis escuros cobertos de uma poeira cinza e quente.",
    safe: false,
    neighbors: ["floresta", "torre"],
    monsters: ["morcego", "aranha", "golem"],
    encounterChance: 0.75,
    minLevel: 3,
  },
  torre: {
    id: "torre",
    name: "Torre do Eclipse",
    description: "Uma torre negra onde o sol nunca toca. Algo espera no topo.",
    safe: false,
    neighbors: ["cavernas"],
    monsters: ["espectro", "cavaleiro"],
    encounterChance: 0.8,
    minLevel: 5,
  },
};

/** Quantas explorações na torre até encontrar o chefe. */
export const TOWER_FLOORS = 3;
