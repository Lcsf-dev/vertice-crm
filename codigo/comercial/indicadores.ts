import type { DadosComerciais, Negociacao, Tarefa } from './modelo';

const moeda = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
const dataEHora = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short' });

export const formatarValor = (centavos: number) => moeda.format(centavos / 100);
export const formatarData = (instante: string) => dataEHora.format(new Date(instante));

export function classificarTarefa(tarefa: Tarefa, agora: Date) {
  if (tarefa.concluida_em) return 'concluidas';
  const vencimento = new Date(tarefa.vencimento_em);
  if (vencimento < agora) return 'atrasadas';
  return vencimento.toDateString() === agora.toDateString() ? 'hoje' : 'proximas';
}

export function tarefasOrdenadas(tarefas: Tarefa[]) {
  return [...tarefas].sort((primeira, segunda) =>
    primeira.vencimento_em.localeCompare(segunda.vencimento_em),
  );
}

export function calcularPainel(dados: DadosComerciais, agora: Date) {
  const situacoes = new Map(dados.etapas.map((etapa) => [etapa.id, etapa.situacao]));
  const abertas = dados.negociacoes.filter(
    (negociacao) => situacoes.get(negociacao.etapa_id) === 'aberta',
  );
  const ganhas = dados.negociacoes.filter(
    (negociacao) => situacoes.get(negociacao.etapa_id) === 'ganha',
  );
  return {
    abertas: abertas.length,
    valorEmAberto: somarNegociacoes(abertas),
    ganhas: ganhas.length,
    atrasadas: dados.tarefas.filter((tarefa) => classificarTarefa(tarefa, agora) === 'atrasadas')
      .length,
  };
}

export function somarNegociacoes(negociacoes: Negociacao[]) {
  return negociacoes.reduce((total, negociacao) => total + negociacao.valor_centavos, 0);
}

export function valorDigitado(valor: FormDataEntryValue | null) {
  const entrada = String(valor ?? '')
    .trim()
    .replace(',', '.');
  if (!/^\d+(?:\.\d{1,2})?$/.test(entrada)) return NaN;
  const [inteiro, fracao = ''] = entrada.split('.');
  return Number(inteiro) * 100 + Number(fracao.padEnd(2, '0'));
}

export function dataParaFormulario(instante: Date) {
  const local = new Date(instante.getTime() - instante.getTimezoneOffset() * 60_000);
  return local.toISOString().slice(0, 16);
}

export function dataDigitada(valor: FormDataEntryValue | null) {
  const data = new Date(String(valor ?? ''));
  return Number.isNaN(data.getTime()) ? '' : data.toISOString();
}

export function telefoneParaWhatsApp(telefone: string) {
  const entrada = telefone.trim();
  if (!/^(?:\+\s*)?[\d\s().-]+$/.test(entrada)) return null;
  const digitos = entrada.replace(/\D/g, '');
  if (entrada.startsWith('+') && !digitos.startsWith('55')) {
    return /^[1-9]\d{7,14}$/.test(digitos) ? digitos : null;
  }
  const nacional =
    (entrada.startsWith('+') || digitos.length > 11) && digitos.startsWith('55')
      ? digitos.slice(2)
      : digitos;
  if (!/^[1-9][1-9](?:[2-5]\d{7}|9\d{8})$/.test(nacional)) return null;
  return '55' + nacional;
}
