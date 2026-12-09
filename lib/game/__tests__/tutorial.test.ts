import { describe, expect, it } from 'vitest';
import { criarCatalogoAurorus, criarMundoAurorus, LOCAL_INICIAL } from '../conteudo/aurorus';
import {
  avancarCumpridos, DICAS_TUTORIAL, Jornada, lerEstadoTutorial, oQueMostrar, PASSOS_TUTORIAL, Personagem, rngFixo, TUTORIAL_INICIAL,
  type ContextoTutorial,
} from '../index';

const cat = criarCatalogoAurorus();
const mundo = criarMundoAurorus();

function contexto(extra: Partial<ContextoTutorial> = {}): ContextoTutorial {
  const p = new Personagem({
    id: 'p', nome: 'Teste', racaId: 'humano', localAtualId: LOCAL_INICIAL,
    afinidades: { primaria: 'fogo' }, habilidadeEspecial: { id: 'armado', nivel: 1, maestria: 0 },
    atributos: { forca: 8, destreza: 8, inteligencia: 10, vitalidade: 8 },
  });
  const j = Jornada.iniciar(p, mundo, cat, rngFixo(0.99));
  return { j, aba: 'jornada', emCombate: false, ...extra };
}

describe('Tutorial', () => {
  it('ids únicos em passos e dicas', () => {
    const ids = [...PASSOS_TUTORIAL.map((p) => p.id), ...DICAS_TUTORIAL.map((d) => d.id)];
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('começa pelo primeiro passo', () => {
    const m = oQueMostrar(TUTORIAL_INICIAL, contexto());
    expect(m?.tipo).toBe('passo');
    expect(m && m.tipo === 'passo' ? m.passo.id : '').toBe('boas_vindas');
  });

  it('pula passos que o jogador já cumpriu', () => {
    const c = contexto();
    c.j.guia.agua = true;
    c.j.guia.alimento = true;
    const e = avancarCumpridos({ ...TUTORIAL_INICIAL, passo: 1 }, c);
    expect(PASSOS_TUTORIAL[e.passo].id).toBe('abrigo');
    // Sem mudança devolve o mesmo objeto (evita gravar à toa).
    expect(avancarCumpridos(e, c)).toBe(e);
  });

  it('dica de situação tem prioridade e aparece só uma vez', () => {
    const c = contexto({ aba: 'oficios' });
    const m = oQueMostrar(TUTORIAL_INICIAL, c);
    expect(m?.tipo === 'dica' && m.dica.id).toBe('aba_oficios');
    const depois = oQueMostrar({ ...TUTORIAL_INICIAL, vistas: ['aba_oficios'] }, c);
    expect(depois?.tipo).toBe('passo');
  });

  it('em combate não mostra passo da trilha, só a dica de combate', () => {
    const vistas = DICAS_TUTORIAL.map((d) => d.id).filter((id) => id !== 'combate');
    const c = contexto({ emCombate: true });
    expect(oQueMostrar({ ...TUTORIAL_INICIAL, vistas }, c)?.tipo).toBe('dica');
    expect(oQueMostrar({ ...TUTORIAL_INICIAL, vistas: [...vistas, 'combate'] }, c)).toBeNull();
  });

  it('desligado não mostra nada; estado lido de forma tolerante', () => {
    expect(oQueMostrar({ ...TUTORIAL_INICIAL, desligado: true }, contexto({ aba: 'alma' }))).toBeNull();
    expect(lerEstadoTutorial('lixo')).toEqual(TUTORIAL_INICIAL);
    expect(lerEstadoTutorial(null)).toEqual(TUTORIAL_INICIAL);
    expect(lerEstadoTutorial('{"passo":999,"vistas":["a",3],"desligado":true}')).toEqual({ passo: PASSOS_TUTORIAL.length, vistas: ['a'], desligado: true });
  });
});
