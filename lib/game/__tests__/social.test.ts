import { describe, expect, it } from 'vitest';
import { criarCatalogoAurorus, criarMundoAurorus, LOCAL_INICIAL } from '../conteudo/aurorus';
import { Jornada, perfilDoSave, Personagem, type JornadaSalva } from '../index';

describe('Fase 3: perfil público', () => {
  it('deriva só dados públicos do save', () => {
    const p = Personagem.criarTransmigrador({
      id: 'u', nome: '  Kael  ', racaId: 'elfo', afinidades: { primaria: 'vento' }, habilidadeEspecialId: 'analise', localAtualId: LOCAL_INICIAL,
    });
    p.registrarObservacao('lobo_nativo', true);
    p.registrarDerrota('lobo_nativo');
    p.registrarDerrota('lobo_nativo');
    const j = Jornada.iniciar(p, criarMundoAurorus(), criarCatalogoAurorus());
    const perfil = perfilDoSave(j.toJSON());
    expect(perfil).toEqual({ nome: 'Kael', raca: 'Elfo', nivel: 1, despertares: 0, dias: 0, derrotas: 2, analisadas: 1, titulos: 0, local: LOCAL_INICIAL });
    expect(Object.keys(perfil)).not.toContain('afinidades');
  });

  it('tolera saves adulterados sem quebrar', () => {
    const lixo = { versao: 1, diasSobrevividos: -5, personagem: { nome: 'x'.repeat(99), racaId: '??', nivel: 99999, bestiario: { a: { derrotadas: 'muitas' } } } };
    const perfil = perfilDoSave(lixo as unknown as JornadaSalva);
    expect(perfil.nome).toHaveLength(40);
    expect(perfil.raca).toBe('Desconhecida');
    expect(perfil.nivel).toBe(1000);
    expect(perfil.dias).toBe(0);
    expect(perfil.derrotas).toBe(0);
  });
});
