import { useState as usarEstado } from 'react';
import { calcularEvolucao, periodos, comparar } from '../evolucao';
import { etapasOrdenadas } from '../operacoes';
import { Criar } from './navegacao';
import {
  ArrowRight as Seta,
  CircleCheck as Confirmacao,
  Clock3 as Relogio,
  Handshake as Negocio,
  Wallet as Carteira,
} from 'lucide-react';
import {
  calcularPainel,
  classificarTarefa,
  formatarData,
  formatarValor,
  tarefasOrdenadas,
} from '../indicadores';
import type { DadosComerciais } from '../modelo';
import type { AbrirSecao } from '../navegacao';
import { CabecalhoDeSecao, EstadoVazio } from './controles';

export function PainelComercial({ dados, abrir }: { dados: DadosComerciais; abrir: AbrirSecao }) {
  const agora = new Date();
  const resumo = calcularPainel(dados, agora);
  const [periodo, definirPeriodo] = usarEstado('mes');
  const { inicio, fim, atual, anterior, serie } = calcularEvolucao(dados, periodo, agora);
  const verVendas = () => abrir('relatorios', { acao: 'periodo', inicio, fim });
  const verAbertas = () => abrir('funil', { acao: 'abertas' });
  const estatisticas = [
    {
      titulo: 'Negociações abertas',
      valor: resumo.abertas,
      Icone: Negocio,
      cor: 'azul',
      acao: verAbertas,
      legenda: 'Em andamento',
    },
    {
      titulo: 'Valor em aberto',
      valor: formatarValor(resumo.valorEmAberto),
      Icone: Carteira,
      cor: 'laranja',
      acao: verAbertas,
      legenda: 'No funil atual',
    },
    {
      titulo: 'Negócios ganhos',
      valor: atual.ganhas.length,
      Icone: Confirmacao,
      cor: 'verde',
      acao: verVendas,
      legenda: comparar(atual.ganhas.length, anterior.ganhas.length),
    },
    {
      titulo: 'Tarefas atrasadas',
      valor: resumo.atrasadas,
      Icone: Relogio,
      cor: resumo.atrasadas ? 'vermelho' : 'verde',
      acao: () => abrir('agenda', { acao: 'atrasadas' }),
      legenda: resumo.atrasadas ? 'Resolver agora' : 'Tudo em dia',
    },
  ];
  const etapas = etapasOrdenadas(dados.etapas).map((etapa) => ({
    ...etapa,
    quantidade: dados.negociacoes.filter((item) => item.etapa_id === etapa.id).length,
  }));
  const maior = Math.max(1, ...etapas.map((item) => item.quantidade));
  const tarefas = tarefasOrdenadas(dados.tarefas.filter((tarefa) => !tarefa.concluida_em)).slice(
    0,
    6,
  );
  const negociacoes = [...dados.negociacoes]
    .sort((primeira, segunda) => segunda.criada_em.localeCompare(primeira.criada_em))
    .slice(0, 5);

  return (
    <>
      <CabecalhoDeSecao
        titulo="Visão geral"
        descricao="Acompanhe o funil atual e as vendas do período."
        acao={
          <div className="crm-acoes crm-periodo">
            <select
              aria-label="Período de vendas"
              value={periodo}
              onChange={(evento) => definirPeriodo(evento.target.value)}
            >
              {periodos.map((item) => (
                <option key={item.valor} value={item.valor}>
                  {item.rotulo}
                </option>
              ))}
            </select>
            <Criar abrir={abrir} />
          </div>
        }
      />
      <div className="crm-indicadores">
        {estatisticas.map(({ titulo, valor, Icone, cor, acao, legenda }) => (
          <button type="button" className="crm-caixa crm-indicador" key={titulo} onClick={acao}>
            <span className={'crm-realce crm-cor-' + cor}>
              <Icone size={18} />
            </span>
            <span>{titulo}</span>
            <strong>{valor}</strong>
            <small>
              {legenda} <Seta size={13} />
            </small>
          </button>
        ))}
      </div>
      <div className="crm-painel-grade crm-graficos">
        <section className="crm-caixa">
          <div className="crm-caixa-cabecalho">
            <h2>Evolução das vendas</h2>
            <button className="crm-ligacao" onClick={verVendas}>
              Relatório <Seta size={14} />
            </button>
          </div>
          <strong className="crm-receita">{formatarValor(atual.valorGanho)}</strong>{' '}
          <small>{comparar(atual.valorGanho, anterior.valorGanho)}</small>
          <GraficoVendas key={periodo} serie={serie} />
          <small>
            Acumulado em {serie.length} {serie.length === 1 ? 'dia' : 'dias'} · Período anterior{' '}
            {formatarValor(anterior.valorGanho)}
          </small>
        </section>
        <section className="crm-caixa">
          <div className="crm-caixa-cabecalho">
            <h2>Funil comercial</h2>
            <button className="crm-ligacao" onClick={() => abrir('funil')}>
              Ver funil <Seta size={14} />
            </button>
          </div>
          {etapas.map((etapa) => (
            <button
              className="crm-barra"
              key={etapa.id}
              onClick={() => abrir('funil', { acao: 'etapa', registroId: etapa.id })}
            >
              <span>{etapa.nome}</span>
              <span>
                <i
                  className={'crm-barra-' + etapa.situacao}
                  style={{ width: (100 * etapa.quantidade) / maior + '%' }}
                />
              </span>
              <b>{etapa.quantidade}</b>
            </button>
          ))}
        </section>
      </div>
      <div className="crm-painel-grade">
        <section className="crm-caixa" aria-label="Agenda comercial">
          <div className="crm-caixa-cabecalho">
            <h2>Agenda comercial</h2>
            <button type="button" className="crm-ligacao" onClick={() => abrir('agenda')}>
              Ver agenda <Seta size={15} aria-hidden="true" />
            </button>
          </div>
          {tarefas.length === 0 ? (
            <EstadoVazio titulo="Nenhum compromisso pendente." />
          ) : (
            <ul className="crm-lista">
              {tarefas.map((tarefa) => (
                <li key={tarefa.id}>
                  <div>
                    <button
                      className="crm-titulo-link"
                      onClick={() => abrir('agenda', { acao: 'buscar', registroId: tarefa.id })}
                    >
                      {tarefa.titulo}
                    </button>
                    <span>
                      {dados.contatos.find((contato) => contato.id === tarefa.contato_id)?.nome} ·{' '}
                      {formatarData(tarefa.vencimento_em)}
                    </span>
                  </div>
                  {classificarTarefa(tarefa, agora) === 'atrasadas' && (
                    <span className="crm-marcador crm-marcador--atraso">Atrasada</span>
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>
        <section className="crm-caixa" aria-label="Negociações recentes">
          <div className="crm-caixa-cabecalho">
            <h2>Negociações recentes</h2>
            <button type="button" className="crm-ligacao" onClick={() => abrir('funil')}>
              Ver funil <Seta size={15} aria-hidden="true" />
            </button>
          </div>
          {negociacoes.length === 0 ? (
            <EstadoVazio titulo="Nenhuma negociação cadastrada." />
          ) : (
            <ul className="crm-lista">
              {negociacoes.map((negociacao) => (
                <li key={negociacao.id}>
                  <div>
                    <button
                      className="crm-titulo-link"
                      onClick={() => abrir('funil', { acao: 'buscar', registroId: negociacao.id })}
                    >
                      {negociacao.titulo}
                    </button>
                    <span>
                      {dados.etapas.find((etapa) => etapa.id === negociacao.etapa_id)?.nome}
                    </span>
                  </div>
                  <strong className="crm-valor">{formatarValor(negociacao.valor_centavos)}</strong>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </>
  );
}

function GraficoVendas({ serie }: { serie: ReturnType<typeof calcularEvolucao>['serie'] }) {
  const [indice, selecionar] = usarEstado(serie.length - 1);
  const selecionado = serie[indice] ?? serie[serie.length - 1];
  const maximo = Math.max(1, serie[serie.length - 1].acumulado);
  // O primeiro ponto é o saldo zero anterior ao início do período.
  const pontos = serie
    .map((item, posicao) =>
      [((posicao + 1) * 500) / serie.length, 104 - (100 * item.acumulado) / maximo].join(','),
    )
    .join(' ');
  return (
    <>
      <div className="crm-grafico">
        <svg viewBox="0 0 500 108" preserveAspectRatio="none" aria-hidden="true">
          <defs>
            <linearGradient id="preenchimento" x1="0" y1="0" x2="0" y2="1">
              <stop stopColor="currentColor" stopOpacity=".32" />
              <stop offset="1" stopColor="currentColor" stopOpacity=".02" />
            </linearGradient>
          </defs>
          <polygon fill="url(#preenchimento)" points={'0,104 ' + pontos + ' 500,104'} />
          <polyline
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            vectorEffect="non-scaling-stroke"
            points={'0,104 ' + pontos}
          />
        </svg>
        <input
          type="range"
          aria-label="Dia do período"
          aria-valuetext={selecionado.dia + ' acumulado ' + formatarValor(selecionado.acumulado)}
          min={1}
          max={serie.length}
          value={indice + 1}
          onChange={(evento) => selecionar(Number(evento.target.value) - 1)}
        />
      </div>
      <div className="crm-legenda">
        <span>{serie[0].dia}</span>
        <strong>
          {selecionado.dia} · {formatarValor(selecionado.acumulado)}
        </strong>
        <span>{serie[serie.length - 1].dia}</span>
      </div>
    </>
  );
}
