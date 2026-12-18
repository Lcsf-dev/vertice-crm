import type { AtalhoComercial } from '../navegacao';
import { useState as usarEstado } from 'react';
import { dataParaFormulario, formatarData, formatarValor } from '../indicadores';
import type { DadosComerciais } from '../modelo';
import { calcularRelatorio } from '../relatorios';
import { CabecalhoDeSecao, EstadoVazio } from './controles';

const percentual = new Intl.NumberFormat('pt-BR', { style: 'percent', maximumFractionDigits: 1 });

export function Relatorios({
  dados,
  atalho,
}: {
  dados: DadosComerciais;
  atalho?: AtalhoComercial;
}) {
  const [inicio, definirInicio] = usarEstado(() => {
    const hoje = new Date();
    return (
      atalho?.inicio ??
      dataParaFormulario(new Date(hoje.getFullYear(), hoje.getMonth(), 1)).slice(0, 10)
    );
  });
  const [fim, definirFim] = usarEstado(
    () => atalho?.fim ?? dataParaFormulario(new Date()).slice(0, 10),
  );
  const invalido = Boolean(inicio && fim && inicio > fim);
  const resumo = invalido ? null : calcularRelatorio(dados, inicio, fim);
  const valores = resumo && [
    { titulo: 'Valor ganho', valor: formatarValor(resumo.valorGanho) },
    { titulo: 'Ganhas', valor: resumo.ganhas.length },
    { titulo: 'Perdidas', valor: resumo.perdidas.length },
    {
      titulo: 'Taxa de conversão',
      valor: resumo.conversao === null ? '—' : percentual.format(resumo.conversao),
    },
  ];
  return (
    <>
      <CabecalhoDeSecao
        titulo="Relatórios"
        descricao="Resultados pela data de encerramento da negociação."
      />
      <div className="crm-caixa crm-filtros-catalogo">
        <div className="crm-grade-campos">
          <label>
            Início do período{' '}
            <input
              type="date"
              value={inicio}
              onChange={(evento) => definirInicio(evento.target.value)}
            />
          </label>
          <label>
            Fim do período{' '}
            <input type="date" value={fim} onChange={(evento) => definirFim(evento.target.value)} />
          </label>
        </div>
        {invalido && (
          <p className="crm-erro-formulario" role="alert">
            A data inicial deve ser anterior à data final.
          </p>
        )}
      </div>
      {resumo && valores && (
        <>
          <dl className="crm-indicadores">
            {valores.map(({ titulo, valor }) => (
              <div key={titulo} className="crm-caixa crm-indicador">
                <dt>{titulo}</dt>
                <dd>{valor}</dd>
              </div>
            ))}
          </dl>
          <p className="crm-metodo">
            Valor ganho é a soma das negociações ganhas. Conversão = ganhas ÷ (ganhas + perdidas) no
            período selecionado. Orçamentos aceitos não entram na soma.
          </p>
          <div className="crm-painel-grade">
            <section aria-label="Negociações ganhas" className="crm-caixa">
              <div className="crm-caixa-cabecalho">
                <h2>Negociações ganhas</h2>
              </div>
              {resumo.ganhas.length ? (
                <ul className="crm-lista">
                  {resumo.ganhas.map((negociacao) => (
                    <li key={negociacao.id}>
                      <div>
                        <strong>{negociacao.titulo}</strong>
                        <span>
                          {negociacao.encerrada_em && formatarData(negociacao.encerrada_em)}
                        </span>
                      </div>
                      <strong className="crm-valor">
                        {formatarValor(negociacao.valor_centavos)}
                      </strong>
                    </li>
                  ))}
                </ul>
              ) : (
                <EstadoVazio titulo="Nenhuma negociação ganha no período." />
              )}
            </section>
            <section aria-label="Motivos de perda" className="crm-caixa">
              <div className="crm-caixa-cabecalho">
                <h2>Motivos de perda</h2>
              </div>
              {resumo.motivos.length ? (
                <ul className="crm-lista">
                  {resumo.motivos.map(([motivo, quantidade]) => (
                    <li key={motivo}>
                      <div>
                        <strong>{motivo}</strong>
                      </div>
                      <span className="crm-marcador">{quantidade}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <EstadoVazio titulo="Nenhuma negociação perdida no período." />
              )}
            </section>
          </div>
        </>
      )}
    </>
  );
}
