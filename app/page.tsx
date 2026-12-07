export default function Home() {
  return <main className="mx-auto flex min-h-dvh w-full max-w-lg flex-col justify-center px-6 py-12">
    <p className="text-xs font-semibold uppercase tracking-widest text-amber-300">Fundação · 0.0.1</p>
    <h1 className="mt-3 text-4xl font-bold tracking-tight">Terminal RPG</h1>
    <p className="mt-4 text-base text-slate-300">Ambiente inicial do RPG web mobile-first. Nenhuma mecânica de jogo foi implementada.</p>
    <div className="mt-8 rounded-2xl border border-slate-700 bg-slate-900 p-5"><p className="font-medium text-emerald-300">Aplicação web carregada</p><p className="mt-2 text-sm text-slate-400">Banco de dados, autenticação e progresso serão configurados nas próximas etapas.</p></div>
  </main>;
}
