# Terminal RPG

RPG web mobile-first. O nome do repositório é mantido por conveniência histórica; o produto não é um jogo de terminal.

## Fundação técnica

Next.js App Router, React, TypeScript, Tailwind CSS, Node.js 24 e npm. Vercel para deploy; Supabase/PostgreSQL para autenticação e persistência (provisionamento e integração pendentes). Manifesto PWA inicial; instalação e suporte offline ainda não validados.

## Desenvolvimento local

```sh
npm install
npm run dev
npm run typecheck
npm run build
```

A rota `/api/health` verifica apenas a aplicação, não a conexão ao banco. Nunca coloque chaves secretas ou service_role em variáveis NEXT_PUBLIC_ ou no Git.

## Deploy

Repositório oficial: FelpHendeson/TerminalRPG. Fluxo desejado: `dev` para preview, `main` para produção. O projeto Vercel se chama `terminal-rpg`. Confirmar o vínculo Git e os deploys no painel. O lockfile deve ser gerado por npm e versionado antes de considerar a fundação reproduzível. Nenhuma mecânica de jogo foi incluída nesta etapa.
