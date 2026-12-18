export const secoesComerciais = [
  'painel',
  'contatos',
  'prospeccao',
  'funil',
  'agenda',
  'catalogo',
  'orcamentos',
  'relatorios',
  'configuracoes',
] as const;
export type SecaoComercial = (typeof secoesComerciais)[number];
export type EnderecoComercial = '/painel' | '/demonstracao';

export interface AtalhoComercial {
  acao:
    | 'contato'
    | 'negociacao'
    | 'tarefa'
    | 'orcamento'
    | 'buscar'
    | 'abertas'
    | 'atrasadas'
    | 'etapa'
    | 'periodo';
  registroId?: string;
  inicio?: string;
  fim?: string;
  contatoId?: string;
  negociacaoId?: string;
}

export type AbrirSecao = (secao: SecaoComercial, atalho?: AtalhoComercial) => void;

export function validarNavegacao(consulta: Record<string, unknown>) {
  const secao = secoesComerciais.find((item) => item === consulta.secao);
  return { secao: secao ?? 'painel' };
}
