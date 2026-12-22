// Regras puras do jogo (sem 3D), para poderem ser testadas sozinhas.
// Cada item "floresce" se tudo de que precisa já estiver no globo quando ele chega.
// A cadeia completa só funciona em uma única ordem.

export const ITENS = {
  semente: {
    nome: 'Semente', precisa: [], evita: ['nuvem'],
    certo: 'A semente encontrou terra macia. Um brotinho espia o mundo.',
    falta: { nuvem: 'A terra já estava congelada. A semente mal conseguiu brotar.' },
  },
  nuvem: {
    nome: 'Nuvem', precisa: ['semente'],
    certo: 'A neve cobriu a muda como um cobertor. Um pinheiral inteiro cresceu!',
    falta: { semente: 'Nevou sobre terra vazia. Não havia nada ali para a neve regar.' },
  },
  cabana: {
    nome: 'Cabana', precisa: ['nuvem', 'semente'],
    certo: 'Com tantos pinheiros, sobrou madeira para uma cabana de verdade.',
    falta: {
      semente: 'Sem nenhuma árvore por perto, só deu para um barraquinho torto.',
      nuvem: 'A muda ainda é pequena demais para dar madeira. Ficou um barraquinho torto.',
    },
  },
  fogo: {
    nome: 'Fogo', precisa: ['cabana'],
    certo: 'A lareira acendeu! Janelas douradas e fumaça na chaminé.',
    falta: { cabana: 'O vento apagou a fogueira. Fogo precisa de paredes em volta.' },
  },
  gato: {
    nome: 'Gato', precisa: ['fogo'],
    certo: 'Um gato laranja sentiu o calorzinho e resolveu que mora aqui.',
    falta: { fogo: 'Que frio! O gato se enfiou numa caixa de papelão e não sai mais.' },
  },
  novelo: {
    nome: 'Novelo', precisa: ['gato', 'semente'],
    certo: 'O gato perseguiu o novelo em volta do pinheiro. Virou uma guirlanda!',
    falta: {
      gato: 'O novelo rolou um pouquinho e parou. Ninguém quis brincar com ele.',
      semente: 'O novelo rolou sem ter em que se enroscar. Faltou um pinheiro.',
    },
  },
  enfeites: {
    nome: 'Enfeites', precisa: ['novelo', 'semente'],
    certo: 'As bolinhas se penduraram, uma a uma, no fio de lã.',
    falta: {
      novelo: 'As bolinhas escorregaram e caíram. Não havia um fio para segurá-las.',
      semente: 'As bolinhas caíram no chão. Não havia onde pendurá-las.',
    },
  },
  estrela: {
    nome: 'Estrela', precisa: ['enfeites', 'semente'],
    certo: 'A estrela escolheu a árvore mais enfeitada, e tudo se iluminou.',
    falta: {
      enfeites: 'A estrela procurou uma árvore bem enfeitada, não achou e caiu na neve.',
      semente: 'A estrela procurou uma árvore para morar, não achou e caiu.',
    },
  },
  treno: {
    nome: 'Trenó', precisa: ['estrela'],
    certo: 'O Noel viu a estrela de longe. E o trenó é puxado por gatos!',
    falta: { estrela: 'Sem nenhuma luz no céu para guiar, o trenó perdeu o rumo e atolou.' },
  },
  presentes: {
    nome: 'Presentes', precisa: ['treno'],
    certo: 'O Noel soltou os presentes. Espera… eles estão miando?',
    falta: { treno: 'Chegaram só caixas vazias. Ninguém veio entregar os presentes.' },
  },
};

export const IDS = Object.keys(ITENS);

// Disposição das cartas na mesa: fixa e embaralhada, para não entregar a ordem.
export const MESA = ['estrela', 'gato', 'cabana', 'presentes', 'nuvem', 'enfeites', 'fogo', 'treno', 'semente', 'novelo'];

/** Avalia a chegada de `id` com `presentes` (Set) já no globo. */
export function avaliar(id, noGlobo) {
  const r = ITENS[id];
  const motivo = r.precisa.find((x) => !noGlobo.has(x)) ?? (r.evita || []).find((x) => noGlobo.has(x));
  return { certo: !motivo, texto: motivo ? r.falta[motivo] : r.certo };
}
