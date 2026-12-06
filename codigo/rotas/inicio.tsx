import { createFileRoute } from '@tanstack/react-router';
import { PaginaInicial } from '../paginas/inicio';

export const Route = createFileRoute('/')({
  component: PaginaInicial,
});
