import { defineConfig } from 'vitest/config';

// Testes unitários do domínio do jogo (lib/game). Os testes e2e continuam no Playwright (./tests).
export default defineConfig({
  test: {
    include: ['lib/**/*.test.ts'],
    environment: 'node',
  },
});
