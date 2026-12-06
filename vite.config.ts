import { cloudflare as configurarCloudflare } from '@cloudflare/vite-plugin';
import tailwindcss from '@tailwindcss/vite';
import { tanstackStart } from '@tanstack/react-start/plugin/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { configuracaoDeRotas, diretorioCodigo } from './ferramentas/configuracao-de-rotas';

export default defineConfig({
  plugins: [
    configurarCloudflare({ viteEnvironment: { name: 'ssr' } }),
    tailwindcss(),
    tanstackStart({
      srcDirectory: diretorioCodigo,
      router: {
        entry: 'roteador.tsx',
        ...configuracaoDeRotas,
        routeTreeFileHeader: [...configuracaoDeRotas.routeTreeFileHeader],
      },
    }),
    react(),
  ],
});
