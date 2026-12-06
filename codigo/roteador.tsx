import { createRouter as criarRoteador } from '@tanstack/react-router';
import { routeTree as arvoreDeRotas } from '../.tanstack/arvore-de-rotas.gerada';

function obterRoteador() {
  return criarRoteador({
    routeTree: arvoreDeRotas,
    defaultPreload: 'intent',
    scrollRestoration: true,
  });
}

export { obterRoteador as getRouter };
