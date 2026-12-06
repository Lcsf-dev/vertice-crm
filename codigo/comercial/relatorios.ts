import { dataParaFormulario, somarNegociacoes } from './indicadores';
import type { DadosComerciais } from './modelo';

export function calcularRelatorio(dados: DadosComerciais, inicio: string, fim: string) {
  const situacoes = new Map(dados.etapas.map((etapa) => [etapa.id, etapa.situacao]));
  const fechadas = dados.negociacoes.filter((negociacao) => {
    if (!negociacao.encerrada_em) return false;
    const dia = dataParaFormulario(new Date(negociacao.encerrada_em)).slice(0, 10);
    return (!inicio || dia >= inicio) && (!fim || dia <= fim);
  });
  const ganhas = fechadas.filter((negociacao) => situacoes.get(negociacao.etapa_id) === 'ganha');
  const perdidas = fechadas.filter(
    (negociacao) => situacoes.get(negociacao.etapa_id) === 'perdida',
  );
  const totalFechadas = ganhas.length + perdidas.length;
  const motivos = new Map<string, number>();
  for (const negociacao of perdidas) {
    const motivo = negociacao.motivo_perda || 'Sem motivo informado';
    motivos.set(motivo, (motivos.get(motivo) ?? 0) + 1);
  }

  return {
    ganhas,
    perdidas,
    valorGanho: somarNegociacoes(ganhas),
    conversao: totalFechadas ? ganhas.length / totalFechadas : null,
    motivos: [...motivos].sort((primeiro, segundo) => segundo[1] - primeiro[1]),
  };
}
