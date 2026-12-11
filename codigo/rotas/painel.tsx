import {
  createFileRoute,
  redirect as redirecionar,
  useNavigate as usarNavegacao,
  useRouter as usarRoteador,
} from '@tanstack/react-router';
import { useEffect as usarEfeito, useState as usarEstado } from 'react';
import { clienteDeAutenticacao } from '../autenticacao/cliente';
import { ConfigurarSegundoFator } from '../autenticacao/configurar-segundo-fator';
import { consultarSessao } from '../autenticacao/sessao';
import { conexaoAutenticada } from '../comercial/conexao-autenticada';
import { EspacoComercial } from '../comercial/espaco-comercial';
import { validarNavegacao } from '../comercial/navegacao';
import { Botao } from '../componentes/botao';
import { Marca } from '../componentes/marca';

export const Route = createFileRoute('/painel')({
  validateSearch: validarNavegacao,
  preload: false,
  gcTime: 0,
  // A seção muda pela URL, mas a sessão é a mesma enquanto o painel está aberto.
  shouldReload: ({ cause: motivo }) => motivo === 'enter',
  loader: {
    staleReloadMode: 'blocking',
    handler: async () => {
      const { usuario } = await consultarSessao();
      if (!usuario) throw redirecionar({ to: '/acesso' });
      return { usuario };
    },
  },
  head: () => ({ meta: [{ title: 'Painel | Vértice CRM' }] }),
  component: Painel,
});

function Painel() {
  const { usuario } = Route.useLoaderData();
  const { secao } = Route.useSearch();
  const navegar = usarNavegacao();
  const roteador = usarRoteador();
  const [enviando, definirEnviando] = usarEstado(false);
  const [mensagem, definirMensagem] = usarEstado('');

  usarEfeito(() => {
    const revalidarSessao = () => {
      if (document.visibilityState === 'visible') {
        void roteador.invalidate({ filter: (rota) => rota.routeId === Route.id });
      }
    };

    document.addEventListener('visibilitychange', revalidarSessao);
    const intervalo = window.setInterval(revalidarSessao, 60_000);
    return () => {
      document.removeEventListener('visibilitychange', revalidarSessao);
      window.clearInterval(intervalo);
    };
  }, [roteador]);

  async function sair() {
    if (enviando) return false;
    definirEnviando(true);
    definirMensagem('');
    try {
      const resposta = await clienteDeAutenticacao.signOut();
      if (resposta.error) {
        definirMensagem('Não foi possível encerrar a sessão.');
        return false;
      }
      await navegar({ to: '/acesso', replace: true });
      return true;
    } catch {
      definirMensagem('Não foi possível encerrar a sessão.');
      return false;
    } finally {
      definirEnviando(false);
    }
  }

  if (!usuario.configurarSegundoFator) {
    return (
      <EspacoComercial
        conexao={conexaoAutenticada}
        endereco="/painel"
        secao={secao}
        nome={usuario.nome}
        papel={usuario.papel}
        sair={sair}
      />
    );
  }

  return (
    <>
      <div className="fundo-escuro">
        <header className="largura flex min-h-20 items-center justify-between gap-4">
          <Marca />
          <Botao type="button" variante="contorno" onClick={() => void sair()} disabled={enviando}>
            {enviando ? 'Saindo…' : 'Sair'}
          </Botao>
        </header>
      </div>
      <main id="conteudo" className="largura py-14">
        <div className="recurso max-w-lg">
          <h1 className="mb-4 text-3xl font-semibold">Olá, {usuario.nome}</h1>
          {mensagem && (
            <p className="acesso__aviso" role="alert">
              {mensagem}
            </p>
          )}
          <ConfigurarSegundoFator />
        </div>
      </main>
    </>
  );
}
