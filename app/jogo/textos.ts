import { NOME_ATRIBUTO, NOMES_FORMA, type Catalogo, type EventoBatalha, type Jornada } from '../../lib/game';

/** Narra um evento de combate em uma frase. */
export function textoEvento(ev: EventoBatalha, j: Jornada, catalogo: Catalogo): string {
  const p = j.personagem;
  const nome = (id: string) => {
    if (id === p.id) return 'Você';
    const c = j.batalha?.criaturas.find((x) => x.id === id);
    if (!c) return 'Algo';
    return p.bestiario[c.modeloId]?.observada ? c.nome : 'A criatura';
  };
  switch (ev.tipo) {
    case 'ataque': {
      const quem = nome(ev.atacanteId);
      const voce = ev.atacanteId === p.id;
      if (ev.imaterial) return 'Seu golpe atravessa a criatura sem efeito. Algo imaterial não se fere assim.';
      if (ev.esquivou) return voce ? `${nome(ev.alvoId)} se esquiva do seu golpe.` : `Você se esquiva de ${quem.toLowerCase()}.`;
      const crit = ev.critico ? ' Golpe crítico!' : '';
      return voce ? `Você acerta ${nome(ev.alvoId).toLowerCase()}: ${ev.dano} de dano.${crit}` : `${quem} acerta você: ${ev.dano} de dano.${crit}`;
    }
    case 'magia': {
      const m = catalogo.magias.exigir(ev.magiaId).nome;
      const extras = [
        ev.vidaPaga ? `Hemomancia: ${ev.vidaPaga} de vida no lugar da mana.` : '',
        ev.sobrecarga ? `Sobrecarga: você perde ${ev.sobrecarga} de vida.` : '',
      ].filter(Boolean).join(' ');
      if (ev.descontrole) return `${m} sai do controle e se desfaz (−${ev.custo} mana). ${extras}`.trim();
      if (ev.revestimento) return `${m}: a mana envolve seu corpo (+${ev.revestimento} de ataque) (−${ev.custo} mana). ${extras}`.trim();
      if (ev.barreira) return `${m}: uma barreira de ${ev.barreira} se forma ao seu redor (−${ev.custo} mana). ${extras}`.trim();
      if (ev.golpes) return `${m}: ${ev.golpes} projeções somam ${ev.dano} de dano (−${ev.custo} mana). ${extras}`.trim();
      return `${m} atinge o alvo: ${ev.dano} de dano (−${ev.custo} mana). ${extras}`.trim();
    }
    case 'observacao':
      return ev.analisada
        ? `Você analisa a criatura com atenção${ev.xp ? ` (+${ev.xp} XP)` : ''}. Ponto fraco revelado.`
        : `Você observa os movimentos da criatura${ev.xp ? ` (+${ev.xp} XP)` : ''}.`;
    case 'transformacao':
      if (!ev.forma) return ev.forcada ? 'Sem mana para sustentar a forma, seu corpo volta ao normal.' : 'Você deixa a forma e volta ao corpo comum.';
      return `${NOMES_FORMA[ev.forma]}: seu corpo espiritual se manifesta.`;
    case 'liberacao':
      if (!ev.ativa) return ev.forcada ? 'Sem mana, a arma volta ao estado selado.' : 'Você suprime a liberação; a arma volta a ser uma espada simples.';
      return ev.nivel === 2 ? 'Liberação Superior: o espírito se materializa ao seu lado.' : 'Você chama a arma pelo nome. A forma verdadeira se manifesta.';
    case 'uniao':
      if (!ev.ativa) return 'A União se desfaz. Vocês voltam a ser dois.';
      return 'Modo União: você e o espírito lutam como um só.';
    case 'companheiro':
      if (ev.semEfeito) return 'Seu companheiro ataca, mas o golpe atravessa algo imaterial.';
      if (ev.esquivou) return 'Seu companheiro ataca, mas o alvo se esquiva.';
      return `Seu companheiro ataca: ${ev.dano} de dano.${ev.critico ? ' Crítico!' : ''}`;
    case 'companheiroSubiu':
      return `Seu companheiro chegou ao nível ${ev.nivel}.`;
    case 'barreiraAbsorveu':
      return `A barreira absorve ${ev.absorvido} de dano.`;
    case 'defesa':
      return 'Você assume uma postura defensiva.';
    case 'habilidade':
      return `Armado: uma arma de mana pura se forma em suas mãos (+${ev.bonusAtaque} de ataque).`;
    case 'itemUsado': {
      const it = catalogo.itens.exigir(ev.itemId).nome;
      return `Você usa ${it}${ev.vidaCurada ? `: +${ev.vidaCurada} de vida` : ''}${ev.manaRestaurada ? `, +${ev.manaRestaurada} de mana` : ''}.`;
    }
    case 'fuga':
      if (ev.entidadeId === p.id) return ev.sucesso ? 'Você consegue escapar.' : 'Você tenta fugir, mas não consegue.';
      return ev.sucesso ? `${nome(ev.entidadeId)} foge.` : `${nome(ev.entidadeId)} tenta fugir, sem sucesso.`;
    case 'atributoSubiu':
      return `${NOME_ATRIBUTO[ev.atributo]} aumentou (+${ev.quantidade}).`;
    case 'esgotamento':
      return 'Esgotamento: sua mana acabou e o corpo pesa.';
    case 'derrotado':
      return ev.entidadeId === p.id ? 'Você cai.' : `${nome(ev.entidadeId)} tomba e não se levanta.`;
    case 'fim':
      switch (ev.estado) {
        case 'vitoria':
          return `Vitória. +${ev.recompensa?.xp ?? 0} XP, +${ev.recompensa?.pontos ?? 0} pontos.`;
        case 'fuga':
          return 'Você saiu do combate.';
        case 'dispersou':
          return 'A criatura fugiu.';
        case 'derrota':
          return 'Tudo escurece.';
      }
  }
}

export function formatarHora(h: number): string {
  return `${String(h).padStart(2, '0')}:00`;
}
