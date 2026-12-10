import { createServerFn } from '@tanstack/react-start';
import { getRequestHeaders as obterCabecalhos } from '@tanstack/react-start/server';

export const consultarSessao = createServerFn({ method: 'GET' }).handler(async () => {
  const { obterAutenticacao, obterCredenciaisGoogle } =
    await import('../servidor/autenticacao-na-nuvem');
  const autenticacao = obterAutenticacao();
  if (!autenticacao) return { disponivel: false, googleDisponivel: false, usuario: null };

  const googleDisponivel = Boolean(obterCredenciaisGoogle());

  const sessao = await autenticacao.api.getSession({ headers: obterCabecalhos() });
  if (!sessao || sessao.user.acessoRevogadoEm) {
    return { disponivel: true, googleDisponivel, usuario: null };
  }

  return {
    disponivel: true,
    googleDisponivel,
    usuario: {
      nome: sessao.user.name,
      papel:
        sessao.user.papel === 'administrador' ? ('administrador' as const) : ('comercial' as const),
      configurarSegundoFator:
        sessao.user.papel === 'administrador' && !sessao.user.twoFactorEnabled,
    },
  };
});
