import type { PapelComercial } from '../comercial/modelo';
import { ErroComercial } from '../comercial/operacoes';
import { obterAutenticacao, obterBancoVertice } from './autenticacao-na-nuvem';

export function identificarPapel(papel: string): PapelComercial | null {
  if (papel === 'administrador') return 'administrador';
  if (papel === 'comercial' || papel === 'membro') return 'comercial';
  return null;
}

export async function exigirAcessoComercial(requisicao: Request, gravacao: boolean) {
  const banco = obterBancoVertice();
  const autenticacao = obterAutenticacao();
  if (!banco || !autenticacao) throw new ErroComercial('O banco comercial está indisponível.');

  if (gravacao && requisicao.headers.get('Origin') !== new URL(requisicao.url).origin) {
    throw new ErroComercial('A origem desta solicitação não foi autorizada.');
  }

  const sessao = await autenticacao.api.getSession({ headers: requisicao.headers });
  if (!sessao || sessao.user.acessoRevogadoEm) {
    throw new ErroComercial('Sua sessão terminou. Acesse sua conta novamente.');
  }

  const papel = identificarPapel(sessao.user.papel);
  if (!papel) throw new ErroComercial('Sua conta não tem acesso à área comercial.');
  if (papel === 'administrador' && !sessao.user.twoFactorEnabled) {
    throw new ErroComercial('Configure o segundo fator para usar a área comercial.');
  }
  return { banco, papel, autor: sessao.user.name, usuarioId: sessao.user.id };
}
