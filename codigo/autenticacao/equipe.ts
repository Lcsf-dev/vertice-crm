import { createServerFn } from '@tanstack/react-start';
import {
  getRequest as obterRequisicao,
  setResponseHeader as definirCabecalho,
} from '@tanstack/react-start/server';
import { z } from 'zod';
import { ErroComercial } from '../comercial/operacoes';

export interface ContaDaEquipe {
  id: string;
  nome: string;
  email: string;
  papel: string;
  acesso_revogado_em: string | null;
}

export interface ConviteDaEquipe {
  nome: string;
  email: string;
  vence_em: number;
}

const emailDeAcesso = z
  .email()
  .max(254)
  .transform((email) => email.toLowerCase());
const identificador = z.string().min(1).max(128);

const comandoDaEquipe = z.discriminatedUnion('acao', [
  z.object({
    acao: z.literal('convidar'),
    nome: z.string().trim().min(2).max(100),
    email: emailDeAcesso,
  }),
  z.object({ acao: z.literal('cancelar_convite'), email: emailDeAcesso }),
  z.object({ acao: z.enum(['revogar', 'reativar', 'recuperar']), usuarioId: identificador }),
  z.object({ acao: z.literal('preparar_recuperacao') }),
]);

export type ComandoDaEquipe = z.infer<typeof comandoDaEquipe>;

const dadosDaSenha = z.object({
  chave: z.string().regex(/^[a-f0-9]{64}$/),
  senha: z.string().min(12).max(128),
});

function mensagemDeFalha(erro: unknown) {
  return erro instanceof ErroComercial
    ? erro.message
    : 'Não foi possível concluir a operação. Tente novamente.';
}

export const consultarEquipe = createServerFn({ method: 'GET' }).handler(async () => {
  definirCabecalho('Cache-Control', 'no-store');
  try {
    const { exigirAdministrador, listarEquipe } = await import('../servidor/equipe');
    const { banco } = await exigirAdministrador(obterRequisicao(), false);
    return { sucesso: true as const, ...(await listarEquipe(banco)) };
  } catch (erro) {
    return { sucesso: false as const, mensagem: mensagemDeFalha(erro) };
  }
});

export const gerenciarEquipe = createServerFn({ method: 'POST' })
  .inputValidator((entrada: unknown) => comandoDaEquipe.safeParse(entrada))
  .handler(async ({ data: validacao }) => {
    definirCabecalho('Cache-Control', 'no-store');
    if (!validacao.success) {
      return { sucesso: false as const, mensagem: 'Confira o nome e o e-mail informados.' };
    }
    try {
      const { exigirAdministrador, aplicarComandoDaEquipe } = await import('../servidor/equipe');
      const requisicao = obterRequisicao();
      const { banco, usuarioId } = await exigirAdministrador(requisicao, true);
      const chave = await aplicarComandoDaEquipe(banco, usuarioId, validacao.data);
      return {
        sucesso: true as const,
        link: chave
          ? new URL('/acesso?definirSenha=1#chave=' + chave, requisicao.url).href
          : undefined,
      };
    } catch (erro) {
      return { sucesso: false as const, mensagem: mensagemDeFalha(erro) };
    }
  });

export const definirSenhaPorLink = createServerFn({ method: 'POST' })
  .inputValidator((entrada: unknown) => dadosDaSenha.safeParse(entrada))
  .handler(async ({ data: validacao }) => {
    definirCabecalho('Cache-Control', 'no-store');
    if (!validacao.success) {
      return {
        sucesso: false as const,
        mensagem: 'Confira o link e use uma senha de 12 a 128 caracteres.',
      };
    }
    try {
      const { obterBancoVertice } = await import('../servidor/autenticacao-na-nuvem');
      const { concluirAcessoPorLink, validarOrigem } = await import('../servidor/equipe');
      validarOrigem(obterRequisicao());
      const banco = obterBancoVertice();
      if (!banco) throw new ErroComercial('O acesso está temporariamente indisponível.');
      await concluirAcessoPorLink(banco, validacao.data.chave, validacao.data.senha);
      return { sucesso: true as const };
    } catch (erro) {
      return { sucesso: false as const, mensagem: mensagemDeFalha(erro) };
    }
  });
