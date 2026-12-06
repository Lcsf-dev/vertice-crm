import { Generator, getConfig } from '@tanstack/router-generator';
import { resolve } from 'node:path';
import { configuracaoDeRotas, diretorioCodigo } from './configuracao-de-rotas.ts';

const raiz = process.cwd();
const codigo = resolve(raiz, diretorioCodigo);

// Gera os tipos das rotas para verificar um checkout novo sem iniciar o servidor.
const configuracao = getConfig(
  {
    ...configuracaoDeRotas,
    routeTreeFileHeader: [...configuracaoDeRotas.routeTreeFileHeader],
    routesDirectory: resolve(codigo, configuracaoDeRotas.routesDirectory),
    generatedRouteTree: resolve(codigo, configuracaoDeRotas.generatedRouteTree),
  },
  raiz,
);

await new Generator({ config: configuracao, root: raiz }).run();
