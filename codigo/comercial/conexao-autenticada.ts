import { createServerFn } from '@tanstack/react-start';
import { getRequest as obterRequisicao } from '@tanstack/react-start/server';
import type { ConexaoComercial, ResultadoComercial } from './conexao';
import { aplicarOperacao, ErroComercial, interpretarOperacao } from './operacoes';

function traduzirFalha(erro: unknown): ResultadoComercial {
  return {
    sucesso: false,
    mensagem:
      erro instanceof ErroComercial
        ? erro.message
        : 'Não foi possível acessar os dados comerciais. Confira a configuração do banco e tente novamente.',
  };
}

const carregar = createServerFn({ method: 'GET' }).handler(
  async (): Promise<ResultadoComercial> => {
    try {
      const { exigirAcessoComercial } = await import('../servidor/acesso-comercial');
      const { carregarDadosComerciais } = await import('../servidor/dados-comerciais');
      const { banco } = await exigirAcessoComercial(obterRequisicao(), false);
      const { dados } = await carregarDadosComerciais(banco);
      return { sucesso: true, dados };
    } catch (erro) {
      return traduzirFalha(erro);
    }
  },
);

const salvar = createServerFn({ method: 'POST' })
  .inputValidator(interpretarOperacao)
  .handler(async ({ data: operacao }): Promise<ResultadoComercial> => {
    try {
      const { exigirAcessoComercial } = await import('../servidor/acesso-comercial');
      const { carregarDadosComerciais, gravarDadosComerciais } =
        await import('../servidor/dados-comerciais');
      const { banco, papel, autor } = await exigirAcessoComercial(obterRequisicao(), true);
      const { dados: anteriores, revisao } = await carregarDadosComerciais(banco);
      const dados = aplicarOperacao(anteriores, operacao, {
        papel,
        autor,
        agora: new Date().toISOString(),
      });
      await gravarDadosComerciais(banco, anteriores, dados, revisao);
      return { sucesso: true, dados };
    } catch (erro) {
      return traduzirFalha(erro);
    }
  });

export const conexaoAutenticada: ConexaoComercial = {
  carregar: () => carregar(),
  salvar: (operacao) => salvar({ data: operacao }),
};
