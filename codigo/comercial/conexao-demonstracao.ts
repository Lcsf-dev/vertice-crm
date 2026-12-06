import type { ConexaoComercial, ResultadoComercial } from './conexao';
import { etapasIniciais } from './modelo';
import type { DadosComerciais } from './modelo';
import { aplicarOperacao, ErroComercial, interpretarOperacao } from './operacoes';

const chave = 'vertice-crm.demonstracao.v1';
let dadosTemporarios: DadosComerciais | undefined;

function dadosIlustrativos(): DadosComerciais {
  const agora = new Date();
  const amanha = new Date(agora.getTime() + 24 * 60 * 60 * 1000).toISOString();
  const ontem = new Date(agora.getTime() - 24 * 60 * 60 * 1000).toISOString();
  const criado = agora.toISOString();

  return {
    etapas: etapasIniciais.map((etapa) => ({ ...etapa })),
    produtos: [
      {
        id: 'exemplo-camisa',
        nome: 'Camisa personalizada',
        tipo: 'produto',
        preco_centavos: 3500,
        situacao: 'ativo',
      },
      {
        id: 'exemplo-arte',
        nome: 'Ajuste de arte',
        tipo: 'servico',
        preco_centavos: 9000,
        situacao: 'ativo',
      },
    ],
    orcamentos: [],
    contatos: [
      {
        id: 'exemplo-caio',
        nome: 'Caio Monteiro',
        empresa: 'Ateliê Aurora',
        email: 'caio@aurora.example',
        telefone: '',
        origem: 'Indicação',
        tipo: 'interessado',
        criado_em: criado,
        arquivado_em: null,
      },
      {
        id: 'exemplo-lia',
        nome: 'Lia Campos',
        empresa: 'Estúdio Horizonte',
        email: 'lia@horizonte.example',
        telefone: '',
        origem: 'Loja',
        tipo: 'cliente',
        criado_em: criado,
        arquivado_em: null,
      },
    ],
    anotacoes: [
      {
        id: 'exemplo-anotacao',
        contato_id: 'exemplo-caio',
        texto: 'Pediu opções de malha e prazo para personalização.',
        autor: 'Equipe de demonstração',
        criada_em: criado,
      },
    ],
    negociacoes: [
      {
        id: 'exemplo-pedido',
        contato_id: 'exemplo-caio',
        etapa_id: 'negociacao',
        titulo: 'Uniformes para o ateliê',
        valor_centavos: 129000,
        proximo_passo: 'Confirmar os tamanhos',
        motivo_perda: '',
        criada_em: criado,
        encerrada_em: null,
      },
      {
        id: 'exemplo-entrega',
        contato_id: 'exemplo-lia',
        etapa_id: 'ganha',
        titulo: 'Camisetas do evento',
        valor_centavos: 86000,
        proximo_passo: '',
        motivo_perda: '',
        criada_em: criado,
        encerrada_em: criado,
      },
    ],
    tarefas: [
      {
        id: 'exemplo-retorno',
        contato_id: 'exemplo-caio',
        negociacao_id: 'exemplo-pedido',
        titulo: 'Enviar opções de tecido',
        tipo: 'retorno',
        vencimento_em: amanha,
        concluida_em: null,
      },
      {
        id: 'exemplo-ligacao',
        contato_id: 'exemplo-lia',
        negociacao_id: null,
        titulo: 'Confirmar recebimento',
        tipo: 'ligacao',
        vencimento_em: ontem,
        concluida_em: null,
      },
    ],
  };
}

function recuperarDados(): DadosComerciais {
  if (dadosTemporarios) return dadosTemporarios;
  try {
    const salvo = localStorage.getItem(chave);
    if (salvo) {
      const dados: DadosComerciais = JSON.parse(salvo);
      if (
        dados &&
        [dados.etapas, dados.contatos, dados.negociacoes, dados.tarefas, dados.anotacoes].every(
          Array.isArray,
        )
      ) {
        return {
          ...dados,
          produtos: Array.isArray(dados.produtos) ? dados.produtos : dadosIlustrativos().produtos,
          orcamentos: Array.isArray(dados.orcamentos) ? dados.orcamentos : [],
        };
      }
    }
  } catch {
    // Se o armazenamento estiver indisponível, a demonstração continua na memória desta aba.
  }
  return dadosIlustrativos();
}

function guardarDados(dados: DadosComerciais): ResultadoComercial {
  try {
    localStorage.setItem(chave, JSON.stringify(dados));
    dadosTemporarios = undefined;
    return { sucesso: true, dados };
  } catch {
    dadosTemporarios = dados;
    return {
      sucesso: true,
      dados,
      observacao:
        'O navegador bloqueou o armazenamento. As alterações duram até recarregar a página.',
    };
  }
}

export const conexaoDemonstracao: ConexaoComercial = {
  async carregar() {
    return { sucesso: true, dados: recuperarDados() };
  },
  async salvar(operacao) {
    try {
      const dados = aplicarOperacao(recuperarDados(), interpretarOperacao(operacao), {
        agora: new Date().toISOString(),
        autor: 'Equipe de demonstração',
        papel: 'administrador',
      });
      return guardarDados(dados);
    } catch (erro) {
      return {
        sucesso: false,
        mensagem:
          erro instanceof ErroComercial ? erro.message : 'Não foi possível salvar na demonstração.',
      };
    }
  },
  async restaurar() {
    return guardarDados(dadosIlustrativos());
  },
};
