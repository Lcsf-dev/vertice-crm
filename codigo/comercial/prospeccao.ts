import { classificarTarefa, tarefasOrdenadas } from './indicadores';
import type { Contato, DadosComerciais, Tarefa } from './modelo';

export const situacoesDaProspeccao = ['atrasada', 'sem_retorno', 'agendada'] as const;
export type SituacaoDaProspeccao = (typeof situacoesDaProspeccao)[number];

interface Prospecto {
  contato: Contato;
  retorno: Tarefa | undefined;
  situacao: SituacaoDaProspeccao;
}

export function listarProspectos(dados: DadosComerciais, agora: Date): Prospecto[] {
  const retornos = new Map<string, Tarefa>();
  const pendentes = tarefasOrdenadas(
    dados.tarefas.filter((tarefa) => !tarefa.concluida_em && tarefa.tipo !== 'compromisso'),
  );

  // O primeiro retorno pendente orienta a prioridade de cada interessado.
  for (const tarefa of pendentes) {
    if (!retornos.has(tarefa.contato_id)) retornos.set(tarefa.contato_id, tarefa);
  }

  return dados.contatos
    .filter((contato) => contato.tipo === 'interessado' && !contato.arquivado_em)
    .map((contato): Prospecto => {
      const retorno = retornos.get(contato.id);
      let situacao: SituacaoDaProspeccao = 'sem_retorno';
      if (retorno)
        situacao = classificarTarefa(retorno, agora) === 'atrasadas' ? 'atrasada' : 'agendada';
      return { contato, retorno, situacao };
    })
    .sort((primeiro, segundo) => {
      const prioridade =
        situacoesDaProspeccao.indexOf(primeiro.situacao) -
        situacoesDaProspeccao.indexOf(segundo.situacao);
      const vencimento = (primeiro.retorno?.vencimento_em ?? '').localeCompare(
        segundo.retorno?.vencimento_em ?? '',
      );
      return (
        prioridade ||
        vencimento ||
        primeiro.contato.nome.localeCompare(segundo.contato.nome, 'pt-BR')
      );
    });
}
