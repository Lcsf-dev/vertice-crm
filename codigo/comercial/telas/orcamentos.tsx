import { Plus as Adicionar } from 'lucide-react';
import { useState as usarEstado } from 'react';
import { Botao } from '../../componentes/botao';
import { formatarData, formatarValor } from '../indicadores';
import type { DadosComerciais, Orcamento } from '../modelo';
import type { AbrirSecao, AtalhoComercial } from '../navegacao';
import { CabecalhoDeSecao, EstadoVazio } from './controles';
import type { EnviarOperacao } from './controles';
import { ExportarOrcamento } from './exportar-orcamento';
import { FormularioOrcamento } from './formulario-orcamento';

const situacoes: Record<Orcamento['situacao'], string> = {
  rascunho: 'Rascunho',
  enviado: 'Enviado',
  aceito: 'Aceito',
  recusado: 'Recusado',
};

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
  const [exportacao, definirExportacao] = usarEstado<string>();
  const orcamentos = dados.orcamentos
    .filter((orcamento) => filtro === 'todos' || orcamento.situacao === filtro)
    .sort((primeiro, segundo) => segundo.criado_em.localeCompare(primeiro.criado_em));

  const orcamentoParaExportar = dados.orcamentos.find((orcamento) => orcamento.id === exportacao);
  const negociacaoParaExportar = dados.negociacoes.find(
    (negociacao) => negociacao.id === orcamentoParaExportar?.negociacao_id,
  );
  const clienteParaExportar = dados.contatos.find(
    (contato) => contato.id === negociacaoParaExportar?.contato_id,
  );

  return (
    <>
      <CabecalhoDeSecao
        titulo="Orçamentos"
        descricao="Monte propostas com itens do catálogo e acompanhe as respostas."
        acao={
          <Botao
            type="button"
            onClick={() => {
              definirExportacao(undefined);
              definirEdicao('novo');
            }}
          >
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
      {orcamentoParaExportar && (
        <ExportarOrcamento
          key={orcamentoParaExportar.id}
          orcamento={orcamentoParaExportar}
          titulo={negociacaoParaExportar?.titulo ?? 'Orçamento'}
          cliente={clienteParaExportar?.nome}
          fechar={() => definirExportacao(undefined)}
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
            <article
              id={'orcamentos-' + orcamento.id}
              tabIndex={-1}
              className="crm-caixa crm-proposta"
              key={orcamento.id}
            >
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
                  onClick={() => {
                    definirExportacao(undefined);
                    definirEdicao(orcamento);
                  }}
                >
                  Editar orçamento
                </button>
                <button
                  type="button"
                  className="crm-botao-secundario"
                  onClick={() => {
                    definirEdicao(undefined);
                    definirExportacao(orcamento.id);
                  }}
                >
                  Gerar PDF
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
