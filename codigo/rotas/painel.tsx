import {
  createFileRoute,
  redirect as redirecionar,
  useNavigate as usarNavegacao,
} from '@tanstack/react-router';
import { useState as usarEstado } from 'react';
import { clienteDeAutenticacao } from '../autenticacao/cliente';
import { ConfigurarSegundoFator } from '../autenticacao/configurar-segundo-fator';
import { consultarSessao } from '../autenticacao/sessao';
import { Botao } from '../componentes/botao';
import { Marca } from '../componentes/marca';

export const Route = createFileRoute('/painel')({
  beforeLoad: async () => {
    const { usuario } = await consultarSessao();
    if (!usuario) throw redirecionar({ to: '/acesso' });
    return { usuario };
  },
  head: () => ({ meta: [{ title: 'Painel | Vértice CRM' }] }),
  component: Painel,
});

function Painel() {
  const { usuario } = Route.useRouteContext();
  const navegar = usarNavegacao();
  const [enviando, definirEnviando] = usarEstado(false);
  const [mensagem, definirMensagem] = usarEstado('');

  async function sair() {
    definirEnviando(true);
    definirMensagem('');
    try {
      const resposta = await clienteDeAutenticacao.signOut();
      if (resposta.error) {
        definirMensagem('Não foi possível encerrar a sessão.');
        return;
      }
      await navegar({ to: '/acesso', replace: true });
    } catch {
      definirMensagem('Não foi possível encerrar a sessão.');
    } finally {
      definirEnviando(false);
    }
  }

  return (
    <>
      <div className="fundo-escuro">
        <header className="largura flex min-h-20 items-center justify-between gap-4">
          <Marca />
          <Botao type="button" variante="contorno" onClick={sair} disabled={enviando}>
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
          {usuario.configurarSegundoFator ? (
            <ConfigurarSegundoFator />
          ) : (
            <p>Você entrou no Vértice CRM.</p>
          )}
        </div>
      </main>
    </>
  );
}
