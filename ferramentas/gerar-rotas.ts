import { Generator as Gerador, getConfig as obterConfiguracao } from '@tanstack/router-generator';
import { resolve as resolverCaminho } from 'node:path';
import { configuracaoDeRotas, diretorioCodigo } from './configuracao-de-rotas.ts';

const raiz = process.cwd();
const codigo = resolverCaminho(raiz, diretorioCodigo);

// Gera os tipos das rotas para verificar uma cópia recém-clonada do projeto sem iniciar o servidor.
const configuracao = obterConfiguracao(
  {
    ...configuracaoDeRotas,
    routeTreeFileHeader: [...configuracaoDeRotas.routeTreeFileHeader],
    routesDirectory: resolverCaminho(codigo, configuracaoDeRotas.routesDirectory),
    generatedRouteTree: resolverCaminho(codigo, configuracaoDeRotas.generatedRouteTree),
  },
  raiz,
);

await new Gerador({ config: configuracao, root: raiz }).run();
