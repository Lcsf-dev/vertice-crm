import { createServerFn } from '@tanstack/react-start';
import { getRequestHeaders as obterCabecalhos } from '@tanstack/react-start/server';

export const consultarSessao = createServerFn({ method: 'GET' }).handler(async () => {
  const { obterAutenticacao } = await import('../servidor/autenticacao-na-nuvem');
  const autenticacao = obterAutenticacao();
  if (!autenticacao) return { disponivel: false, usuario: null };

  const sessao = await autenticacao.api.getSession({ headers: obterCabecalhos() });
  if (!sessao) return { disponivel: true, usuario: null };

  return {
    disponivel: true,
    usuario: {
      nome: sessao.user.name,
      papel:
        sessao.user.papel === 'administrador' ? ('administrador' as const) : ('comercial' as const),
      configurarSegundoFator:
        sessao.user.papel === 'administrador' && !sessao.user.twoFactorEnabled,
    },
  };
});
