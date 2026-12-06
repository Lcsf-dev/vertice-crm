import { z as esquema } from 'zod';
import type { DadosComerciais, Etapa, PapelComercial } from './modelo';
import { ErroComercial, identificador, localizarRegistro, textoObrigatorio } from './regras';

export const operacoesDeConfiguracao = [
  esquema.object({
    acao: esquema.literal('salvar_etapa'),
    id: identificador.optional(),
    nome: textoObrigatorio(55),
  }),
  esquema.object({
    acao: esquema.literal('reordenar_etapa'),
    id: identificador,
    direcao: esquema.union([esquema.literal(-1), esquema.literal(1)]),
  }),
] as const;

type OperacaoDeConfiguracao = esquema.infer<(typeof operacoesDeConfiguracao)[number]>;

export function aplicarConfiguracao(
  dados: DadosComerciais,
  operacao: OperacaoDeConfiguracao,
  papel: PapelComercial,
): DadosComerciais {
  if (papel !== 'administrador')
    throw new ErroComercial('Somente administradores podem organizar o funil.');
  const ordenadas = [...dados.etapas].sort((primeira, segunda) => primeira.ordem - segunda.ordem);
  const abertas = ordenadas.filter((etapa) => etapa.situacao === 'aberta');
  const finais = ordenadas.filter((etapa) => etapa.situacao !== 'aberta');

  if (operacao.acao === 'reordenar_etapa') {
    const indice = abertas.findIndex((etapa) => etapa.id === operacao.id);
    const destino = indice + operacao.direcao;
    if (indice < 0 || destino < 0 || destino >= abertas.length) {
      throw new ErroComercial('Esta etapa já está no limite da ordem.');
    }
    const [etapa] = abertas.splice(indice, 1);
    abertas.splice(destino, 0, etapa);
  } else {
    if (
      ordenadas.some(
        (etapa) =>
          etapa.id !== operacao.id &&
          etapa.nome.toLocaleLowerCase('pt-BR') === operacao.nome.toLocaleLowerCase('pt-BR'),
      )
    ) {
      throw new ErroComercial('Já existe uma etapa com esse nome.');
    }
    if (operacao.id) {
      const etapa = localizarRegistro(
        abertas,
        operacao.id,
        'A etapa precisa estar aberta para ser editada.',
      );
      abertas[abertas.indexOf(etapa)] = { ...etapa, nome: operacao.nome };
    } else {
      if (abertas.length >= 20) throw new ErroComercial('O funil aceita até 20 etapas abertas.');
      const etapa: Etapa = {
        id: crypto.randomUUID(),
        nome: operacao.nome,
        ordem: abertas.length,
        situacao: 'aberta',
      };
      abertas.push(etapa);
    }
  }

  return {
    ...dados,
    etapas: [...abertas, ...finais].map((etapa, ordem) =>
      etapa.ordem === ordem ? etapa : { ...etapa, ordem },
    ),
  };
}
