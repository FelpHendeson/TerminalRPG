import { mkdirSync, readFileSync, writeFileSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import type { Hero } from "./hero.ts";

export const DEFAULT_SAVE = join(process.cwd(), "saves", "save.json");

export function saveGame(hero: Hero, path = DEFAULT_SAVE): void {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, JSON.stringify({ version: 1, hero }, null, 2));
}

export function loadGame(path = DEFAULT_SAVE): Hero | null {
  if (!existsSync(path)) return null;
  try {
    const data = JSON.parse(readFileSync(path, "utf8"));
    return data?.version === 1 ? (data.hero as Hero) : null;
  } catch {
    return null;
  }
}

export function hasSave(path = DEFAULT_SAVE): boolean {
  return existsSync(path);
}
