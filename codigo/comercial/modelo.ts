export const tiposDeContato = ['interessado', 'cliente'] as const;
export const tiposDeTarefa = ['retorno', 'ligacao', 'compromisso'] as const;

export type PapelComercial = 'administrador' | 'comercial';

export interface Etapa {
  id: string;
  nome: string;
  ordem: number;
  situacao: 'aberta' | 'ganha' | 'perdida';
}

export interface Contato {
  id: string;
  nome: string;
  empresa: string;
  telefone: string;
  email: string;
  origem: string;
  tipo: (typeof tiposDeContato)[number];
  criado_em: string;
  arquivado_em: string | null;
}

export interface Anotacao {
  id: string;
  contato_id: string;
  texto: string;
  autor: string;
  criada_em: string;
}

export interface Negociacao {
  id: string;
  contato_id: string;
  etapa_id: string;
  titulo: string;
  valor_centavos: number;
  proximo_passo: string;
  motivo_perda: string;
  criada_em: string;
  encerrada_em: string | null;
}

export interface Tarefa {
  id: string;
  contato_id: string;
  negociacao_id: string | null;
  titulo: string;
  tipo: (typeof tiposDeTarefa)[number];
  vencimento_em: string;
  concluida_em: string | null;
}

export const tiposDeProduto = ['produto', 'servico'] as const;
export const situacoesDeOrcamento = ['rascunho', 'enviado', 'aceito', 'recusado'] as const;

export interface Produto {
  id: string;
  nome: string;
  tipo: (typeof tiposDeProduto)[number];
  preco_centavos: number;
  situacao: 'ativo' | 'inativo';
}

export interface ItemDeOrcamento {
  id: string;
  produto_id: string;
  descricao: string;
  quantidade: number;
  preco_centavos: number;
}

export interface Orcamento {
  id: string;
  negociacao_id: string;
  situacao: (typeof situacoesDeOrcamento)[number];
  itens: ItemDeOrcamento[];
  desconto_centavos: number;
  total_centavos: number;
  criado_em: string;
}

export interface DadosComerciais {
  produtos: Produto[];
  orcamentos: Orcamento[];
  etapas: Etapa[];
  contatos: Contato[];
  anotacoes: Anotacao[];
  negociacoes: Negociacao[];
  tarefas: Tarefa[];
}

export const etapasIniciais: readonly Etapa[] = [
  { id: 'novo', nome: 'Novo contato', ordem: 0, situacao: 'aberta' },
  { id: 'negociacao', nome: 'Em negociação', ordem: 1, situacao: 'aberta' },
  { id: 'orcamento', nome: 'Orçamento enviado', ordem: 2, situacao: 'aberta' },
  { id: 'resposta', nome: 'Aguardando resposta', ordem: 3, situacao: 'aberta' },
  { id: 'ganha', nome: 'Ganha', ordem: 4, situacao: 'ganha' },
  { id: 'perdida', nome: 'Perdida', ordem: 5, situacao: 'perdida' },
];
