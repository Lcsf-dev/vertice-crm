import { createFileRoute } from '@tanstack/react-router';
import { conexaoDemonstracao } from '../comercial/conexao-demonstracao';
import { EspacoComercial } from '../comercial/espaco-comercial';
import { validarNavegacao } from '../comercial/navegacao';

export const Route = createFileRoute('/demonstracao')({
  validateSearch: validarNavegacao,
  head: () => ({ meta: [{ title: 'Demonstração | Vértice CRM' }] }),
  component: Demonstracao,
});

function Demonstracao() {
  const { secao } = Route.useSearch();
  return (
    <EspacoComercial
      conexao={conexaoDemonstracao}
      endereco="/demonstracao"
      secao={secao}
      nome="Demonstração"
      papel="administrador"
      demonstracao
    />
  );
}
