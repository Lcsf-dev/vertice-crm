import {
  createRootRoute,
  HeadContent as ConteudoCabecalho,
  Link as Ligacao,
  Outlet as ConteudoDaRota,
  Scripts as ScriptsDaPagina,
} from '@tanstack/react-router';
import type { ReactNode as ConteudoReact } from 'react';
import enderecoEstilos from '../estilos.css?url';
import enderecoCartao from '../../imagens/vertice-compartilhamento.png?url';
import enderecoMarca from '../../imagens/vertice-marca.svg?url';

const enderecoPublico = 'https://vertice-crm.gestaopro.workers.dev/';
const tituloPublico = 'Vértice CRM | Veja o próximo passo.';
const descricaoPublica =
  'Organize contatos, negociações e tarefas. Acompanhe cada oportunidade da primeira conversa à venda.';
const imagemPublica = new URL(enderecoCartao, enderecoPublico).href;

export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: 'utf-8' },
      { name: 'viewport', content: 'width=device-width, initial-scale=1' },
      { title: tituloPublico },
      { name: 'description', content: descricaoPublica },
      // A tela de acesso também usa o cartão público, inclusive após o redirecionamento do painel.
      { property: 'og:type', content: 'website' },
      { property: 'og:locale', content: 'pt_BR' },
      { property: 'og:site_name', content: 'Vértice CRM' },
      { property: 'og:url', content: enderecoPublico },
      { property: 'og:title', content: tituloPublico },
      { property: 'og:description', content: descricaoPublica },
      { property: 'og:image', content: imagemPublica },
      { property: 'og:image:type', content: 'image/png' },
      { property: 'og:image:width', content: '1200' },
      { property: 'og:image:height', content: '630' },
      {
        property: 'og:image:alt',
        content: 'Logomarca do Vértice CRM e o slogan Veja o próximo passo.',
      },
      { name: 'twitter:card', content: 'summary_large_image' },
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
