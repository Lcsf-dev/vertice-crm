import type { DadosComerciais } from '../comercial/modelo';
import { ErroComercial } from '../comercial/operacoes';

const tabelas = {
  produtos: {
    nome: 'produtos_e_servicos',
    colunas: ['id', 'nome', 'tipo', 'preco_centavos', 'situacao'],
  },
  etapas: { nome: 'etapas_do_funil', colunas: ['id', 'nome', 'ordem', 'situacao'] },
  contatos: {
    nome: 'contatos',
    colunas: [
      'id',
      'nome',
      'empresa',
      'telefone',
      'email',
      'origem',
      'tipo',
      'criado_em',
      'arquivado_em',
    ],
  },
  anotacoes: { nome: 'anotacoes', colunas: ['id', 'contato_id', 'texto', 'autor', 'criada_em'] },
  negociacoes: {
    nome: 'negociacoes',
    colunas: [
      'id',
      'contato_id',
      'etapa_id',
      'titulo',
      'valor_centavos',
      'proximo_passo',
      'motivo_perda',
      'criada_em',
      'encerrada_em',
    ],
  },
  tarefas: {
    nome: 'tarefas',
    colunas: [
      'id',
      'contato_id',
      'negociacao_id',
      'titulo',
      'tipo',
      'vencimento_em',
      'concluida_em',
    ],
  },
  orcamentos: {
    nome: 'orcamentos',
    colunas: [
      'id',
      'negociacao_id',
      'situacao',
      'itens',
      'desconto_centavos',
      'total_centavos',
      'criado_em',
    ],
  },
} satisfies Record<keyof DadosComerciais, { nome: string; colunas: string[] }>;

const colecoes = Object.keys(tabelas) as (keyof DadosComerciais)[];

export async function carregarDadosComerciais(banco: D1Database) {
  const [controle, ...consultas] = await banco.batch<Record<string, unknown>>([
    banco.prepare('SELECT revisao FROM controle_comercial WHERE id = 1'),
    ...colecoes.map((colecao) => banco.prepare('SELECT * FROM ' + tabelas[colecao].nome)),
  ]);
  const revisao = controle?.results[0]?.revisao;
  if (typeof revisao !== 'number')
    throw new ErroComercial('A migração comercial precisa ser aplicada.');

  const dados = Object.fromEntries(
    colecoes.map((colecao, indice) => [colecao, consultas[indice].results]),
  ) as unknown as DadosComerciais;
  dados.orcamentos = dados.orcamentos.map((orcamento) => ({
    ...orcamento,
    itens: JSON.parse(String(orcamento.itens)),
  }));
  return { dados, revisao };
}

export async function gravarDadosComerciais(
  banco: D1Database,
  anteriores: DadosComerciais,
  atualizados: DadosComerciais,
  revisao: number,
) {
  const comandos: D1PreparedStatement[] = [];
  for (const colecao of colecoes) {
    const { nome, colunas } = tabelas[colecao];
    const antes = new Map(anteriores[colecao].map((registro) => [registro.id, registro]));
    const espacos = colunas.map(() => '?').join(', ');
    const alteracoes = colunas
      .slice(1)
      .map((coluna) => coluna + ' = excluded.' + coluna)
      .join(', ');
    const sql =
      'INSERT INTO ' +
      nome +
      ' (' +
      colunas.join(', ') +
      ') VALUES (' +
      espacos +
      ') ' +
      'ON CONFLICT(id) DO UPDATE SET ' +
      alteracoes;

    for (const registro of atualizados[colecao]) {
      if (antes.get(registro.id) === registro) continue;
      const campos = registro as unknown as Record<string, unknown>;
      comandos.push(
        banco
          .prepare(sql)
          .bind(
            ...colunas.map((coluna) =>
              Array.isArray(campos[coluna]) ? JSON.stringify(campos[coluna]) : campos[coluna],
            ),
          ),
      );
    }
  }
  if (comandos.length === 0) return;

  // O lote é atômico. O CHECK aborta todas as gravações se outra requisição salvou primeiro.
  const atualizarRevisao = banco
    .prepare(
      'UPDATE controle_comercial SET revisao = CASE WHEN revisao = ? THEN revisao + 1 ELSE -1 END WHERE id = 1',
    )
    .bind(revisao);
  try {
    await banco.batch<Record<string, unknown>>([atualizarRevisao, ...comandos]);
  } catch (erro) {
    if (erro instanceof Error && erro.message.includes('revisao_comercial_valida')) {
      throw new ErroComercial(
        'Os dados mudaram em outro acesso. Atualize a área e tente novamente.',
      );
    }
    throw erro;
  }
}
