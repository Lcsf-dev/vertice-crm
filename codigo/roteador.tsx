import { createRouter } from '@tanstack/react-router';
import { routeTree as arvoreDeRotas } from '../.tanstack/arvore-de-rotas.gerada';

export function getRouter() {
  return createRouter({
    routeTree: arvoreDeRotas,
    defaultPreload: 'intent',
    scrollRestoration: true,
  });
}
