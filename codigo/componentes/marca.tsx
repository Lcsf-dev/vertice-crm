import { Link } from '@tanstack/react-router';
import enderecoMarca from '../../imagens/vertice-marca.svg?url';

export function Marca() {
  return (
    <Link className="marca" to="/" aria-label="Vértice CRM, início">
      <img src={enderecoMarca} alt="" width={36} height={36} />
      <span>Vértice</span>
      <span className="marca__produto">CRM</span>
    </Link>
  );
}
