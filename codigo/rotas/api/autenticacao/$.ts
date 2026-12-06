import { createFileRoute } from '@tanstack/react-router';

async function atenderAutenticacao({ request: requisicao }: { request: Request }) {
  const { obterAutenticacao } = await import('../../../servidor/autenticacao-na-nuvem');
  const autenticacao = obterAutenticacao();
  if (!autenticacao) {
    return Response.json(
      { message: 'O acesso está temporariamente indisponível.' },
      { status: 503, headers: { 'Cache-Control': 'no-store' } },
    );
  }

  const resposta = await autenticacao.handler(requisicao);
  const cabecalhos = new Headers(resposta.headers);
  cabecalhos.set('Cache-Control', 'no-store');
  return new Response(resposta.body, { status: resposta.status, headers: cabecalhos });
}

export const Route = createFileRoute('/api/autenticacao/$')({
  server: {
    handlers: {
      GET: atenderAutenticacao,
      POST: atenderAutenticacao,
    },
  },
});
