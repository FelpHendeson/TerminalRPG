import { ELEMENTOS, NOMES_ELEMENTO, type Elemento } from '../afinidade';
import { Catalogo } from '../catalogo';
import type { DadosCriatura } from '../criatura';
import type { DadosTecnica } from '../habilidades';
import type { DadosItem } from '../itens';
import { Mundo, type DadosLocal } from '../local';
import type { DadosLivro } from '../loja';
import type { DadosMagia } from '../magia';

/**
 * Conteúdo da Fase 1: uma região inicial original do jogo (não é a floresta ocidental do protagonista,
 * reservada ao autor). Criaturas seguem o bestiário de trabalho da fonte 02; nomes de lugares são do jogo.
 */

export const LOCAL_INICIAL = 'clareira_chegada';

// ---------- Itens ----------

export const ITENS: DadosItem[] = [
  { id: 'fruta_azulada', tipo: 'consumivel', nome: 'Fruta azulada', descricao: 'Doce e aguada. Mata um pouco a fome e a sede.', efeitos: [{ tipo: 'saciar', valor: 20 }, { tipo: 'hidratar', valor: 10 }] },
  { id: 'raiz_amarga', tipo: 'consumivel', nome: 'Raiz amarga', descricao: 'Fibrosa, mas sustenta.', efeitos: [{ tipo: 'saciar', valor: 30 }] },
  { id: 'cogumelo_pintado', tipo: 'consumivel', nome: 'Cogumelo pintado', descricao: 'Bonito demais para ser confiável.', efeitos: [{ tipo: 'saciar', valor: 10 }, { tipo: 'ferir', valor: 12 }] },
  { id: 'erva_cicatrizante', tipo: 'consumivel', nome: 'Erva cicatrizante', descricao: 'Folhas que aliviam ferimentos quando mastigadas.', efeitos: [{ tipo: 'curarVida', valor: 20 }] },
  { id: 'musgo_luminoso', tipo: 'consumivel', nome: 'Musgo luminoso', descricao: 'Pulsa com mana ambiente. Revigora a reserva de mana.', efeitos: [{ tipo: 'restaurarMana', valor: 15 }] },
  { id: 'carne_crua', tipo: 'consumivel', nome: 'Carne crua', descricao: 'Sacia bem, mas crua pode fazer mal.', efeitos: [{ tipo: 'saciar', valor: 40 }, { tipo: 'ferir', valor: 4 }] },
  { id: 'couro_pequeno', tipo: 'material', nome: 'Couro pequeno', descricao: 'Couro de um animal pequeno. Útil para ofícios futuros.' },
  { id: 'presa_lobo', tipo: 'material', nome: 'Presa de lobo', descricao: 'Afiada. Pode virar ponta de ferramenta.' },
  { id: 'cristal_javali', tipo: 'material', nome: 'Lasca cristalina', descricao: 'Fragmento das presas de um javali cristalino. Retém mana.' },
  { id: 'seiva_reativa', tipo: 'material', nome: 'Seiva reativa', descricao: 'Reage a estímulos de mana. Alquimistas pagariam por isso.' },
  { id: 'galho_robusto', tipo: 'equipamento', nome: 'Galho robusto', slot: 'arma', descricao: 'Melhor que os punhos.', bonus: [{ alvo: 'ataque', tipo: 'plano', valor: 3 }] },
  { id: 'lasca_pedra', tipo: 'equipamento', nome: 'Lasca de pedra afiada', slot: 'arma', descricao: 'Corta, se você tiver cuidado.', bonus: [{ alvo: 'ataque', tipo: 'plano', valor: 5 }, { alvo: 'critico', tipo: 'plano', valor: 0.02 }] },
  { id: 'casca_protetora', tipo: 'equipamento', nome: 'Casca protetora', slot: 'peito', descricao: 'Casca grossa amarrada com fibras.', bonus: [{ alvo: 'defesa', tipo: 'plano', valor: 3 }] },
];

// ---------- Criaturas ----------

export const CRIATURAS: DadosCriatura[] = [
  {
    id: 'roedor_cauda_longa', nome: 'Roedor de cauda longa', origem: 'nativa_material', perigo: 'insignificante', comportamento: 'presa', nivel: 1, vida: 14,
    descricao: 'Do tamanho de um gato, cauda comprida e muito arisco. Vive entre raízes.',
    atributos: { forca: 1, destreza: 6, vitalidade: 0 }, xp: 6, pontoFraco: 'Corpo frágil; não aguenta um golpe firme.',
    partes: [{ itemId: 'carne_crua', min: 1, max: 1 }, { itemId: 'couro_pequeno', min: 1, max: 1, exigeTecnica: 'caca' }],
  },
  {
    id: 'lebre_chifruda', nome: 'Lebre de chifre curto', origem: 'nativa_material', perigo: 'insignificante', comportamento: 'presa', nivel: 1, vida: 18,
    descricao: 'Lebre com um pequeno chifre de mana na testa. Foge rápido, mas chifra quem a encurrala.',
    atributos: { forca: 2, destreza: 5, vitalidade: 1 }, xp: 7, pontoFraco: 'Hesita antes de mudar de direção.',
    partes: [{ itemId: 'carne_crua', min: 1, max: 2 }, { itemId: 'couro_pequeno', min: 1, max: 1, exigeTecnica: 'caca' }],
  },
  {
    id: 'cervo_veios', nome: 'Cervo de veios luminosos', origem: 'nativa_material', perigo: 'comum', comportamento: 'presa', nivel: 3, vida: 45,
    descricao: 'Herbívoro de mana: veios claros correm sob o pelo. Pacífico, mas se defende com vigor.',
    atributos: { forca: 4, destreza: 5, vitalidade: 4 }, xp: 18, pontoFraco: 'Os veios apagam por um instante antes de cada investida.',
    partes: [{ itemId: 'carne_crua', min: 2, max: 3 }, { itemId: 'couro_pequeno', min: 1, max: 2, exigeTecnica: 'caca' }],
  },
  {
    id: 'serpente_riacho', nome: 'Serpente do riacho', origem: 'nativa_material', perigo: 'comum', comportamento: 'predador', nivel: 2, vida: 30,
    descricao: 'Esverdeada, quase invisível entre pedras molhadas. Dá o bote em quem se abaixa para beber.',
    atributos: { forca: 4, destreza: 6, vitalidade: 1 }, xp: 14, pontoFraco: 'Lenta fora da água.',
    partes: [{ itemId: 'carne_crua', min: 1, max: 1 }],
  },
  {
    id: 'lobo_nativo', nome: 'Lobo nativo', origem: 'nativa_material', perigo: 'comum', comportamento: 'predador', nivel: 3, vida: 50,
    descricao: 'Predador territorial de sentidos apurados. Caça mais à noite.',
    atributos: { forca: 5, destreza: 5, vitalidade: 3 }, xp: 20, pontoFraco: 'Ataca sempre pelo flanco esquerdo.',
    partes: [{ itemId: 'carne_crua', min: 1, max: 2 }, { itemId: 'presa_lobo', min: 1, max: 2, exigeTecnica: 'caca' }],
  },
  {
    id: 'javali_cristalino', nome: 'Javali de presas cristalinas', origem: 'nativa_material', perigo: 'comum', comportamento: 'territorial', nivel: 4, vida: 70,
    descricao: 'Presas translúcidas que acumulam mana. Avisa raspando o chão antes de investir.',
    atributos: { forca: 7, destreza: 2, vitalidade: 6 }, xp: 26, pontoFraco: 'Investidas em linha reta; difícil de virar.',
    partes: [{ itemId: 'carne_crua', min: 2, max: 3 }, { itemId: 'cristal_javali', min: 1, max: 1, exigeTecnica: 'caca' }],
  },
  {
    id: 'flor_mandibula', nome: 'Flor-mandíbula', origem: 'nativa_material', perigo: 'comum', comportamento: 'territorial', nivel: 3, vida: 45,
    descricao: 'Flora reativa: pétalas que se fecham como mandíbulas quando sentem mana por perto.',
    atributos: { forca: 6, destreza: 1, vitalidade: 5 }, xp: 16, pontoFraco: 'Não se move; basta não entrar no alcance.',
    partes: [{ itemId: 'seiva_reativa', min: 1, max: 2 }],
  },
  {
    id: 'goblin_batedor', nome: 'Goblin batedor', origem: 'emergente', perigo: 'comum', comportamento: 'territorial', nivel: 3, vida: 40, inteligente: true,
    descricao: 'Humanoide pequeno e adaptável, surgido com a chegada humana. Usa ferramentas e observa você tanto quanto você o observa.',
    atributos: { forca: 3, destreza: 6, inteligencia: 4, vitalidade: 3 }, xp: 22, pontoFraco: 'Recua quando se vê sozinho.',
    partes: [],
  },
  {
    id: 'fogo_fatuo', nome: 'Espírito errante', origem: 'nativa_espiritual', perigo: 'comum', comportamento: 'passiva', nivel: 4, vida: 30, imaterial: true,
    descricao: 'Uma luz que vaga entre as árvores. Existência espiritual nativa; golpes comuns a atravessam.',
    atributos: { destreza: 8, inteligencia: 6, vitalidade: 2 }, xp: 24, pontoFraco: 'Só mana a fere.',
    partes: [],
  },
  {
    id: 'lobo_superior', nome: 'Lobo superior', origem: 'nativa_material', perigo: 'perigosa', comportamento: 'predador', nivel: 8, vida: 120,
    descricao: 'Linhagem de maior capacidade. Olhos que parecem calcular.',
    atributos: { forca: 12, destreza: 10, vitalidade: 8 }, xp: 70, pontoFraco: 'Confia demais na primeira mordida.',
    partes: [{ itemId: 'carne_crua', min: 2, max: 3 }, { itemId: 'presa_lobo', min: 2, max: 3, exigeTecnica: 'caca' }],
  },
  {
    id: 'pegaso', nome: 'Pégaso', origem: 'nativa_material', perigo: 'perigosa', comportamento: 'passiva', nivel: 12, vida: 200,
    descricao: 'Fauna sobrenatural anterior à chegada humana. Pousa no lago ao entardecer. Observar já é um privilégio.',
    atributos: { forca: 12, destreza: 16, inteligencia: 8, vitalidade: 12 }, xp: 120, pontoFraco: 'Nenhum que você consiga explorar.',
    partes: [],
  },
  {
    id: 'urso_casca', nome: 'Urso de casca de pedra', origem: 'nativa_material', perigo: 'letal', comportamento: 'territorial', nivel: 14, vida: 260,
    descricao: 'Pele coberta de placas minerais. Não persegue, mas não perdoa quem entra na toca.',
    atributos: { forca: 20, destreza: 4, vitalidade: 20 }, xp: 200, pontoFraco: 'As placas não cobrem a garganta.',
    partes: [{ itemId: 'carne_crua', min: 3, max: 5 }],
  },
];

// ---------- Locais ----------

export const LOCAIS: DadosLocal[] = [
  {
    id: 'clareira_chegada', nome: 'Clareira da Chegada', bioma: 'clareira', nivelRecomendado: 1,
    descricao: 'Grama baixa cercada por árvores colossais. Foi aqui que você abriu os olhos.',
    conexoes: ['riacho_musgoso', 'mata_densa', 'rochedo_oco'], chanceEncontro: 0.35,
    populacoes: [
      { criaturaId: 'roedor_cauda_longa', peso: 5, maximo: 6, recuperacaoPorDia: 2 },
      { criaturaId: 'lebre_chifruda', peso: 4, maximo: 5, recuperacaoPorDia: 2 },
      { criaturaId: 'fogo_fatuo', peso: 1, maximo: 1, recuperacaoPorDia: 1, noturno: true },
    ],
    coleta: [
      { itemId: 'fruta_azulada', peso: 4 }, { itemId: 'galho_robusto', peso: 2 }, { itemId: 'cogumelo_pintado', peso: 2 },
      { itemId: 'erva_cicatrizante', peso: 1, exigeTecnica: 'identificacao' },
    ],
  },
  {
    id: 'riacho_musgoso', nome: 'Riacho Musgoso', bioma: 'rio', nivelRecomendado: 2, agua: true,
    descricao: 'Água clara corre entre pedras cobertas de musgo. O som abafa outros ruídos.',
    conexoes: ['clareira_chegada', 'campo_reativo', 'lago_espelhado'], chanceEncontro: 0.45,
    populacoes: [
      { criaturaId: 'serpente_riacho', peso: 3, maximo: 3, recuperacaoPorDia: 1 },
      { criaturaId: 'cervo_veios', peso: 3, maximo: 4, recuperacaoPorDia: 1 },
      { criaturaId: 'lebre_chifruda', peso: 2, maximo: 3, recuperacaoPorDia: 1 },
    ],
    coleta: [
      { itemId: 'raiz_amarga', peso: 3 }, { itemId: 'musgo_luminoso', peso: 2 }, { itemId: 'lasca_pedra', peso: 1 },
      { itemId: 'erva_cicatrizante', peso: 2, exigeTecnica: 'identificacao' },
    ],
  },
  {
    id: 'mata_densa', nome: 'Mata Densa', bioma: 'floresta', nivelRecomendado: 3,
    descricao: 'A luz mal chega ao chão. Galhos quebrados e marcas de garra nas cascas.',
    conexoes: ['clareira_chegada', 'encosta_pedregosa', 'bosque_sombrio'], chanceEncontro: 0.55,
    populacoes: [
      { criaturaId: 'lobo_nativo', peso: 3, maximo: 4, recuperacaoPorDia: 1, noturno: true },
      { criaturaId: 'javali_cristalino', peso: 3, maximo: 3, recuperacaoPorDia: 1 },
      { criaturaId: 'cervo_veios', peso: 2, maximo: 3, recuperacaoPorDia: 1 },
      { criaturaId: 'roedor_cauda_longa', peso: 2, maximo: 4, recuperacaoPorDia: 2 },
    ],
    coleta: [
      { itemId: 'fruta_azulada', peso: 3 }, { itemId: 'raiz_amarga', peso: 2 }, { itemId: 'casca_protetora', peso: 1 },
      { itemId: 'cogumelo_pintado', peso: 2 }, { itemId: 'erva_cicatrizante', peso: 2, exigeTecnica: 'identificacao' },
    ],
  },
  {
    id: 'rochedo_oco', nome: 'Rochedo Oco', bioma: 'rochedo', nivelRecomendado: 1, abrigoNatural: true,
    descricao: 'Uma grande rocha com uma gruta rasa na base. Seca e protegida do vento.',
    conexoes: ['clareira_chegada', 'encosta_pedregosa'], chanceEncontro: 0.25,
    populacoes: [
      { criaturaId: 'roedor_cauda_longa', peso: 3, maximo: 3, recuperacaoPorDia: 1 },
      { criaturaId: 'lobo_nativo', peso: 1, maximo: 1, recuperacaoPorDia: 1, noturno: true },
    ],
    coleta: [{ itemId: 'lasca_pedra', peso: 2 }, { itemId: 'raiz_amarga', peso: 1 }, { itemId: 'musgo_luminoso', peso: 1 }],
  },
  {
    id: 'campo_reativo', nome: 'Campo de Flora Reativa', bioma: 'campo', nivelRecomendado: 3, mana: 1.3,
    descricao: 'Flores que viram na sua direção quando você passa. O ar formiga de mana.',
    conexoes: ['riacho_musgoso', 'encosta_pedregosa'], chanceEncontro: 0.5,
    populacoes: [
      { criaturaId: 'flor_mandibula', peso: 4, maximo: 5, recuperacaoPorDia: 1 },
      { criaturaId: 'fogo_fatuo', peso: 2, maximo: 2, recuperacaoPorDia: 1, noturno: true },
      { criaturaId: 'lebre_chifruda', peso: 2, maximo: 3, recuperacaoPorDia: 1 },
    ],
    coleta: [
      { itemId: 'musgo_luminoso', peso: 3 }, { itemId: 'fruta_azulada', peso: 2 },
      { itemId: 'erva_cicatrizante', peso: 3, exigeTecnica: 'identificacao' },
    ],
  },
  {
    id: 'encosta_pedregosa', nome: 'Encosta Pedregosa', bioma: 'encosta', nivelRecomendado: 4, abrigoNatural: true,
    descricao: 'O terreno sobe em degraus de pedra. Há sinais de que alguém pequeno empilha pedras aqui.',
    conexoes: ['rochedo_oco', 'campo_reativo', 'mata_densa'], chanceEncontro: 0.5,
    populacoes: [
      { criaturaId: 'goblin_batedor', peso: 4, maximo: 4, recuperacaoPorDia: 1 },
      { criaturaId: 'javali_cristalino', peso: 2, maximo: 2, recuperacaoPorDia: 1 },
    ],
    coleta: [{ itemId: 'lasca_pedra', peso: 3 }, { itemId: 'raiz_amarga', peso: 2 }],
  },
  {
    id: 'bosque_sombrio', nome: 'Bosque Sombrio', bioma: 'floresta', nivelRecomendado: 8, mana: 1.2,
    descricao: 'Árvores tão juntas que é sempre crepúsculo. Seus instintos pedem para voltar.',
    conexoes: ['mata_densa'], chanceEncontro: 0.6,
    populacoes: [
      { criaturaId: 'lobo_superior', peso: 3, maximo: 2, recuperacaoPorDia: 1, noturno: true },
      { criaturaId: 'urso_casca', peso: 2, maximo: 1, recuperacaoPorDia: 1 },
      { criaturaId: 'lobo_nativo', peso: 3, maximo: 3, recuperacaoPorDia: 1, noturno: true },
    ],
    coleta: [{ itemId: 'musgo_luminoso', peso: 3 }, { itemId: 'casca_protetora', peso: 1 }, { itemId: 'cogumelo_pintado', peso: 2 }],
  },
  {
    id: 'lago_espelhado', nome: 'Lago Espelhado', bioma: 'lago', nivelRecomendado: 5, agua: true, mana: 1.5,
    descricao: 'Água parada que reflete o céu sem uma ondulação. Mana densa paira sobre a superfície.',
    conexoes: ['riacho_musgoso'], chanceEncontro: 0.4,
    populacoes: [
      { criaturaId: 'pegaso', peso: 2, maximo: 1, recuperacaoPorDia: 1 },
      { criaturaId: 'cervo_veios', peso: 3, maximo: 3, recuperacaoPorDia: 1 },
      { criaturaId: 'serpente_riacho', peso: 2, maximo: 2, recuperacaoPorDia: 1 },
    ],
    coleta: [{ itemId: 'musgo_luminoso', peso: 4 }, { itemId: 'raiz_amarga', peso: 1 }],
  },
];

// ---------- Técnicas, magias e livros ----------

const PROJETEIS_ELEMENTAIS: Record<Elemento, string> = {
  fogo: 'Projétil Ígneo', agua: 'Projétil d’Água', gelo: 'Projétil Glacial', vento: 'Lâmina de Vento',
  terra: 'Projétil de Pedra', raio: 'Faísca Projetada', luz: 'Projétil de Luz', sombras: 'Projétil de Sombras',
};

export const MAGIAS: DadosMagia[] = [
  { id: 'liberacao_informe', nome: 'Liberação Informe', aba: 1, elemento: 'neutro', custo: 3, potencia: 4,
    descricao: 'Empurra mana bruta para fora do corpo. Pouco eficiente, mas é o primeiro passo.' },
  { id: 'projetil_mana', nome: 'Projétil de Mana', aba: 1, elemento: 'neutro', custo: 6, potencia: 9,
    descricao: 'Mana modelada em um projétil simples.' },
  ...ELEMENTOS.map((e) => ({
    id: `projetil_${e}`, nome: PROJETEIS_ELEMENTAIS[e], aba: 1, elemento: e, custo: 8, potencia: 13,
    descricao: `Projétil com propriedade elemental inicial: ${NOMES_ELEMENTO[e].toLowerCase()}.`,
  })),
];

export const TECNICAS: DadosTecnica[] = [
  { id: 'sobrevivencia_basica', nome: 'Sobrevivência selvagem', categoria: 'sobrevivencia', descricao: 'Coleta rende o dobro de tentativas e fome e sede caem 20% mais devagar.' },
  { id: 'identificacao', nome: 'Identificação de flora e fauna', categoria: 'sobrevivencia', descricao: 'Observar revela atributos e ponto fraco; plantas medicinais passam a ser reconhecidas na coleta.' },
  { id: 'abrigos', nome: 'Construção de abrigos', categoria: 'sobrevivencia', descricao: 'Permite preparar abrigo em qualquer local.' },
  { id: 'caca', nome: 'Caça e aproveitamento', categoria: 'sobrevivencia', descricao: 'Permite extrair couro, presas e cristais das criaturas.' },
  { id: 'orientacao', nome: 'Orientação', categoria: 'sobrevivencia', descricao: 'Viagens levam uma hora a menos.' },
  { id: 'golpe_preciso', nome: 'Golpe preciso', categoria: 'combate', descricao: 'Mais chance de crítico, crescendo com a maestria.' },
  { id: 'guarda', nome: 'Guarda', categoria: 'combate', descricao: 'Defender reduz 65% do dano em vez de 50%.' },
  ...MAGIAS.map((m) => ({ id: m.id, nome: m.nome, categoria: 'magia' as const, descricao: m.descricao })),
];

export const LIVROS: DadosLivro[] = [
  { id: 'livro_sobrevivencia', nome: 'Fundamentos da Sobrevivência Selvagem', categoria: 'sobrevivencia', preco: 12,
    descricao: 'Água, fogo, coleta e ritmo do corpo em ambiente selvagem.', tecnicas: ['sobrevivencia_basica'] },
  { id: 'livro_flora_fauna', nome: 'Identificação de Flora e Fauna', categoria: 'sobrevivencia', preco: 18,
    descricao: 'Reconhecer espécies, sinais de perigo e plantas úteis.', tecnicas: ['identificacao'] },
  { id: 'livro_abrigos', nome: 'Construção de Abrigos Primitivos', categoria: 'sobrevivencia', preco: 15,
    descricao: 'Estruturas simples com galhos, folhas e pedra.', tecnicas: ['abrigos'] },
  { id: 'livro_caca', nome: 'Fundamentos da Caça', categoria: 'sobrevivencia', preco: 20,
    descricao: 'Rastros, armadilhas e aproveitamento de partes.', tecnicas: ['caca'] },
  { id: 'livro_orientacao', nome: 'Orientação e Cartografia', categoria: 'sobrevivencia', preco: 15,
    descricao: 'Ler o terreno, o sol e as estrelas.', tecnicas: ['orientacao'] },
  { id: 'livro_combate', nome: 'Fundamentos do Combate Desarmado', categoria: 'combate', preco: 20,
    descricao: 'Base, guarda e golpes precisos.', tecnicas: ['golpe_preciso', 'guarda'] },
  { id: 'livro_fundamentos_mana', nome: 'Fundamentos da Mana', categoria: 'magia', aba: 1, preco: 10,
    descricao: 'Perceber, liberar e modelar a mana. Primeira aba.', tecnicas: ['liberacao_informe', 'projetil_mana'] },
  ...ELEMENTOS.map((e) => ({
    id: `livro_conversao_${e}`, nome: `Conversão Elemental: ${NOMES_ELEMENTO[e]}`, categoria: 'magia' as const, aba: 1, preco: 25,
    descricao: `Converter mana modelada em ${NOMES_ELEMENTO[e].toLowerCase()}. Exige saber modelar um projétil.`,
    tecnicas: [`projetil_${e}`], requisitos: ['projetil_mana'],
  })),
];

export function criarCatalogoAurorus(): Catalogo {
  return new Catalogo({ itens: ITENS, criaturas: CRIATURAS, tecnicas: TECNICAS, magias: MAGIAS, livros: LIVROS });
}

export function criarMundoAurorus(): Mundo {
  return new Mundo(LOCAIS);
}
