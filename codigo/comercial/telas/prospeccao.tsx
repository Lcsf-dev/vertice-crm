import { useState as usarEstado } from 'react';
import { formatarData } from '../indicadores';
import type { DadosComerciais } from '../modelo';
import type { AbrirSecao } from '../navegacao';
import { listarProspectos, situacoesDaProspeccao } from '../prospeccao';
import type { SituacaoDaProspeccao } from '../prospeccao';
import { CabecalhoDeSecao, EstadoVazio } from './controles';

const rotulos: Record<SituacaoDaProspeccao, string> = {
  atrasada: 'Retorno atrasado',
  sem_retorno: 'Sem retorno agendado',
  agendada: 'Retorno agendado',
};

export function Prospeccao({ dados, abrir }: { dados: DadosComerciais; abrir: AbrirSecao }) {
  const [filtro, definirFiltro] = usarEstado<SituacaoDaProspeccao | 'todos'>('todos');
  const prospectos = listarProspectos(dados, new Date());
  const visiveis = prospectos.filter(({ situacao }) => filtro === 'todos' || filtro === situacao);

  return (
    <>
      <CabecalhoDeSecao
        titulo="Prospecção"
        descricao="Acompanhe as ligações e os retornos dos interessados ativos."
      />
      <section className="crm-caixa" aria-label="Interessados em prospecção">
        <div className="crm-filtros">
          <label className="sr-only" htmlFor="filtro-prospeccao">
            Filtrar por situação do retorno
          </label>
          <select
            id="filtro-prospeccao"
            value={filtro}
            onChange={(evento) => {
              const busca = evento.target.value;
              definirFiltro(
                situacoesDaProspeccao.find((situacao) => situacao === busca) ?? 'todos',
              );
            }}
          >
            <option value="todos">Todas as situações</option>
            {situacoesDaProspeccao.map((situacao) => (
              <option key={situacao} value={situacao}>
                {rotulos[situacao]}
              </option>
            ))}
          </select>
        </div>
        {visiveis.length === 0 ? (
          <EstadoVazio
            titulo={
              prospectos.length === 0
                ? 'Nenhum interessado ativo'
                : 'Nenhum interessado com esta situação'
            }
            descricao={
              prospectos.length === 0
                ? 'Cadastre um interessado em Contatos para começar a prospecção.'
                : undefined
            }
          />
        ) : (
          <ul className="crm-lista crm-lista-tarefas">
            {visiveis.map(({ contato, retorno, situacao }) => (
              <li key={contato.id}>
                <div>
                  <strong>{contato.nome}</strong>
                  {(contato.empresa || contato.origem) && (
                    <span>{[contato.empresa, contato.origem].filter(Boolean).join(' · ')}</span>
                  )}
                  <small>
                    {rotulos[situacao]}
                    {retorno && ' · ' + formatarData(retorno.vencimento_em)}
                  </small>
                </div>
                <div className="crm-acoes">
                  <button
                    type="button"
                    className="crm-botao-secundario"
                    aria-label={'Ver ficha de ' + contato.nome}
                    onClick={() => abrir('contatos', { acao: 'contato', contatoId: contato.id })}
                  >
                    Ver ficha
                  </button>
                  <button
                    type="button"
                    className="crm-botao-secundario"
                    aria-label={'Agendar retorno para ' + contato.nome}
                    onClick={() => abrir('agenda', { acao: 'tarefa', contatoId: contato.id })}
                  >
                    Agendar retorno
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
