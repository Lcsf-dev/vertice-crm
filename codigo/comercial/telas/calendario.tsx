import { ChevronLeft as Anterior, ChevronRight as Proximo } from 'lucide-react';
import { classificarTarefa } from '../indicadores';
import type { Tarefa } from '../modelo';

export type ModoAgenda = 'Lista' | 'Semana' | 'Mês';

export function Calendario({
  modo,
  dia,
  escolher,
  tarefas,
}: {
  modo: ModoAgenda;
  dia: Date;
  escolher: (data: Date) => void;
  tarefas: Tarefa[];
}) {
  const mensal = modo === 'Mês';
  const ano = dia.getFullYear();
  const mes = dia.getMonth();
  const hoje = new Date();
  // A grade começa no domingo anterior ao primeiro dia visível.
  const referencia = mensal ? new Date(ano, mes, 1) : dia;
  const inicio = referencia.getDate() - referencia.getDay();
  const quantidade = mensal
    ? Math.ceil((referencia.getDay() + new Date(ano, mes + 1, 0).getDate()) / 7) * 7
    : 7;
  const dias = Array.from(
    { length: quantidade },
    (_, indice) => new Date(ano, mes, inicio + indice),
  );
  const resumo = new Map<string, { total: number; atrasadas: number }>();
  for (const tarefa of tarefas) {
    const chave = new Date(tarefa.vencimento_em).toDateString();
    const contagem = resumo.get(chave) ?? { total: 0, atrasadas: 0 };
    contagem.total++;
    if (classificarTarefa(tarefa, hoje) === 'atrasadas') contagem.atrasadas++;
    resumo.set(chave, contagem);
  }
  function avancar(sentido: number) {
    escolher(
      mensal ? new Date(ano, mes + sentido, 1) : new Date(ano, mes, dia.getDate() + 7 * sentido),
    );
  }
  return (
    <section className="crm-caixa crm-calendario" aria-label="Calendário da agenda">
      <div className="crm-caixa-cabecalho">
        <h2>
          {mensal
            ? dia.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' })
            : dias[0].toLocaleDateString('pt-BR') + ' – ' + dias[6].toLocaleDateString('pt-BR')}
        </h2>
        <div className="crm-acoes">
          <button
            className="crm-botao-secundario"
            aria-label="Período anterior"
            onClick={() => avancar(-1)}
          >
            <Anterior size={16} />
          </button>
          <button className="crm-botao-secundario" onClick={() => escolher(hoje)}>
            Hoje
          </button>
          <button
            className="crm-botao-secundario"
            aria-label="Próximo período"
            onClick={() => avancar(1)}
          >
            <Proximo size={16} />
          </button>
        </div>
      </div>
      <div className="crm-dias">
        {['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'].map((nome) => (
          <span key={nome}>{nome}</span>
        ))}
        {dias.map((data) => {
          const chave = data.toDateString();
          const resumoDia = resumo.get(chave);
          return (
            <button
              type="button"
              key={chave}
              aria-current={chave === hoje.toDateString() ? 'date' : undefined}
              aria-pressed={chave === dia.toDateString()}
              aria-label={
                data.toLocaleDateString('pt-BR') +
                ', tarefas: ' +
                (resumoDia?.total ?? 0) +
                ', atrasadas: ' +
                (resumoDia?.atrasadas ?? 0)
              }
              className={mensal && data.getMonth() !== mes ? 'crm-outro-mes' : ''}
              onClick={() => escolher(data)}
            >
              {data.getDate()}
              {resumoDia && (
                <small
                  className={
                    resumoDia.atrasadas ? 'crm-marcador crm-marcador--atraso' : 'crm-marcador'
                  }
                >
                  {resumoDia.total}
                </small>
              )}
            </button>
          );
        })}
      </div>
    </section>
  );
}
