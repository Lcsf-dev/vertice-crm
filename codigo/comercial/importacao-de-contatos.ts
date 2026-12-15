import { z as esquema } from 'zod';
import { telefoneParaWhatsApp } from './indicadores';
import type { Contato } from './modelo';
import { tiposDeContato } from './modelo';
import { textoObrigatorio, textoOpcional } from './regras';

export const limiteDaImportacao = 250;

export const dadosDoContato = esquema.object({
  nome: textoObrigatorio(120),
  empresa: textoOpcional(120),
  telefone: textoOpcional(32),
  email: esquema.union([esquema.literal(''), esquema.email().max(254)]),
  origem: textoOpcional(80),
  tipo: esquema.enum(tiposDeContato),
});

export type DadosDoContato = esquema.infer<typeof dadosDoContato>;
export type ContatoParaRevisao = Omit<DadosDoContato, 'tipo'> & { tipo: string };

const nomesDosCampos: Record<keyof DadosDoContato, string> = {
  nome: 'o nome',
  empresa: 'a empresa',
  telefone: 'o telefone',
  email: 'o e-mail',
  origem: 'a origem',
  tipo: 'o tipo de contato',
};

function identidades({ email, telefone }: Pick<Contato, 'email' | 'telefone'>) {
  const chaves: string[] = [];
  const endereco = email.trim().toLowerCase();
  const numero = telefoneParaWhatsApp(telefone) ?? telefone.replace(/\D/g, '');
  if (endereco) chaves.push('email:' + endereco);
  if (numero.length >= 8) chaves.push('telefone:' + numero);
  return chaves;
}

export function conferirImportacao(
  linhas: readonly ContatoParaRevisao[],
  existentes: readonly Contato[],
) {
  const cadastrados = new Set(existentes.flatMap(identidades));
  const frequencias = new Map<string, number>();
  for (const identidade of linhas.flatMap(identidades)) {
    frequencias.set(identidade, (frequencias.get(identidade) ?? 0) + 1);
  }

  return linhas.map((linha) => {
    const validacao = dadosDoContato.safeParse(linha);
    if (!validacao.success) {
      const campo = validacao.error.issues[0]?.path[0];
      const rotulo = Object.entries(nomesDosCampos).find(([nome]) => nome === campo)?.[1];
      return { erro: 'Confira ' + (rotulo ?? 'os campos do contato') + '.', dados: null };
    }

    const duplicata = identidades(validacao.data).find(
      (identidade) => cadastrados.has(identidade) || (frequencias.get(identidade) ?? 0) > 1,
    );
    if (duplicata) {
      const rotulo = duplicata.startsWith('email:') ? 'E-mail' : 'Telefone';
      const origem = cadastrados.has(duplicata)
        ? ' já cadastrado no CRM.'
        : ' repetido neste arquivo.';
      return { erro: rotulo + origem, dados: null };
    }
    return { erro: null, dados: validacao.data };
  });
}
