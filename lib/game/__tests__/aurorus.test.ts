import { describe, expect, it } from 'vitest';
import { criarCatalogoAurorus, criarMundoAurorus, LOCAL_INICIAL } from '../conteudo/aurorus';
import {
  afinidadesPara, Jornada, Personagem, PERGUNTAS_CALIBRACAO, planejarConjuracao, RACAS, rngComSemente, sugerirCalibracao,
  calcularStatus, criarAtributos,
} from '../index';

describe('Conteúdo de Aurorus (Fase 1)', () => {
  const cat = criarCatalogoAurorus();
  const mundo = criarMundoAurorus();

  it('catálogo é consistente: populações, coletas e livros apontam para ids que existem', () => {
    for (const l of mundo.todos()) {
      for (const p of l.populacoes) expect(cat.criaturas.possui(p.criaturaId), p.criaturaId).toBe(true);
      for (const c of l.coleta) expect(cat.itens.possui(c.itemId), c.itemId).toBe(true);
    }
    expect(cat.livros.todos().length).toBe(36);
    expect(cat.receitas.todos().length).toBeGreaterThan(5);
    expect(cat.magias.todos().filter((m) => m.aba === 1)).toHaveLength(10);
  });

  it('todos os locais são alcançáveis a partir da clareira inicial', () => {
    const vistos = new Set([LOCAL_INICIAL]);
    const fila = [LOCAL_INICIAL];
    while (fila.length) for (const v of mundo.vizinhos(fila.shift()!)) if (!vistos.has(v.id)) { vistos.add(v.id); fila.push(v.id); }
    expect(vistos.size).toBe(mundo.todos().length);
  });

  it('cada raça tem limites acima dos atributos iniciais', () => {
    for (const r of RACAS) for (const [a, v] of Object.entries(r.atributosIniciais)) expect(r.limites[a as keyof typeof r.limites]).toBeGreaterThan(v);
  });

  it('simulação: 30 ações aleatórias não quebram a jornada', () => {
    for (const racaId of RACAS.map((r) => r.id)) {
      const p = Personagem.criarTransmigrador({ id: 'p', nome: 'P', racaId, afinidades: afinidadesPara('sombras'), habilidadeEspecialId: 'armado', localAtualId: LOCAL_INICIAL });
      const rng = rngComSemente(racaId.length * 7);
      const j = Jornada.iniciar(p, mundo, cat, rng);
      for (let i = 0; i < 30; i++) {
        if (j.batalha && j.batalha.estado === 'em_andamento') {
          j.agirEmCombate({ tipo: 'atacar', alvoId: j.batalha.criaturasAtivas()[0].id });
          continue;
        }
        j.encerrarCombate();
        if (j.encontro) { j.responderEncontro(rng() < 0.5 ? 'recuar' : 'observar'); continue; }
        const r = rng();
        if (r < 0.4) j.explorar();
        else if (r < 0.6) j.coletar();
        else if (r < 0.7) j.descansar();
        else if (r < 0.8) j.treinar('forca');
        else j.viajar(j.local.conexoes[Math.floor(rng() * j.local.conexoes.length)]);
      }
      const k = Jornada.fromJSON(JSON.parse(JSON.stringify(j.toJSON())), mundo, cat);
      expect(k.personagem.racaId).toBe(racaId);
    }
  });
});

describe('Calibração', () => {
  it('sugere raça, afinidade e habilidade pelas respostas', () => {
    const s = sugerirCalibracao({ perigo: 3, paisagem: 0, falta: 0, problemas: 0, desejo: 4 });
    expect(s.racaId).toBe('lobisomem');
    expect(s.afinidades.primaria).toBe('sombras');
    expect(s.afinidades.incompativel).toBe('luz');
    expect(s.habilidadeEspecialId).toBe('analise');
  });

  it('todas as perguntas têm ao menos duas opções', () => {
    for (const p of PERGUNTAS_CALIBRACAO) expect(p.opcoes.length).toBeGreaterThanOrEqual(2);
  });

  it('afinidadesPara descarta secundária igual à incompatível', () => {
    expect(afinidadesPara('luz', 'sombras')).toEqual({ primaria: 'luz', secundaria: undefined, incompativel: 'sombras' });
  });
});

describe('Magia', () => {
  const status = calcularStatus(criarAtributos({ inteligencia: 5, destreza: 4 }), 1);
  const projetil = { id: 'p', nome: 'P', aba: 1, elemento: 'fogo' as const, custo: 8, potencia: 13, descricao: '' };

  it('afinidade primária barateia; incompatível encarece e falha mais', () => {
    const prim = planejarConjuracao({ status, afinidades: { primaria: 'fogo' }, maestria: 0, passivas: [] }, projetil);
    const inc = planejarConjuracao({ status, afinidades: { primaria: 'agua', incompativel: 'fogo' }, maestria: 0, passivas: [] }, projetil);
    expect(prim.custo).toBeLessThan(inc.custo);
    expect(prim.chanceDescontrole).toBeLessThan(inc.chanceDescontrole);
  });

  it('liberar mais que a vazão causa Sobrecarga', () => {
    const fraco = calcularStatus(criarAtributos({ inteligencia: 0 }), 1);
    const plano = planejarConjuracao({ status: fraco, afinidades: { primaria: 'agua', incompativel: 'fogo' }, maestria: 0, passivas: [] }, projetil);
    expect(plano.danoSobrecarga).toBeGreaterThan(0);
  });
});
