import { createFileRoute, redirect as redirecionar } from '@tanstack/react-router';
import { consultarSessao } from '../autenticacao/sessao';
import { PaginaAcesso } from '../paginas/acesso';

export const Route = createFileRoute('/acesso')({
  validateSearch: (pesquisa: Record<string, unknown>) => ({
    falhaGoogle: pesquisa.falhaGoogle === 1 ? 1 : undefined,
  }),
  beforeLoad: async () => {
    const estadoDaSessao = await consultarSessao();
    if (estadoDaSessao.usuario) throw redirecionar({ to: '/painel' });
    return {
      autenticacaoDisponivel: estadoDaSessao.disponivel,
      googleDisponivel: estadoDaSessao.googleDisponivel,
    };
  },
  head: () => ({
    meta: [{ title: 'Acesso | Vértice CRM' }],
  }),
  component: TelaDeAcesso,
});

function TelaDeAcesso() {
  const { autenticacaoDisponivel, googleDisponivel } = Route.useRouteContext();
  const { falhaGoogle } = Route.useSearch();
  return (
    <PaginaAcesso
      autenticacaoDisponivel={autenticacaoDisponivel}
      googleDisponivel={googleDisponivel}
      falhaGoogle={falhaGoogle === 1}
    />
  );
}
