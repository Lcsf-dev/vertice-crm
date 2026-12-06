import {
  createRootRoute,
  HeadContent as ConteudoCabecalho,
  Link as Ligacao,
  Outlet as ConteudoDaRota,
  Scripts as ScriptsDaPagina,
} from '@tanstack/react-router';
import type { ReactNode as ConteudoReact } from 'react';
import enderecoEstilos from '../estilos.css?url';
import enderecoMarca from '../../imagens/vertice-marca.svg?url';

export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: 'utf-8' },
      { name: 'viewport', content: 'width=device-width, initial-scale=1' },
      { title: 'Vértice CRM | Veja o próximo passo.' },
      {
        name: 'description',
        content: 'Organize contatos, oportunidades e tarefas comerciais em um só lugar.',
      },
    ],
    links: [
      { rel: 'stylesheet', href: enderecoEstilos },
      { rel: 'icon', type: 'image/svg+xml', href: enderecoMarca },
    ],
  }),
  component: ConteudoDaRota,
  shellComponent: Documento,
  notFoundComponent: PaginaNaoEncontrada,
});

function Documento({ children: conteudo }: { children: ConteudoReact }) {
  return (
    <html lang="pt-BR">
      <head>
        <ConteudoCabecalho />
      </head>
      <body>
        <a href="#conteudo" className="atalho">
          Ir para o conteúdo
        </a>
        {conteudo}
        <ScriptsDaPagina />
      </body>
    </html>
  );
}

function PaginaNaoEncontrada() {
  return (
    <main id="conteudo" className="pagina-ausente">
      <h1>Página não encontrada</h1>
      <Ligacao to="/" className="botao botao--laranja">
        Voltar ao início
      </Ligacao>
    </main>
  );
}
