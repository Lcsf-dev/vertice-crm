import { parse as analisarCsv } from 'papaparse';
import { limiteDaImportacao } from './importacao-de-contatos';
import type { ContatoParaRevisao } from './importacao-de-contatos';
import { ErroComercial } from './regras';

const colunasConhecidas = new Map<string, keyof ContatoParaRevisao>([
  ['nome', 'nome'],
  ['nomecompleto', 'nome'],
  ['empresa', 'empresa'],
  ['telefone', 'telefone'],
  ['celular', 'telefone'],
  ['whatsapp', 'telefone'],
  ['email', 'email'],
  ['origem', 'origem'],
  ['tipo', 'tipo'],
]);

function normalizarColuna(texto: string) {
  return texto
    .normalize('NFD')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
}

export function lerContatosCsv(texto: string) {
  const csv = analisarCsv<string[]>(texto.replace(/^\uFEFF/, ''), {
    delimitersToGuess: [';', ','],
    skipEmptyLines: 'greedy',
    preview: limiteDaImportacao + 2,
  });
  if (csv.errors.some((erro) => erro.code !== 'UndetectableDelimiter')) {
    throw new ErroComercial('O CSV tem campos com aspas ou separadores inválidos.');
  }

  const [cabecalho, ...registros] = csv.data;
  const colunas = new Map<keyof ContatoParaRevisao, number>();
  for (const [indice, titulo] of (cabecalho ?? []).entries()) {
    const coluna = colunasConhecidas.get(normalizarColuna(titulo));
    if (!coluna) continue;
    if (colunas.has(coluna)) throw new ErroComercial('O cabeçalho repete a coluna ' + titulo + '.');
    colunas.set(coluna, indice);
  }
  if (!colunas.has('nome')) throw new ErroComercial('Inclua a coluna Nome no cabeçalho do CSV.');
  if (!registros.length) throw new ErroComercial('O CSV não contém contatos para importar.');
  if (registros.length > limiteDaImportacao || csv.meta.truncated) {
    throw new ErroComercial('Use até ' + limiteDaImportacao + ' contatos por arquivo.');
  }
  if (registros.some((registro) => registro.length > cabecalho.length)) {
    throw new ErroComercial(
      'Há registros com mais campos do que o cabeçalho. Confira os separadores.',
    );
  }

  return registros.map((registro, indice) => {
    const campo = (nome: keyof ContatoParaRevisao) =>
      (registro[colunas.get(nome) ?? -1] ?? '').trim();
    const tipo = normalizarColuna(campo('tipo'));
    return {
      numero: indice + 1,
      dados: {
        nome: campo('nome'),
        empresa: campo('empresa'),
        telefone: campo('telefone'),
        email: campo('email'),
        origem: campo('origem'),
        tipo: tipo || 'interessado',
      },
    };
  });
}

export async function lerArquivoDeContatos(arquivo: File) {
  const bytes = await arquivo.arrayBuffer();
  let texto: string;
  try {
    texto = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  } catch {
    texto = new TextDecoder('windows-1252').decode(bytes);
  }
  return lerContatosCsv(texto);
}
