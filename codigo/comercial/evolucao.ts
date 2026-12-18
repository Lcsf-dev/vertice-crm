import { dataParaFormulario } from './indicadores';
import type { DadosComerciais } from './modelo';
import { calcularRelatorio } from './relatorios';

export const periodos = [
  { valor: 'mes', rotulo: 'Este mês' },
  { valor: '7', rotulo: 'Últimos 7 dias' },
  { valor: '30', rotulo: 'Últimos 30 dias' },
  { valor: '90', rotulo: 'Últimos 90 dias' },
];

// Trabalhamos com o calendário local, como na tela de relatórios.
// Mover o dia no calendário também funciona na virada do mês e do ano.
export function calcularEvolucao(dados: DadosComerciais, periodo: string, hoje: Date) {
  const dias = periodo === 'mes' ? hoje.getDate() : Number(periodo);
  function dataRelativa(deslocamento: number) {
    const data = new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate() + deslocamento);
    return dataParaFormulario(data).slice(0, 10);
  }
  const inicio = dataRelativa(1 - dias);
  const fim = dataRelativa(0);
  const atual = calcularRelatorio(dados, inicio, fim);
  // Os dois intervalos têm o mesmo número de dias e não se sobrepõem.
  const anterior = calcularRelatorio(dados, dataRelativa(1 - 2 * dias), dataRelativa(-dias));
  const vendasPorDia = new Map<string, number>();
  for (const venda of atual.ganhas) {
    if (!venda.encerrada_em) continue;
    const dia = dataParaFormulario(new Date(venda.encerrada_em)).slice(0, 10);
    vendasPorDia.set(dia, (vendasPorDia.get(dia) ?? 0) + venda.valor_centavos);
  }
  // Somamos em centavos. Apenas a exibição converte os valores para reais.
  let acumulado = 0;
  const serie = Array.from({ length: dias }, (_, indice) => {
    const data = dataRelativa(indice + 1 - dias);
    const valor = vendasPorDia.get(data) ?? 0;
    acumulado += valor;
    return { dia: data.slice(8) + '/' + data.slice(5, 7), valor, acumulado };
  });
  return { inicio, fim, atual, anterior, serie };
}

export function comparar(atual: number, anterior: number) {
  if (!anterior) return atual ? 'Sem base anterior' : 'Sem vendas';
  const diferenca = (atual - anterior) / anterior;
  return (
    new Intl.NumberFormat('pt-BR', {
      style: 'percent',
      signDisplay: 'exceptZero',
      maximumFractionDigits: 1,
    }).format(diferenca) + ' vs. anterior'
  );
}
