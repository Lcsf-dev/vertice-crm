import { z as esquema } from 'zod';
import type { DadosComerciais, ItemDeOrcamento } from './modelo';
import { situacoesDeOrcamento, tiposDeProduto } from './modelo';
import {
  ErroComercial,
  identificador,
  localizarRegistro,
  substituirRegistro,
  textoObrigatorio,
  valorEmCentavos,
} from './regras';

export const operacoesDeOrcamento = [
  esquema.object({
    acao: esquema.literal('salvar_produto'),
    id: identificador.optional(),
    nome: textoObrigatorio(120),
    tipo: esquema.enum(tiposDeProduto),
    preco_centavos: valorEmCentavos,
    situacao: esquema.enum(['ativo', 'inativo']),
  }),
  esquema.object({
    acao: esquema.literal('salvar_orcamento'),
    id: identificador.optional(),
    negociacao_id: identificador,
    desconto_centavos: valorEmCentavos,
    itens: esquema
      .array(
        esquema.object({
          id: identificador.optional(),
          produto_id: identificador,
          quantidade: esquema.number().int().min(1).max(999),
          preco_centavos: valorEmCentavos,
        }),
      )
      .min(1)
      .max(50),
  }),
  esquema.object({
    acao: esquema.literal('mudar_situacao_do_orcamento'),
    id: identificador,
    situacao: esquema.enum(situacoesDeOrcamento),
  }),
] as const;

type OperacaoDeOrcamento = esquema.infer<(typeof operacoesDeOrcamento)[number]>;

export function subtotalDoOrcamento(
  itens: Pick<ItemDeOrcamento, 'quantidade' | 'preco_centavos'>[],
) {
  return itens.reduce((total, item) => total + item.quantidade * item.preco_centavos, 0);
}

export function aplicarOperacaoDeOrcamento(
  dados: DadosComerciais,
  operacao: OperacaoDeOrcamento,
  agora: string,
): DadosComerciais {
  switch (operacao.acao) {
    case 'salvar_produto': {
      if (operacao.id)
        localizarRegistro(dados.produtos, operacao.id, 'Item do catálogo não encontrado.');
      const produto = {
        id: operacao.id ?? crypto.randomUUID(),
        nome: operacao.nome,
        tipo: operacao.tipo,
        preco_centavos: operacao.preco_centavos,
        situacao: operacao.situacao,
      };
      return { ...dados, produtos: substituirRegistro(dados.produtos, produto) };
    }
    case 'salvar_orcamento': {
      const existente = operacao.id
        ? localizarRegistro(dados.orcamentos, operacao.id, 'Orçamento não encontrado.')
        : null;
      const negociacao = localizarRegistro(
        dados.negociacoes,
        existente?.negociacao_id ?? operacao.negociacao_id,
        'Negociação não encontrada.',
      );
      const identificadoresDosItens = new Set<string>();
      const itens = operacao.itens.map((item): ItemDeOrcamento => {
        if (item.id && identificadoresDosItens.has(item.id))
          throw new ErroComercial('Um dos itens aparece mais de uma vez no orçamento.');
        if (item.id) identificadoresDosItens.add(item.id);
        const produto = localizarRegistro(
          dados.produtos,
          item.produto_id,
          'Item do catálogo não encontrado.',
        );
        const anterior = existente?.itens.find(
          (valor) => valor.id === item.id && valor.produto_id === produto.id,
        );
        if (produto.situacao === 'inativo' && !anterior)
          throw new ErroComercial('Selecione um item ativo do catálogo.');
        return {
          id: anterior?.id ?? crypto.randomUUID(),
          produto_id: produto.id,
          descricao: anterior?.descricao ?? produto.nome,
          quantidade: item.quantidade,
          preco_centavos: item.preco_centavos,
        };
      });
      const subtotal = subtotalDoOrcamento(itens);
      if (operacao.desconto_centavos > subtotal)
        throw new ErroComercial('O desconto não pode ultrapassar o subtotal.');
      if (subtotal > 999_999_999)
        throw new ErroComercial('O subtotal ultrapassa o limite do orçamento.');
      const orcamento = {
        id: existente?.id ?? crypto.randomUUID(),
        negociacao_id: negociacao.id,
        situacao: existente?.situacao ?? ('rascunho' as const),
        itens,
        desconto_centavos: operacao.desconto_centavos,
        total_centavos: subtotal - operacao.desconto_centavos,
        criado_em: existente?.criado_em ?? agora,
      };
      return { ...dados, orcamentos: substituirRegistro(dados.orcamentos, orcamento) };
    }
    case 'mudar_situacao_do_orcamento': {
      const orcamento = localizarRegistro(
        dados.orcamentos,
        operacao.id,
        'Orçamento não encontrado.',
      );
      return {
        ...dados,
        orcamentos: substituirRegistro(dados.orcamentos, {
          ...orcamento,
          situacao: operacao.situacao,
        }),
      };
    }
  }
}
