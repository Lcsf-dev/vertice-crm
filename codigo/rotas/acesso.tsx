import { createFileRoute, redirect as redirecionar } from '@tanstack/react-router';
import { consultarSessao } from '../autenticacao/sessao';
import { PaginaAcesso } from '../paginas/acesso';

export const Route = createFileRoute('/acesso')({
  beforeLoad: async () => {
    const estadoDaSessao = await consultarSessao();
    if (estadoDaSessao.usuario) throw redirecionar({ to: '/painel' });
    return { autenticacaoDisponivel: estadoDaSessao.disponivel };
  },
  head: () => ({
    meta: [{ title: 'Acesso | Vértice CRM' }],
  }),
  component: TelaDeAcesso,
});

function TelaDeAcesso() {
  const { autenticacaoDisponivel } = Route.useRouteContext();
  return <PaginaAcesso autenticacaoDisponivel={autenticacaoDisponivel} />;
}
