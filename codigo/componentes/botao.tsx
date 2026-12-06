import { Slot as ElementoComposto } from '@radix-ui/react-slot';
import type { ComponentPropsWithoutRef as PropriedadesDeComponenteSemReferencia } from 'react';

type PropriedadesBotao = PropriedadesDeComponenteSemReferencia<'button'> & {
  comoFilho?: boolean;
  variante?: 'laranja' | 'contorno';
};

export function Botao({
  comoFilho = false,
  variante = 'laranja',
  className: classe = '',
  ...propriedades
}: PropriedadesBotao) {
  const Elemento = comoFilho ? ElementoComposto : 'button';

  return <Elemento className={`botao botao--${variante} ${classe}`} {...propriedades} />;
}
