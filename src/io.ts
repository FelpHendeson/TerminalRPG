import { createInterface } from "node:readline";
import { stdin, stdout } from "node:process";

const useColor = stdout.isTTY && !process.env.NO_COLOR;
const wrap = (code: number) => (s: string) => (useColor ? `\x1b[${code}m${s}\x1b[0m` : s);

export const c = {
  bold: wrap(1),
  dim: wrap(2),
  red: wrap(31),
  green: wrap(32),
  yellow: wrap(33),
  blue: wrap(34),
  magenta: wrap(35),
  cyan: wrap(36),
};

const rl = createInterface({ input: stdin, output: stdout });
const buffered: string[] = [];
let waiting: ((line: string | null) => void) | null = null;
let closed = false;

// Guarda as linhas numa fila: assim o jogo funciona tanto digitando quanto com entrada redirecionada.
rl.on("line", (line) => {
  if (waiting) {
    const w = waiting;
    waiting = null;
    w(line);
  } else buffered.push(line);
});
rl.on("close", () => {
  closed = true;
  if (waiting) waiting(null);
});

export class InputClosed extends Error {}

export async function ask(prompt: string): Promise<string> {
  stdout.write(prompt);
  if (buffered.length > 0) return buffered.shift()!.trim();
  if (closed) throw new InputClosed();
  const line = await new Promise<string | null>((resolve) => (waiting = resolve));
  if (line === null) throw new InputClosed();
  return line.trim();
}

/** Mostra opções numeradas e devolve o índice escolhido (0-based). */
export async function menu(title: string, options: string[]): Promise<number> {
  print("");
  print(c.bold(title));
  options.forEach((o, i) => print(`  ${c.cyan(String(i + 1))}) ${o}`));
  for (;;) {
    const answer = await ask("> ");
    const n = Number.parseInt(answer, 10);
    if (n >= 1 && n <= options.length) return n - 1;
    print(c.dim(`Digite um número de 1 a ${options.length}.`));
  }
}

export function print(s = ""): void {
  stdout.write(s + "\n");
}

export function bar(current: number, max: number, width = 20, color = c.green): string {
  const filled = max > 0 ? Math.round((current / max) * width) : 0;
  return color("█".repeat(filled)) + c.dim("░".repeat(width - filled)) + ` ${current}/${max}`;
}

export function close(): void {
  rl.close();
}
