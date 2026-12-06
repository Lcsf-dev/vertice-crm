import { z as esquema } from 'zod';
import type { Contato, DadosComerciais, Etapa, PapelComercial } from './modelo';
import { tiposDeContato, tiposDeTarefa } from './modelo';

export const identificador = esquema
  .string()
  .min(1)
  .max(64)
  .regex(/^[\w-]+$/);
export const textoObrigatorio = (limite: number) =>
  esquema.string().trim().min(1, 'Preencha os campos obrigatórios.').max(limite);
export const textoOpcional = (limite: number) => esquema.string().trim().max(limite);
export const valorEmCentavos = esquema.number().int().min(0).max(999_999_999);
const instante = esquema.iso.datetime();
const email = esquema.union([
  esquema.literal(''),
  esquema.email('Informe um e-mail válido.').max(254),
]);

export const operacaoComercial = esquema.discriminatedUnion('acao', [
  esquema.object({
    acao: esquema.literal('salvar_contato'),
    id: identificador.optional(),
    nome: textoObrigatorio(120),
    empresa: textoOpcional(120),
    telefone: textoOpcional(32),
    email,
    origem: textoOpcional(80),
    tipo: esquema.enum(tiposDeContato),
  }),
  esquema.object({
    acao: esquema.literal('arquivar_contato'),
    id: identificador,
    arquivar: esquema.boolean(),
  }),
  esquema.object({
    acao: esquema.literal('anotar'),
    contato_id: identificador,
    texto: textoObrigatorio(2000),
  }),
  esquema.object({
    acao: esquema.literal('salvar_negociacao'),
    id: identificador.optional(),
    contato_id: identificador,
    titulo: textoObrigatorio(140),
    valor_centavos: valorEmCentavos,
    proximo_passo: textoOpcional(300),
  }),
  esquema.object({
    acao: esquema.literal('mover_negociacao'),
    id: identificador,
    etapa_id: identificador,
    motivo_perda: textoOpcional(250).optional(),
  }),
  esquema.object({
    acao: esquema.literal('agendar'),
    contato_id: identificador,
    negociacao_id: identificador.nullable(),
    titulo: textoObrigatorio(140),
    tipo: esquema.enum(tiposDeTarefa),
    vencimento_em: instante,
  }),
  esquema.object({
    acao: esquema.literal('reagendar'),
    id: identificador,
    vencimento_em: instante,
  }),
  esquema.object({
    acao: esquema.literal('concluir_tarefa'),
    id: identificador,
  }),
]);

export type OperacaoComercial = esquema.infer<typeof operacaoComercial>;

interface ContextoDeOperacao {
  agora: string;
  autor: string;
  papel: PapelComercial;
}

export class ErroComercial extends Error {}

export function interpretarOperacao(valor: unknown): OperacaoComercial {
  const resultado = operacaoComercial.safeParse(valor);
  if (!resultado.success) {
    const problema = resultado.error.issues[0];
    if (problema?.path[0] === 'email') throw new ErroComercial('Informe um e-mail válido.');
    throw new ErroComercial('Confira os campos e os limites do formulário.');
  }
  return resultado.data;
}

export function localizarRegistro<Tipo extends { id: string }>(
  lista: readonly Tipo[],
  id: string,
  mensagem: string,
) {
  const registro = lista.find((item) => item.id === id);
  if (!registro) throw new ErroComercial(mensagem);
  return registro;
}

export function substituirRegistro<Tipo extends { id: string }>(lista: Tipo[], registro: Tipo) {
  const indice = lista.findIndex((item) => item.id === registro.id);
  return indice === -1
    ? [...lista, registro]
    : lista.map((item, posicao) => (posicao === indice ? registro : item));
}

function contatoAtivo(dados: DadosComerciais, id: string) {
  const contato = localizarRegistro(dados.contatos, id, 'Contato não encontrado.');
  if (contato.arquivado_em) throw new ErroComercial('Restaure o contato antes de criar registros.');
  return contato;
}

export function etapasOrdenadas(etapas: Etapa[]) {
  return [...etapas].sort((primeira, segunda) => primeira.ordem - segunda.ordem);
}

export function aplicarOperacao(
  dados: DadosComerciais,
  operacao: OperacaoComercial,
  contexto: ContextoDeOperacao,
): DadosComerciais {
  const { agora, autor } = contexto;

  switch (operacao.acao) {
    case 'salvar_contato': {
      const existente = operacao.id
        ? localizarRegistro(dados.contatos, operacao.id, 'Contato não encontrado.')
        : null;
      const contato: Contato = {
        id: existente?.id ?? crypto.randomUUID(),
        nome: operacao.nome,
        empresa: operacao.empresa,
        telefone: operacao.telefone,
        email: operacao.email.toLowerCase(),
        origem: operacao.origem,
        tipo: operacao.tipo,
        criado_em: existente?.criado_em ?? agora,
        arquivado_em: existente?.arquivado_em ?? null,
      };
      return { ...dados, contatos: substituirRegistro(dados.contatos, contato) };
    }

    case 'arquivar_contato': {
      const contato = localizarRegistro(dados.contatos, operacao.id, 'Contato não encontrado.');
      const atualizado = { ...contato, arquivado_em: operacao.arquivar ? agora : null };
      return { ...dados, contatos: substituirRegistro(dados.contatos, atualizado) };
    }

    case 'anotar': {
      localizarRegistro(dados.contatos, operacao.contato_id, 'Contato não encontrado.');
      const anotacao = {
        id: crypto.randomUUID(),
        contato_id: operacao.contato_id,
        texto: operacao.texto,
        autor,
        criada_em: agora,
      };
      return { ...dados, anotacoes: [...dados.anotacoes, anotacao] };
    }

    case 'salvar_negociacao': {
      const existente = operacao.id
        ? localizarRegistro(dados.negociacoes, operacao.id, 'Negociação não encontrada.')
        : null;
      const contato = existente
        ? localizarRegistro(dados.contatos, existente.contato_id, 'Contato não encontrado.')
        : contatoAtivo(dados, operacao.contato_id);
      const primeiraEtapa = etapasOrdenadas(dados.etapas).find(
        (etapa) => etapa.situacao === 'aberta',
      );
      if (!existente && !primeiraEtapa)
        throw new ErroComercial('Cadastre uma etapa aberta no funil.');
      const negociacao = {
        id: existente?.id ?? crypto.randomUUID(),
        contato_id: contato.id,
        etapa_id: existente?.etapa_id ?? primeiraEtapa!.id,
        titulo: operacao.titulo,
        valor_centavos: operacao.valor_centavos,
        proximo_passo: operacao.proximo_passo,
        motivo_perda: existente?.motivo_perda ?? '',
        criada_em: existente?.criada_em ?? agora,
        encerrada_em: existente?.encerrada_em ?? null,
      };
      return { ...dados, negociacoes: substituirRegistro(dados.negociacoes, negociacao) };
    }

    case 'mover_negociacao': {
      const negociacao = localizarRegistro(
        dados.negociacoes,
        operacao.id,
        'Negociação não encontrada.',
      );
      const etapa = localizarRegistro(dados.etapas, operacao.etapa_id, 'Etapa não encontrada.');
      const contato = localizarRegistro(
        dados.contatos,
        negociacao.contato_id,
        'Contato não encontrado.',
      );
      const atualizado = {
        ...negociacao,
        etapa_id: etapa.id,
        motivo_perda:
          etapa.situacao === 'perdida' ? (operacao.motivo_perda ?? negociacao.motivo_perda) : '',
        encerrada_em:
          etapa.situacao === 'aberta'
            ? null
            : negociacao.etapa_id === etapa.id
              ? (negociacao.encerrada_em ?? agora)
              : agora,
      };
      return {
        ...dados,
        negociacoes: substituirRegistro(dados.negociacoes, atualizado),
        contatos:
          etapa.situacao === 'ganha' && contato.tipo === 'interessado'
            ? substituirRegistro(dados.contatos, { ...contato, tipo: 'cliente' })
            : dados.contatos,
      };
    }

    case 'agendar': {
      const contato = localizarRegistro(
        dados.contatos,
        operacao.contato_id,
        'Contato não encontrado.',
      );
      if (operacao.negociacao_id) {
        const negociacao = localizarRegistro(
          dados.negociacoes,
          operacao.negociacao_id,
          'Negociação não encontrada.',
        );
        if (negociacao.contato_id !== contato.id) {
          throw new ErroComercial('A negociação deve pertencer ao contato da tarefa.');
        }
      } else if (contato.arquivado_em) {
        throw new ErroComercial('Restaure o contato antes de criar uma tarefa.');
      }
      return {
        ...dados,
        tarefas: [
          ...dados.tarefas,
          {
            id: crypto.randomUUID(),
            contato_id: contato.id,
            negociacao_id: operacao.negociacao_id,
            titulo: operacao.titulo,
            tipo: operacao.tipo,
            vencimento_em: operacao.vencimento_em,
            concluida_em: null,
          },
        ],
      };
    }

    case 'reagendar': {
      const tarefa = localizarRegistro(dados.tarefas, operacao.id, 'Tarefa não encontrada.');
      if (tarefa.concluida_em) throw new ErroComercial('Esta tarefa já foi concluída.');
      return {
        ...dados,
        tarefas: substituirRegistro(dados.tarefas, {
          ...tarefa,
          vencimento_em: operacao.vencimento_em,
        }),
      };
    }

    case 'concluir_tarefa': {
      const tarefa = localizarRegistro(dados.tarefas, operacao.id, 'Tarefa não encontrada.');
      return {
        ...dados,
        tarefas: substituirRegistro(dados.tarefas, {
          ...tarefa,
          concluida_em: tarefa.concluida_em ?? agora,
        }),
      };
    }
  }
}
