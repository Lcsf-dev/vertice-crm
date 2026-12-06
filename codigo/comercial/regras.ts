import { z as esquema } from 'zod';

export const identificador = esquema
  .string()
  .min(1)
  .max(64)
  .regex(/^[\w-]+$/);
export const textoObrigatorio = (limite: number) =>
  esquema.string().trim().min(1, 'Preencha os campos obrigatórios.').max(limite);
export const textoOpcional = (limite: number) => esquema.string().trim().max(limite);
export const valorEmCentavos = esquema.number().int().min(0).max(999_999_999);

export class ErroComercial extends Error {}

export function localizarRegistro<Tipo extends { id: string }>(
  lista: readonly Tipo[],
  id: string,
  mensagem: string,
) {
  const registro = lista.find((item) => item.id === id);
  if (!registro) throw new ErroComercial(mensagem);
  return registro;
}

export function substituirRegistro<Tipo extends { id: string }>(lista: Tipo[], registro: Tipo) {
  const indice = lista.findIndex((item) => item.id === registro.id);
  return indice === -1
    ? [...lista, registro]
    : lista.map((item, posicao) => (posicao === indice ? registro : item));
}
