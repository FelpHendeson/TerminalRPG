# Terminal RPG

RPG web mobile-first em Next.js/React/TypeScript/Tailwind. Supabase dedicado `idkxzoesbotydfftvwuc`; Vercel `terminal-rpg`; Node.js 24. Produção: https://terminal-rpg-ten.vercel.app.

## Conta sem bloqueio por e-mail

O cadastro cria a conta e inicia sessão imediatamente. Não envia e-mail nessa etapa. A verificação é opcional e pode ser solicitada pelo perfil a qualquer momento, inclusive após logout e novo login. Falha de envio não bloqueia o uso da conta.

A configuração externa necessária é Supabase Authentication > Sign In / Providers > Confirm email desativado. Isso permite o uso sem comprovar posse da caixa. Senha mínima de 12 caracteres, secure password change, cookies seguros e proteção das rotas continuam ativos. Não usar esse status opcional como autorização para funções sensíveis sem uma regra própria.

`email_confirmed_at` do Supabase deixa de representar prova de recebimento quando autoconfirmação está ligada. Por isso o jogo usa `public.email_verifications`, com RLS. O registro exige uma sessão com método de autenticação por e-mail assinado pelo Supabase (otp, magiclink ou recovery), usuário e e-mail correspondentes. Login por senha e user_metadata não podem marcar a caixa como verificada. Usuários não podem escrever verified_at, editar registros ou ler dados de outras contas. A migração preserva contas realmente confirmadas antes da mudança; deve ser aplicada antes de desligar a confirmação obrigatória e apenas uma vez.

A ação de verificação usa signInWithOtp, shouldCreateUser=false e o e-mail do usuário autenticado obtido no servidor. O callback troca o código PKCE por sessão e registra a prova sob RLS. Links devem ser abertos no navegador da solicitação. A verificação continua persistida nos logins seguintes. Link inválido não marca a conta; uma falha para gravar o estado é mostrada no perfil.

## Rotas

- `/`: login.
- `/criar-conta`: cadastro com entrada imediata, sem envio de e-mail.
- `/perfil`: perfil, estado de verificação, envio de novo link, troca de senha e logout global.
- `/confirmar-email`: endereço antigo redirecionado ao perfil (ou ao login se não autenticado).
- `/recuperar-senha`: recuperação por e-mail.
- `/redefinir-senha`: troca de senha autenticada; após salvar, encerra a sessão.
- `/auth/callback`: troca PKCE com destinos restritos a caminhos internos conhecidos.
- `/auth/confirm`: suporte para templates com token_hash.
- `/api/health`: verifica somente a aplicação.

## Executar e testar

Copie `.env.example` para `.env.local` com URL e chave publicável. Não use service_role no frontend.

```sh
npm ci
npm run build
npm run typecheck
npm run start
# Em outro terminal, Chrome instalado:
npm test
```

`TEST_BASE_URL` permite executar contra um deploy. `TEST_ACCOUNT_EMAIL` e `TEST_ACCOUNT_PASSWORD` habilitam o teste de uma conta de teste já verificada. Sem essas variáveis, esse teste é explicitamente ignorado. Ele restaura o nome do perfil e encerra todas as sessões da conta: não usar conta pessoal em uso.

`TEST_OPTIONAL_SIGNUP=1` habilita o teste que cria uma conta descartável em example.com, entra sem e-mail, valida o estado pendente, verifica bloqueio de falsificação por API/metadados, faz logout e entra novamente. Também exige NEXT_PUBLIC_SUPABASE_URL e NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY no processo de teste. A credencial gerada fica apenas em output/optional-account.json (ignorado). Requer a confirmação obrigatória desligada. A limpeza dessa conta deve usar o identificador exato do fixture, sem atingir usuários reais.

Não há mocks de respostas Supabase. Senhas, sessões, tokens e links de e-mail ficam fora do Git. A suíte básica cobre entrada inválida, validação, rotas privadas com cookie forjado, links inválidos e quatro larguras de tela. Não trata testes ignorados como aprovados.

## Configuração externa e limites

Site URL: `https://terminal-rpg-ten.vercel.app`.

Redirect URLs, cada uma com e sem `?next=/redefinir-senha`:

- `https://terminal-rpg-ten.vercel.app/auth/callback`
- `https://terminal-rpg-git-dev-felipe-hendeson-s-projects.vercel.app/auth/callback`
- `http://localhost:3000/auth/callback`

Verificação opcional usa o callback já autorizado. Variáveis NEXT_PUBLIC_SUPABASE_URL e NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY configuradas na Vercel para todos os ambientes. Um único Supabase dedicado é compartilhado entre preview e produção para evitar custo adicional. Fluxo: dev, validação/preview, PR para main, produção automática. Previews mantêm a proteção Vercel. Nenhum force push ou serviço pago.

O SMTP padrão continua restrito aos e-mails autorizados da equipe e com cota baixa (documentação consultada: 2 envios/hora). A tentativa de cadastro reportada pelo proprietário coincidiu com erro real over_email_send_rate_limit registrado no Auth em 07/12/2026. Com o novo fluxo, cadastro e login não dependem dessa cota. Verificação opcional e recuperação ainda dependem de envio: solicitar a qualquer momento não elimina os limites do provedor. Para atender qualquer endereço, falta SMTP próprio/remetente verificado. Nenhum provedor pago foi contratado. Templates padrão podem chegar em inglês; a interface é PT-BR.

Fontes: https://supabase.com/docs/guides/auth/auth-smtp, https://supabase.com/docs/guides/auth/auth-email-passwordless, https://supabase.com/docs/guides/auth/jwt-fields.

## Segurança e validação anterior

Cookies HttpOnly, SameSite=Lax, Secure em produção, sem localStorage. O servidor usa getUser em páginas e ações privadas; proxy renova sessão e respostas privadas não são cacheadas. Logout global revoga refresh tokens; access tokens emitidos podem continuar válidos até vencerem. A renovação após expiração natural não foi aguardada nos testes anteriores. Leaked password protection permanece indisponível no plano atual; nenhum upgrade feito.

Na entrega anterior, em 07/12/2026, build/tipos e 8 testes passaram em produção. Cadastro com confirmação recebida no Gmail, perfil persistido, troca de senha, rejeição de senha antiga, logout e recuperação por e-mail foram exercitados. Esses resultados comprovam o fluxo anterior e não substituem os testes do cadastro opcional. A conta de teste autorizada permanece no e-mail do proprietário; acesso temporário somente no arquivo local ignorado output/acesso-temporario.txt.

## Arte

Fundo original `public/images/realm.webp`, sem UI/textos/logos, gerado pela ferramenta de imagens integrada. Prompt: dark medieval fantasy MMORPG painted loading screen, lone armored knight in red cloak on an ancient bridge, ruined gothic citadel and icy blue portal, mist and mountain peaks, antique gold light, right third quiet and dark, no text, logos, UI, borders or watermark. Interface separada em HTML/CSS. Nenhum gameplay ou suporte offline foi implementado.

## Validação do cadastro opcional — 07/12/2026

Confirm email foi desativado e salvo no Supabase dedicado. A migração local foi alinhada à versão 20261207165524 registrada no banco para evitar reaplicação. Build/tipos aprovados; 9 testes locais passaram em 26,5 segundos. Cadastro externo em example.com iniciou sessão sem envio, logout/novo login funcionaram e o estado permaneceu pendente; tentativas de falsificar verificação por API ou metadados foram rejeitadas.

Também foi recebido um link opcional real no Gmail autorizado. No ambiente local, conectado ao Supabase real, o perfil passou de pendente para verificado após consumir o link e continuou verificado ao recarregar. O estado foi confirmado no banco. A produção usa o mesmo fluxo e Supabase; os testes automatizados de produção são registrados no PR. O envio opcional continua limitado pelo SMTP, mas não impede cadastro e uso.
