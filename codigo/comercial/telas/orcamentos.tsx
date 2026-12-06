import { Plus as Adicionar } from 'lucide-react';
import { useState as usarEstado } from 'react';
import { Botao } from '../../componentes/botao';
import { formatarData, formatarValor, valorDigitado } from '../indicadores';
import type { DadosComerciais, Orcamento } from '../modelo';
import type { AbrirSecao, AtalhoComercial } from '../navegacao';
import { subtotalDoOrcamento } from '../orcamentos';
import { CabecalhoDeSecao, EstadoVazio, FormularioComercial, textoDoCampo } from './controles';
import type { EnviarOperacao } from './controles';

const situacoes: Record<Orcamento['situacao'], string> = {
  rascunho: 'Rascunho',
  enviado: 'Enviado',
  aceito: 'Aceito',
  recusado: 'Recusado',
};

interface LinhaDeEdicao {
  chave: string;
  id?: string;
  produtoId: string;
  quantidade: string;
  preco: string;
}

const decimal = (centavos: number) => (centavos / 100).toFixed(2).replace('.', ',');
const novaLinha = (): LinhaDeEdicao => ({
  chave: crypto.randomUUID(),
  produtoId: '',
  quantidade: '1',
  preco: '',
});

export function Orcamentos({
  dados,
  enviar,
  ocupado,
  abrir,
  atalho,
}: {
  dados: DadosComerciais;
  enviar: EnviarOperacao;
  ocupado: boolean;
  abrir: AbrirSecao;
  atalho?: AtalhoComercial;
}) {
  const [edicao, definirEdicao] = usarEstado<'novo' | Orcamento | undefined>(
    atalho?.acao === 'orcamento' ? 'novo' : undefined,
  );
  const [filtro, definirFiltro] = usarEstado('todos');
  const orcamentos = dados.orcamentos
    .filter((orcamento) => filtro === 'todos' || orcamento.situacao === filtro)
    .sort((primeiro, segundo) => segundo.criado_em.localeCompare(primeiro.criado_em));

  return (
    <>
      <CabecalhoDeSecao
        titulo="Orçamentos"
        descricao="Monte propostas com itens do catálogo e acompanhe as respostas."
        acao={
          <Botao type="button" onClick={() => definirEdicao('novo')}>
            <Adicionar size={17} aria-hidden="true" /> Novo orçamento
          </Botao>
        }
      />
      {edicao && (
        <FormularioOrcamento
          key={edicao === 'novo' ? 'novo' : edicao.id}
          orcamento={edicao === 'novo' ? undefined : edicao}
          negociacaoInicial={atalho?.negociacaoId}
          dados={dados}
          enviar={async (operacao) => {
            const salvo = await enviar(operacao);
            if (salvo) definirEdicao(undefined);
            return salvo;
          }}
          ocupado={ocupado}
          abrir={abrir}
          fechar={() => definirEdicao(undefined)}
        />
      )}
      <div className="crm-filtros crm-filtros-catalogo">
        <label>
          Situação{' '}
          <select value={filtro} onChange={(evento) => definirFiltro(evento.target.value)}>
            <option value="todos">Todas</option>
            {Object.entries(situacoes).map(([valor, rotulo]) => (
              <option value={valor} key={valor}>
                {rotulo}
              </option>
            ))}
          </select>
        </label>
      </div>
      {!orcamentos.length && <EstadoVazio titulo="Nenhum orçamento encontrado." />}
      <div className="crm-agenda-grade">
        {orcamentos.map((orcamento) => {
          const negociacao = dados.negociacoes.find((item) => item.id === orcamento.negociacao_id);
          return (
            <article className="crm-caixa crm-proposta" key={orcamento.id}>
              <div className="crm-caixa-cabecalho">
                <h2>{negociacao?.titulo ?? 'Orçamento'}</h2>
                <span className="crm-marcador">{situacoes[orcamento.situacao]}</span>
              </div>
              <p className="crm-coluna-total">{formatarData(orcamento.criado_em)}</p>
              <ul className="crm-lista">
                {orcamento.itens.map((item) => (
                  <li key={item.id}>
                    <div>
                      <strong>{item.descricao}</strong>
                      <span>
                        {item.quantidade} × {formatarValor(item.preco_centavos)}
                      </span>
                    </div>
                    <strong className="crm-valor">
                      {formatarValor(item.quantidade * item.preco_centavos)}
                    </strong>
                  </li>
                ))}
              </ul>
              <dl className="crm-totais">
                <div>
                  <dt>Desconto</dt>
                  <dd>{formatarValor(orcamento.desconto_centavos)}</dd>
                </div>
                <div>
                  <dt>Total da proposta</dt>
                  <dd>{formatarValor(orcamento.total_centavos)}</dd>
                </div>
              </dl>
              <div className="crm-acoes">
                <button
                  type="button"
                  className="crm-botao-secundario"
                  onClick={() => definirEdicao(orcamento)}
                >
                  Editar orçamento
                </button>
                <label>
                  Situação do orçamento
                  <select
                    disabled={ocupado}
                    value={orcamento.situacao}
                    onChange={(evento) =>
                      void enviar({
                        acao: 'mudar_situacao_do_orcamento',
                        id: orcamento.id,
                        situacao: evento.target.value as Orcamento['situacao'],
                      })
                    }
                  >
                    {Object.entries(situacoes).map(([valor, rotulo]) => (
                      <option value={valor} key={valor}>
                        {rotulo}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
            </article>
          );
        })}
      </div>
    </>
  );
}

function FormularioOrcamento({
  orcamento,
  negociacaoInicial,
  dados,
  enviar,
  ocupado,
  fechar,
  abrir,
}: {
  orcamento?: Orcamento;
  negociacaoInicial?: string;
  dados: DadosComerciais;
  enviar: EnviarOperacao;
  ocupado: boolean;
  fechar: () => void;
  abrir: AbrirSecao;
}) {
  const [linhas, definirLinhas] = usarEstado<LinhaDeEdicao[]>(
    () =>
      orcamento?.itens.map((item) => ({
        chave: item.id,
        id: item.id,
        produtoId: item.produto_id,
        quantidade: String(item.quantidade),
        preco: decimal(item.preco_centavos),
      })) ?? [novaLinha()],
  );
  const [desconto, definirDesconto] = usarEstado(
    orcamento ? decimal(orcamento.desconto_centavos) : '0,00',
  );
  const [mensagem, definirMensagem] = usarEstado('');
  const ativos = dados.produtos.filter((produto) => produto.situacao === 'ativo');
  const itens = linhas.map((linha) => ({
    id: linha.id,
    produto_id: linha.produtoId,
    quantidade: Number(linha.quantidade),
    preco_centavos: valorDigitado(linha.preco),
  }));
  const subtotal = subtotalDoOrcamento(
    itens.map((item) => ({
      quantidade: Number.isFinite(item.quantidade) ? item.quantidade : 0,
      preco_centavos: Number.isFinite(item.preco_centavos) ? item.preco_centavos : 0,
    })),
  );
  const descontoEmCentavos = valorDigitado(desconto);

  function atualizarLinha(chave: string, mudanca: Partial<LinhaDeEdicao>) {
    definirLinhas((anteriores) =>
      anteriores.map((linha) => (linha.chave === chave ? { ...linha, ...mudanca } : linha)),
    );
  }

  if (!dados.negociacoes.length || (!orcamento && !ativos.length)) {
    const destino = !dados.negociacoes.length ? 'funil' : 'catalogo';
    return (
      <div className="crm-caixa crm-formulario">
        <EstadoVazio
          titulo={
            destino === 'funil'
              ? 'Abra uma negociação primeiro'
              : 'Cadastre um item ativo no catálogo'
          }
        />
        <button type="button" className="crm-ligacao" onClick={() => abrir(destino)}>
          {destino === 'funil' ? 'Abrir funil' : 'Abrir catálogo'}
        </button>
      </div>
    );
  }

  return (
    <FormularioComercial
      titulo={orcamento ? 'Editar orçamento' : 'Montar orçamento'}
      ocupado={ocupado}
      fechar={fechar}
      mensagem={mensagem}
      onSubmit={async (evento) => {
        evento.preventDefault();
        const campos = new FormData(evento.currentTarget);
        if (
          itens.some(
            (item) =>
              !item.produto_id ||
              !Number.isInteger(item.quantidade) ||
              item.quantidade < 1 ||
              item.quantidade > 999 ||
              !Number.isSafeInteger(item.preco_centavos) ||
              item.preco_centavos < 0,
          )
        ) {
          definirMensagem('Confira o item, a quantidade e o preço de cada linha.');
          return;
        }
        if (
          !Number.isSafeInteger(descontoEmCentavos) ||
          descontoEmCentavos < 0 ||
          descontoEmCentavos > subtotal ||
          subtotal > 999_999_999
        ) {
          definirMensagem('Informe um subtotal válido e um desconto entre zero e o subtotal.');
          return;
        }
        definirMensagem('');
        await enviar({
          acao: 'salvar_orcamento',
          id: orcamento?.id,
          negociacao_id: orcamento?.negociacao_id ?? textoDoCampo(campos, 'negociacao'),
          itens,
          desconto_centavos: descontoEmCentavos,
        });
      }}
    >
      <label>
        Negociação{' '}
        <select
          name="negociacao"
          required
          disabled={Boolean(orcamento)}
          defaultValue={orcamento?.negociacao_id ?? negociacaoInicial ?? ''}
        >
          <option value="">Selecione</option>
          {dados.negociacoes.map((negociacao) => (
            <option key={negociacao.id} value={negociacao.id}>
              {negociacao.titulo} ·{' '}
              {dados.contatos.find((contato) => contato.id === negociacao.contato_id)?.nome}
            </option>
          ))}
        </select>
      </label>
      <label>
        Desconto (R$){' '}
        <input
          value={desconto}
          inputMode="decimal"
          onChange={(evento) => definirDesconto(evento.target.value)}
          required
        />
      </label>
      <div className="crm-campo-inteiro">
        {linhas.map((linha, indice) => (
          <fieldset className="crm-linha-orcamento" key={linha.chave}>
            <legend>Item {indice + 1}</legend>
            <label>
              Produto ou serviço{' '}
              <select
                required
                value={linha.produtoId}
                onChange={(evento) => {
                  const produto = ativos.find((item) => item.id === evento.target.value);
                  atualizarLinha(linha.chave, {
                    produtoId: evento.target.value,
                    preco: produto ? decimal(produto.preco_centavos) : '',
                  });
                }}
              >
                <option value="">Selecione</option>
                {dados.produtos
                  .filter(
                    (produto) => produto.situacao === 'ativo' || produto.id === linha.produtoId,
                  )
                  .map((produto) => (
                    <option key={produto.id} value={produto.id}>
                      {produto.nome}
                    </option>
                  ))}
              </select>
            </label>
            <label>
              Quantidade{' '}
              <input
                type="number"
                min={1}
                max={999}
                step={1}
                required
                value={linha.quantidade}
                onChange={(evento) =>
                  atualizarLinha(linha.chave, { quantidade: evento.target.value })
                }
              />
            </label>
            <label>
              Preço unitário (R$){' '}
              <input
                inputMode="decimal"
                value={linha.preco}
                required
                onChange={(evento) => atualizarLinha(linha.chave, { preco: evento.target.value })}
              />
            </label>
            <button
              type="button"
              className="crm-botao-secundario"
              disabled={linhas.length === 1}
              onClick={() => definirLinhas(linhas.filter((item) => item.chave !== linha.chave))}
            >
              Remover item
            </button>
          </fieldset>
        ))}
        <button
          type="button"
          className="crm-botao-secundario"
          disabled={linhas.length >= 50}
          onClick={() => definirLinhas([...linhas, novaLinha()])}
        >
          Adicionar item
        </button>
        <dl className="crm-totais">
          <div>
            <dt>Subtotal</dt>
            <dd>{formatarValor(subtotal)}</dd>
          </div>
          <div>
            <dt>Total</dt>
            <dd>
              {formatarValor(
                Math.max(
                  0,
                  subtotal - (Number.isFinite(descontoEmCentavos) ? descontoEmCentavos : 0),
                ),
              )}
            </dd>
          </div>
        </dl>
      </div>
    </FormularioComercial>
  );
}
