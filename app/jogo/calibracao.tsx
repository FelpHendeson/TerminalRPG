'use client';
import { useMemo, useState } from 'react';
import {
  afinidadesPara, ELEMENTOS, HABILIDADES_ESPECIAIS, NOMES_ELEMENTO, PERGUNTAS_CALIBRACAO, RACAS, sugerirCalibracao,
  type EfeitoHabilidadeEspecial, type Elemento,
} from '../../lib/game';

export interface EscolhaCalibracao {
  nome: string;
  racaId: string;
  primaria: Elemento;
  secundaria?: Elemento;
  habilidadeEspecialId: EfeitoHabilidadeEspecial;
}

/** Calibração: questionário curto que sugere raça, afinidade e Habilidade Especial; o jogador confirma ou troca. */
export function Calibracao({ nomeInicial, onConcluir }: { nomeInicial: string; onConcluir: (e: EscolhaCalibracao) => void }) {
  const [passo, setPasso] = useState(0);
  const [respostas, setRespostas] = useState<Record<string, number>>({});
  const [escolha, setEscolha] = useState<EscolhaCalibracao | null>(null);
  const [nome, setNome] = useState(nomeInicial);

  const total = PERGUNTAS_CALIBRACAO.length;
  const pergunta = PERGUNTAS_CALIBRACAO[passo];

  function responder(i: number) {
    const novas = { ...respostas, [pergunta.id]: i };
    setRespostas(novas);
    if (passo + 1 < total) setPasso(passo + 1);
    else {
      const s = sugerirCalibracao(novas);
      setEscolha({ nome, racaId: s.racaId, primaria: s.afinidades.primaria, secundaria: s.afinidades.secundaria, habilidadeEspecialId: s.habilidadeEspecialId });
      setPasso(total);
    }
  }

  const raca = useMemo(() => (escolha ? RACAS.find((r) => r.id === escolha.racaId)! : null), [escolha]);
  const hab = escolha ? HABILIDADES_ESPECIAIS.find((h) => h.id === escolha.habilidadeEspecialId)! : null;
  const afin = escolha ? afinidadesPara(escolha.primaria, escolha.secundaria) : null;

  if (passo === 0 && Object.keys(respostas).length === 0 && !escolha) {
    return (
      <section className="jg-card jg-intro">
        <p className="jg-sistema">Seja bem-vindo, jogador. Você está em um novo mundo, Aurorus.</p>
        <p className="jg-sistema">Iniciando calibração do Sistema para o indivíduo.</p>
        <p className="jg-muted">
          Um clarão tomou a Terra. Você acorda descalço, vestindo roupas simples de pano, respirando o ar mais puro da sua vida.
          Enquanto o corpo é reconstruído, o Sistema analisa quem você é.
        </p>
        <label className="jg-label">
          Como você se chama?
          <input value={nome} maxLength={24} onChange={(e) => setNome(e.target.value)} />
        </label>
        <button className="primary" disabled={nome.trim().length < 2} onClick={() => setRespostas({ _inicio: -1 })}>
          Iniciar calibração <span>→</span>
        </button>
      </section>
    );
  }

  if (passo < total) {
    return (
      <section className="jg-card">
        <p className="eyebrow">Calibração {passo + 1} de {total}</p>
        <h2 className="jg-titulo">{pergunta.texto}</h2>
        <div className="jg-opcoes">
          {pergunta.opcoes.map((o, i) => (
            <button key={i} className="jg-opcao" onClick={() => responder(i)}>{o.texto}</button>
          ))}
        </div>
      </section>
    );
  }

  if (!escolha || !raca || !hab || !afin) return null;
  return (
    <section className="jg-card">
      <p className="jg-sistema">Calibração concluída. Reconstrução física e espiritual estabilizada.</p>
      <p className="jg-muted">Esta é a leitura do Sistema. Você pode aceitar ou ajustar cada parte.</p>

      <label className="jg-label">
        Raça
        <select value={escolha.racaId} onChange={(e) => setEscolha({ ...escolha, racaId: e.target.value })}>
          {RACAS.map((r) => <option key={r.id} value={r.id}>{r.nome}</option>)}
        </select>
      </label>
      <p className="jg-desc">{raca.descricao}</p>
      <ul className="jg-lista">{raca.textoPassivas.map((t) => <li key={t}>{t}</li>)}</ul>

      <label className="jg-label">
        Afinidade principal
        <select value={escolha.primaria} onChange={(e) => setEscolha({ ...escolha, primaria: e.target.value as Elemento })}>
          {ELEMENTOS.map((el) => <option key={el} value={el}>{NOMES_ELEMENTO[el]}</option>)}
        </select>
      </label>
      <label className="jg-label">
        Afinidade secundária
        <select
          value={escolha.secundaria ?? ''}
          onChange={(e) => setEscolha({ ...escolha, secundaria: (e.target.value || undefined) as Elemento | undefined })}
        >
          <option value="">Nenhuma</option>
          {ELEMENTOS.filter((el) => el !== escolha.primaria && el !== afin.incompativel).map((el) => (
            <option key={el} value={el}>{NOMES_ELEMENTO[el]}</option>
          ))}
        </select>
      </label>
      <p className="jg-desc">Incompatível: {afin.incompativel ? NOMES_ELEMENTO[afin.incompativel] : 'nenhuma'} (mais cara e instável, não proibida).</p>

      <label className="jg-label">
        Habilidade Especial
        <select
          value={escolha.habilidadeEspecialId}
          onChange={(e) => setEscolha({ ...escolha, habilidadeEspecialId: e.target.value as EfeitoHabilidadeEspecial })}
        >
          {HABILIDADES_ESPECIAIS.map((h) => <option key={h.id} value={h.id}>{h.nome}</option>)}
        </select>
      </label>
      <p className="jg-desc">{hab.descricao}</p>
      <p className="jg-desc jg-efeito">{hab.efeitoNoJogo}</p>

      <button className="primary" onClick={() => onConcluir({ ...escolha, nome: nome.trim() })}>
        Abrir os olhos em Aurorus <span>→</span>
      </button>
      <button className="subtle-link jg-link" onClick={() => { setPasso(0); setRespostas({ _inicio: -1 }); setEscolha(null); }}>
        Refazer o questionário
      </button>
    </section>
  );
}
