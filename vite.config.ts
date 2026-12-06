import { cloudflare as configurarCloudflare } from '@cloudflare/vite-plugin';
import configurarTailwind from '@tailwindcss/vite';
import { tanstackStart as configurarTanStackStart } from '@tanstack/react-start/plugin/vite';
import configurarReact from '@vitejs/plugin-react';
import { defineConfig as definirConfiguracao } from 'vite';
import { configuracaoDeRotas, diretorioCodigo } from './ferramentas/configuracao-de-rotas';

export default definirConfiguracao({
  plugins: [
    configurarCloudflare({ viteEnvironment: { name: 'ssr' } }),
    configurarTailwind(),
    configurarTanStackStart({
      srcDirectory: diretorioCodigo,
      router: {
        entry: 'roteador.tsx',
        ...configuracaoDeRotas,
        routeTreeFileHeader: [...configuracaoDeRotas.routeTreeFileHeader],
      },
    }),
    configurarReact(),
  ],
});
