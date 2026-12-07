# Terminal RPG

RPG web mobile-first com Next.js 16.5, React 19, TypeScript, Tailwind 4 e Supabase Auth. Node.js 24. Projeto dedicado: `idkxzoesbotydfftvwuc`. Vercel: `terminal-rpg`.

## Executar e validar

Copie `.env.example` para `.env.local` e preencha somente a URL e a chave publicável do projeto. Nunca use service_role no frontend.

```sh
npm ci
npm run build
npm run typecheck
npm run start
# Em outro terminal, com Chrome instalado:
npm test
# Contra um deploy acessível:
TEST_BASE_URL=https://terminal-rpg-ten.vercel.app npm test
```

No PowerShell, defina `$env:TEST_BASE_URL` antes de rodar os testes. Os testes não simulam respostas do Supabase. O login inválido faz uma chamada real; os demais verificam validações, rotas, callbacks e responsividade. Não criam nem confirmam usuários automaticamente. O teste adicional de conta autenticada exige TEST_ACCOUNT_EMAIL e TEST_ACCOUNT_PASSWORD de uma conta de teste confirmada; sem essas variáveis, ele é explicitamente ignorado. Ele valida login, cookies, persistência do perfil e logout, restaurando o nome anterior. Não execute contra uma conta em uso: o logout é global. Não coloque credenciais no Git ou em relatórios.

## Autenticação

- `/`: login por e-mail e senha.
- `/criar-conta`: nome de aventureiro, senha de 12 a 128 caracteres e confirmação de e-mail obrigatória.
- `/confirmar-email`: reenvio de confirmação.
- `/recuperar-senha`: solicitação de recuperação.
- `/auth/callback`: troca de código PKCE por sessão; abra o link no mesmo navegador da solicitação.
- `/auth/confirm`: suporte a token_hash com tipos email, signup e recovery para futuros templates próprios.
- `/redefinir-senha`: troca de senha com usuário validado; sessões de mais de 24 horas podem exigir novo login.
- `/perfil`: dados da conta e nome persistido em user_metadata, protegido no servidor.
- Logout global: revoga refresh tokens das sessões. Access tokens já emitidos podem permanecer válidos até seu vencimento (limitação do Supabase).

Tokens ficam em cookies HttpOnly, SameSite=Lax e Secure em produção, sem localStorage. O proxy renova a sessão; páginas e ações privadas verificam `getUser()` no Supabase. Server Actions usam a verificação de origem do Next.js. Destinos pós-autenticação usam uma lista fechada de caminhos. Respostas de autenticação não devem ser armazenadas em cache. Metadados de perfil são apenas apresentação e nunca autorização. Não foram criadas tabelas públicas nem políticas permissivas.

## Configuração externa

Site URL: `https://terminal-rpg-ten.vercel.app`.

Redirect URLs exatas, sem wildcard de outros projetos:

- `https://terminal-rpg-ten.vercel.app/auth/callback`
- `https://terminal-rpg-ten.vercel.app/auth/callback?next=/redefinir-senha`
- `https://terminal-rpg-git-dev-felipe-hendeson-s-projects.vercel.app/auth/callback`
- `https://terminal-rpg-git-dev-felipe-hendeson-s-projects.vercel.app/auth/callback?next=/redefinir-senha`
- `http://localhost:3000/auth/callback`
- `http://localhost:3000/auth/callback?next=/redefinir-senha`

Supabase: email/password habilitado, confirmação obrigatória, mínimo 12 caracteres e secure password change habilitado. SMTP próprio não configurado. As variáveis NEXT_PUBLIC_SUPABASE_URL e NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY estão configuradas na Vercel para todos os ambientes. Development e Production compartilham o mesmo Supabase dedicado para evitar custo adicional.

## Limitações do e-mail gratuito

O serviço padrão do Supabase não é adequado a um lançamento público: envia somente a endereços autorizados da equipe e tem limite baixo (documentação consultada: 2 e-mails/hora, sujeito a mudança), sem garantia de entrega. Um cadastro com endereço externo pode retornar email_address_not_authorized. Confirmação, reenvio e recuperação compartilham a infraestrutura limitada. Não desabilitamos confirmação para contornar isso.

Templates padrão são gerenciados pelo Supabase e podem chegar em inglês; o painel exige SMTP próprio para personalizar assunto e corpo. A interface do jogo é PT-BR. Para liberar público geral e e-mails PT-BR, é necessário configurar um provedor SMTP e remetente verificado, respeitando a restrição de custo zero. Nenhum serviço pago foi contratado.

Fontes: https://supabase.com/docs/guides/auth/auth-smtp e https://supabase.com/docs/guides/auth/rate-limits.

## Publicação e branches

Trabalhar em `dev`, validar build/typecheck/testes e preview, abrir PR `dev` → `main` e só então publicar produção. Vercel acompanha `main` como branch de produção; previews continuam protegidos pela autenticação Vercel existente. Nenhuma proteção deve ser removida e nenhum force push é necessário. Os testes locais precisam de `.env.local`; a rota `/api/health` verifica somente a aplicação.

## Arte

`public/images/realm.webp`: fundo original gerado pela ferramenta de imagens integrada, sem UI ou texto, convertido para WebP (cerca de 190 KB). A imagem anterior do chat não estava disponível como arquivo. Prompt: dark medieval fantasy MMORPG painted loading screen, lone armored knight in red cloak on an ancient bridge, ruined gothic citadel and icy blue portal, mist and mountain peaks, antique gold light, right third quiet and dark, no text, logos, UI, borders or watermark. Interface é HTML/CSS separado da arte. Nenhum gameplay ou suporte offline foi implementado.

## Evidência de validação — 07/12/2026

Build de produção e TypeScript aprovados localmente. Preview e produção ficaram READY na Vercel. A suíte básica de 7 testes passou localmente e no endereço de produção. A suíte com conta confirmada foi executada separadamente com credenciais temporárias fora do Git.

Em produção, foi criada uma conta de teste no e-mail autorizado pelo proprietário. O e-mail de confirmação chegou ao Gmail; o link PKCE real abriu /perfil. Cookies HttpOnly, Secure e SameSite=Lax foram inspecionados. O nome atualizado foi confirmado após recarregar e por consulta ao Supabase. Troca de senha concluiu e encerrou sessão; senha anterior foi rejeitada e a nova permitiu login. Logout voltou a bloquear /perfil. O segundo e-mail recebido foi o de recuperação: seu link abriu /redefinir-senha, a nova senha foi salva e permitiu outro login real.

Uma primeira tentativa de recuperação não atingiu a mensagem de sucesso dentro do teste; o teste não registrou a mensagem de erro dessa tentativa, portanto sua causa não está comprovada. A solicitação seguinte foi aceita e o fluxo completo passou. Reenvio de confirmação não foi exercitado com envio real adicional para preservar a cota. Renovação após expiração natural do access token não foi aguardada/testada. Previews mantêm a proteção Vercel. Não foram desabilitadas confirmação de e-mail ou proteções para os testes.

A conta de teste permanece confirmada, com senha temporária aleatória armazenada somente no arquivo local ignorado output/auth-test.json. O proprietário pode definir sua senha por recuperação, respeitando a cota de envio. Nenhuma senha, token ou link de e-mail foi versionado.

Resultado final com conta confirmada: 8 testes Playwright aprovados em produção em 26,6 segundos. O teste aguarda o retorno à entrada após logout antes de verificar a rota protegida. Build e typecheck também aprovados. As credenciais temporárias atuais estão em output/acesso-temporario.txt, ignorado pelo Git.
