import { Slot } from '@radix-ui/react-slot';
import type { ComponentPropsWithoutRef } from 'react';

type PropriedadesBotao = ComponentPropsWithoutRef<'button'> & {
  comoFilho?: boolean;
  variante?: 'laranja' | 'contorno';
};

export function Botao({
  comoFilho = false,
  variante = 'laranja',
  className: classe = '',
  ...propriedades
}: PropriedadesBotao) {
  const Elemento = comoFilho ? Slot : 'button';

  return <Elemento className={`botao botao--${variante} ${classe}`} {...propriedades} />;
}
