import { createFileRoute } from '@tanstack/react-router';
import { PaginaAcesso } from '../paginas/acesso';

export const Route = createFileRoute('/acesso')({
  head: () => ({
    meta: [{ title: 'Acesso | Vértice CRM' }],
  }),
  component: PaginaAcesso,
});
