import { createAuthClient as criarClienteDeAutenticacao } from 'better-auth/react';
import { twoFactorClient as conectarSegundoFator } from 'better-auth/client/plugins';

export const clienteDeAutenticacao = criarClienteDeAutenticacao({
  basePath: '/api/autenticacao',
  plugins: [conectarSegundoFator()],
});
