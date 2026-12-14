import { useState as usarEstado } from 'react';
import type { FormEvent as EventoFormulario } from 'react';
import { formatarValor, valorDigitado } from '../indicadores';
import type { DadosComerciais, Orcamento, Produto } from '../modelo';
import type { AbrirSecao } from '../navegacao';
import { subtotalDoOrcamento } from '../orcamentos';
import { EstadoVazio, FormularioComercial, textoDoCampo } from './controles';
import type { EnviarOperacao } from './controles';

interface LinhaDeEdicao {
  chave: string;
  id?: string;
  produtoId: string;
  quantidade: string;
  preco: string;
}

const formatarCentavosParaCampo = (centavos: number) =>
  (centavos / 100).toFixed(2).replace('.', ',');
const novaLinha = (): LinhaDeEdicao => ({
  chave: crypto.randomUUID(),
  produtoId: '',
  quantidade: '1',
  preco: '',
});

export function FormularioOrcamento({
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
        preco: formatarCentavosParaCampo(item.preco_centavos),
      })) ?? [novaLinha()],
  );
  const [desconto, definirDesconto] = usarEstado(
    orcamento ? formatarCentavosParaCampo(orcamento.desconto_centavos) : '0,00',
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

  async function salvarOrcamento(evento: EventoFormulario<HTMLFormElement>) {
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
      onSubmit={salvarOrcamento}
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
      <ItensDoOrcamento
        linhas={linhas}
        produtos={dados.produtos}
        subtotal={subtotal}
        descontoEmCentavos={descontoEmCentavos}
        atualizarLinha={atualizarLinha}
        adicionarLinha={() => definirLinhas([...linhas, novaLinha()])}
        removerLinha={(chave) => definirLinhas(linhas.filter((item) => item.chave !== chave))}
      />
    </FormularioComercial>
  );
}

function ItensDoOrcamento({
  linhas,
  produtos,
  subtotal,
  descontoEmCentavos,
  atualizarLinha,
  adicionarLinha,
  removerLinha,
}: {
  linhas: LinhaDeEdicao[];
  produtos: Produto[];
  subtotal: number;
  descontoEmCentavos: number;
  atualizarLinha: (chave: string, mudanca: Partial<LinhaDeEdicao>) => void;
  adicionarLinha: () => void;
  removerLinha: (chave: string) => void;
}) {
  return (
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
                const produto = produtos.find(
                  (item) => item.situacao === 'ativo' && item.id === evento.target.value,
                );
                atualizarLinha(linha.chave, {
                  produtoId: evento.target.value,
                  preco: produto ? formatarCentavosParaCampo(produto.preco_centavos) : '',
                });
              }}
            >
              <option value="">Selecione</option>
              {produtos
                .filter((produto) => produto.situacao === 'ativo' || produto.id === linha.produtoId)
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
            onClick={() => removerLinha(linha.chave)}
          >
            Remover item
          </button>
        </fieldset>
      ))}
      <button
        type="button"
        className="crm-botao-secundario"
        disabled={linhas.length >= 50}
        onClick={adicionarLinha}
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
  );
}
