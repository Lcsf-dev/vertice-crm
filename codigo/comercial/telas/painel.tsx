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
  const estatisticas = [
    { titulo: 'Negociações abertas', valor: resumo.abertas, Icone: Negocio },
    { titulo: 'Valor em aberto', valor: formatarValor(resumo.valorEmAberto), Icone: Carteira },
    { titulo: 'Negócios ganhos', valor: resumo.ganhas, Icone: Confirmacao },
    { titulo: 'Tarefas atrasadas', valor: resumo.atrasadas, Icone: Relogio },
  ];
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
        descricao="Acompanhe os próximos retornos e o andamento comercial."
      />
      <dl className="crm-indicadores">
        {estatisticas.map(({ titulo, valor, Icone }) => (
          <div className="crm-caixa crm-indicador" key={titulo}>
            <span className="crm-realce" aria-hidden="true">
              <Icone size={18} />
            </span>
            <dt>{titulo}</dt>
            <dd>{valor}</dd>
          </div>
        ))}
      </dl>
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
                    <strong>{tarefa.titulo}</strong>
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
                    <strong>{negociacao.titulo}</strong>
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
