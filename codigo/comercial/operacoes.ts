import { z as esquema } from 'zod';
import { aplicarConfiguracao, operacoesDeConfiguracao } from './configuracoes';
import { conferirImportacao, dadosDoContato, limiteDaImportacao } from './importacao-de-contatos';
import type { Contato, DadosComerciais, Etapa, PapelComercial } from './modelo';
import type { DadosDoContato } from './importacao-de-contatos';
import { tiposDeTarefa } from './modelo';
import { aplicarOperacaoDeOrcamento, operacoesDeOrcamento } from './orcamentos';

import {
  ErroComercial,
  identificador,
  localizarRegistro,
  substituirRegistro,
  textoObrigatorio,
  textoOpcional,
  valorEmCentavos,
} from './regras';

export { ErroComercial } from './regras';

const instante = esquema.iso.datetime();

export const operacaoComercial = esquema.discriminatedUnion('acao', [
  ...operacoesDeOrcamento,
  ...operacoesDeConfiguracao,
  esquema.object({
    acao: esquema.literal('salvar_contato'),
    id: identificador.optional(),
    ...dadosDoContato.shape,
  }),
  esquema.object({
    acao: esquema.literal('importar_contatos'),
    contatos: esquema.array(dadosDoContato).min(1).max(limiteDaImportacao),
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
    acao: esquema.literal('registrar_contato_e_retorno'),
    contato_id: identificador,
    texto: textoObrigatorio(2000),
    titulo: textoObrigatorio(140),
    vencimento_em: instante,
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

export function interpretarOperacao(valor: unknown): OperacaoComercial {
  const resultado = operacaoComercial.safeParse(valor);
  if (!resultado.success) {
    const problema = resultado.error.issues[0];
    if (problema?.path[0] === 'email') throw new ErroComercial('Informe um e-mail válido.');
    throw new ErroComercial('Confira os campos e os limites do formulário.');
  }
  return resultado.data;
}

function contatoAtivo(dados: DadosComerciais, id: string) {
  const contato = localizarRegistro(dados.contatos, id, 'Contato não encontrado.');
  if (contato.arquivado_em) throw new ErroComercial('Restaure o contato antes de criar registros.');
  return contato;
}

export function etapasOrdenadas(etapas: Etapa[]) {
  return [...etapas].sort((primeira, segunda) => primeira.ordem - segunda.ordem);
}

function construirContato(campos: DadosDoContato, agora: string, existente?: Contato): Contato {
  return {
    id: existente?.id ?? crypto.randomUUID(),
    nome: campos.nome,
    empresa: campos.empresa,
    telefone: campos.telefone,
    email: campos.email.toLowerCase(),
    origem: campos.origem,
    tipo: campos.tipo,
    criado_em: existente?.criado_em ?? agora,
    arquivado_em: existente?.arquivado_em ?? null,
  };
}

export function aplicarOperacao(
  dados: DadosComerciais,
  operacao: OperacaoComercial,
  contexto: ContextoDeOperacao,
): DadosComerciais {
  const { agora, autor, papel } = contexto;

  switch (operacao.acao) {
    case 'salvar_etapa':
    case 'reordenar_etapa':
      return aplicarConfiguracao(dados, operacao, papel);
    case 'salvar_produto':
    case 'salvar_orcamento':
    case 'mudar_situacao_do_orcamento':
      return aplicarOperacaoDeOrcamento(dados, operacao, agora);

    case 'salvar_contato': {
      const existente = operacao.id
        ? localizarRegistro(dados.contatos, operacao.id, 'Contato não encontrado.')
        : undefined;
      const contato = construirContato(operacao, agora, existente);
      return { ...dados, contatos: substituirRegistro(dados.contatos, contato) };
    }

    case 'importar_contatos': {
      const revisao = conferirImportacao(operacao.contatos, dados.contatos);
      const indiceComErro = revisao.findIndex((registro) => registro.erro !== null);
      if (indiceComErro !== -1) {
        throw new ErroComercial(
          'Registro ' + (indiceComErro + 1) + ': ' + revisao[indiceComErro].erro,
        );
      }
      const novosContatos = operacao.contatos.map((contato) => construirContato(contato, agora));
      return { ...dados, contatos: [...dados.contatos, ...novosContatos] };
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

    case 'registrar_contato_e_retorno': {
      if (new Date(operacao.vencimento_em).getTime() <= new Date(agora).getTime()) {
        throw new ErroComercial('Escolha uma data e um horário futuros para o retorno.');
      }
      // O histórico e a agenda seguem na mesma operação para serem gravados juntos.
      const comRetorno = aplicarOperacao(
        dados,
        {
          acao: 'agendar',
          contato_id: operacao.contato_id,
          negociacao_id: null,
          titulo: operacao.titulo,
          tipo: 'retorno',
          vencimento_em: operacao.vencimento_em,
        },
        contexto,
      );
      return aplicarOperacao(
        comRetorno,
        { acao: 'anotar', contato_id: operacao.contato_id, texto: operacao.texto },
        contexto,
      );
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
      const etapaId = existente?.etapa_id ?? primeiraEtapa?.id;
      if (!etapaId) throw new ErroComercial('Cadastre uma etapa aberta no funil.');
      const negociacao = {
        id: existente?.id ?? crypto.randomUUID(),
        contato_id: contato.id,
        etapa_id: etapaId,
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
