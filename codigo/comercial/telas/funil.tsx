import { useEffect as usarEfeito, useRef as usarReferencia } from 'react';
import { Ellipsis as Opcoes, X as Fechar, Clock3 as Relogio } from 'lucide-react';
import { Avatar } from './navegacao';
import { formatarData, tarefasOrdenadas, classificarTarefa } from '../indicadores';
import { Plus as Adicionar } from 'lucide-react';
import { useState as usarEstado } from 'react';
import { Botao } from '../../componentes/botao';
import { formatarValor, somarNegociacoes, valorDigitado } from '../indicadores';
import type { DadosComerciais, Negociacao } from '../modelo';
import type { AbrirSecao, AtalhoComercial } from '../navegacao';
import { etapasOrdenadas } from '../operacoes';
import { CabecalhoDeSecao, EstadoVazio, FormularioComercial, textoDoCampo } from './controles';
import type { EnviarOperacao } from './controles';

export function Funil({
  dados,
  enviar,
  abrir,
  ocupado,
  atalho,
}: {
  dados: DadosComerciais;
  enviar: EnviarOperacao;
  abrir: AbrirSecao;
  ocupado: boolean;
  atalho?: AtalhoComercial;
}) {
  const [formulario, definirFormulario] = usarEstado<'novo' | Negociacao | undefined>(
    atalho?.acao === 'negociacao' ? 'novo' : undefined,
  );
  const etapas = etapasOrdenadas(dados.etapas);
  const [mostrarEncerradas, definirMostrarEncerradas] = usarEstado(atalho?.acao !== 'abertas');
  const encontrada =
    atalho?.acao === 'buscar'
      ? dados.negociacoes.find((item) => item.id === atalho.registroId)
      : undefined;
  const [detalhe, exibirDetalhe] = usarEstado<{ id: string; destino?: string } | undefined>(
    encontrada ? { id: encontrada.id } : undefined,
  );
  const selecionada = dados.negociacoes.find((item) => item.id === detalhe?.id);
  // A referência guarda o cartão imediatamente, mesmo antes da próxima renderização.
  const arrastada = usarReferencia<string | undefined>(undefined);
  const [alvo, destacar] = usarEstado<string>();
  const [ativa, ativar] = usarEstado(
    atalho?.acao === 'etapa' ? atalho.registroId : encontrada?.etapa_id,
  );
  const visiveis = etapas.filter((etapa) => mostrarEncerradas || etapa.situacao === 'aberta');
  const atual = visiveis.find((etapa) => etapa.id === ativa) ?? visiveis[0];
  const abas = usarReferencia<HTMLDivElement>(null);
  const quadro = usarReferencia<HTMLDivElement>(null);
  // A rolagem pertence apenas ao quadro. No celular apenas a etapa selecionada é visível.
  usarEfeito(() => {
    if (!ativa) return;
    const coluna = Array.from(quadro.current?.children ?? []).find(
      (item) => item.getAttribute('data-etapa') === ativa,
    );
    abas.current
      ?.querySelector('[aria-pressed="true"]')
      ?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    coluna?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }, [ativa, mostrarEncerradas]);

  const pendentes = tarefasOrdenadas(
    dados.tarefas.filter((tarefa) => !tarefa.concluida_em && tarefa.negociacao_id),
  );
  async function soltar(destino: string) {
    const origem = dados.negociacoes.find((item) => item.id === arrastada.current);
    arrastada.current = undefined;
    destacar(undefined);
    if (!origem || ocupado || origem.etapa_id === destino) return;
    // Encerrar ou reabrir afeta os relatórios. Solicite confirmação no painel lateral.
    if (
      etapas.some(
        (etapa) => [origem.etapa_id, destino].includes(etapa.id) && etapa.situacao !== 'aberta',
      )
    ) {
      exibirDetalhe({ id: origem.id, destino });
      return;
    }
    if (await enviar({ acao: 'mover_negociacao', id: origem.id, etapa_id: destino }))
      ativar(destino);
  }

  return (
    <>
      <CabecalhoDeSecao
        titulo="Funil de vendas"
        descricao="Arraste um cartão ou abra os detalhes para mudar de etapa."
        acao={
          <Botao type="button" onClick={() => definirFormulario('novo')}>
            <Adicionar size={17} aria-hidden="true" /> Nova negociação
          </Botao>
        }
      />
      {formulario && (
        <EditarNegociacao
          key={formulario === 'novo' ? 'nova' : formulario.id}
          negociacao={formulario === 'novo' ? undefined : formulario}
          contatoInicial={atalho?.contatoId}
          dados={dados}
          enviar={async (operacao) => {
            const salvo = await enviar(operacao);
            if (salvo) definirFormulario(undefined);
            return salvo;
          }}
          ocupado={ocupado}
          fechar={() => definirFormulario(undefined)}
          abrir={abrir}
        />
      )}
      <label className="crm-filtro-encerradas">
        <input
          type="checkbox"
          checked={mostrarEncerradas}
          onChange={(evento) => definirMostrarEncerradas(evento.target.checked)}
        />{' '}
        Mostrar ganhas e perdidas
      </label>
      {selecionada && (
        <DetalhesNegociacao
          key={selecionada.id}
          negociacao={selecionada}
          etapaInicial={detalhe?.destino}
          fechar={() => exibirDetalhe(undefined)}
          dados={dados}
          ocupado={ocupado}
          enviar={async (operacao) => {
            const salvo = await enviar(operacao);
            if (salvo && operacao.acao === 'mover_negociacao') {
              if (etapas.find((etapa) => etapa.id === operacao.etapa_id)?.situacao !== 'aberta')
                definirMostrarEncerradas(true);
              ativar(operacao.etapa_id);
              exibirDetalhe(undefined);
            }
            return salvo;
          }}
          abrir={abrir}
          editar={() => {
            exibirDetalhe(undefined);
            definirFormulario(selecionada);
          }}
        />
      )}
      <div ref={abas} className="crm-abas crm-etapas">
        {visiveis.map((etapa) => (
          <button
            type="button"
            key={etapa.id}
            aria-pressed={atual?.id === etapa.id}
            onClick={() => ativar(etapa.id)}
          >
            {etapa.nome}
          </button>
        ))}
      </div>
      <div ref={quadro} className="crm-quadro" aria-label="Quadro de negociações">
        {visiveis.map((etapa) => {
          const negociacoes = dados.negociacoes.filter(
            (negociacao) => negociacao.etapa_id === etapa.id,
          );
          return (
            <section
              className={'crm-coluna crm-coluna--' + etapa.situacao}
              key={etapa.id}
              data-etapa={etapa.id}
              data-atual={atual?.id === etapa.id}
              data-alvo={alvo === etapa.id}
              onDragOver={(evento) => {
                if (arrastada.current) {
                  evento.preventDefault();
                  destacar(etapa.id);
                }
              }}
              onDrop={(evento) => {
                evento.preventDefault();
                void soltar(etapa.id);
              }}
              aria-label={etapa.nome}
            >
              <div className="crm-coluna-cabecalho">
                <h2>{etapa.nome}</h2>
                <span aria-label={negociacoes.length + ' negociações'}>{negociacoes.length}</span>
              </div>
              <p className="crm-coluna-total">{formatarValor(somarNegociacoes(negociacoes))}</p>
              {negociacoes.length ? (
                negociacoes.map((negociacao) => {
                  const nome =
                    dados.contatos.find((item) => item.id === negociacao.contato_id)?.nome ??
                    'Contato';
                  const retorno = pendentes.find(
                    (tarefa) => tarefa.negociacao_id === negociacao.id,
                  );
                  const atrasado =
                    retorno && classificarTarefa(retorno, new Date()) === 'atrasadas';
                  return (
                    <article
                      className="crm-cartao-negociacao"
                      key={negociacao.id}
                      draggable={!ocupado}
                      onDragStart={(evento) => {
                        evento.dataTransfer.setData('text/plain', negociacao.id);
                        arrastada.current = negociacao.id;
                      }}
                      onDragEnd={() => {
                        arrastada.current = undefined;
                        destacar(undefined);
                      }}
                    >
                      <div className="crm-cabecalho-cartao">
                        <h3>
                          <button
                            type="button"
                            onClick={() => exibirDetalhe({ id: negociacao.id })}
                          >
                            {negociacao.titulo}
                          </button>
                        </h3>
                        <button
                          type="button"
                          aria-label={'Ações de ' + negociacao.titulo}
                          onClick={() => exibirDetalhe({ id: negociacao.id })}
                        >
                          <Opcoes size={19} />
                        </button>
                      </div>
                      <button
                        type="button"
                        className="crm-pessoa"
                        onClick={() =>
                          abrir('contatos', { acao: 'contato', contatoId: negociacao.contato_id })
                        }
                      >
                        <Avatar nome={nome} />
                        {nome}
                      </button>
                      <strong className="crm-valor">
                        {formatarValor(negociacao.valor_centavos)}
                      </strong>
                      {negociacao.proximo_passo && <p>{negociacao.proximo_passo}</p>}
                      {retorno && (
                        <small
                          className={'crm-retorno ' + (atrasado ? 'crm-marcador--atraso' : '')}
                        >
                          <Relogio size={14} />
                          {atrasado ? 'Atrasado · ' : ''}
                          {formatarData(retorno.vencimento_em)}
                        </small>
                      )}
                    </article>
                  );
                })
              ) : (
                <EstadoVazio titulo="Sem negociações" />
              )}
            </section>
          );
        })}
      </div>
    </>
  );
}

function EditarNegociacao({
  negociacao,
  contatoInicial,
  dados,
  enviar,
  ocupado,
  fechar,
  abrir,
}: {
  negociacao?: Negociacao;
  contatoInicial?: string;
  dados: DadosComerciais;
  enviar: EnviarOperacao;
  ocupado: boolean;
  fechar: () => void;
  abrir: AbrirSecao;
}) {
  const [mensagem, definirMensagem] = usarEstado('');
  const contatos = dados.contatos.filter(
    (contato) => !contato.arquivado_em || contato.id === negociacao?.contato_id,
  );
  if (!contatos.length)
    return (
      <div className="crm-caixa">
        <EstadoVazio
          titulo="Cadastre um contato primeiro"
          descricao="Toda negociação precisa de uma ficha de contato."
        />
        <button type="button" className="crm-ligacao" onClick={() => abrir('contatos')}>
          Abrir contatos
        </button>
      </div>
    );
  return (
    <FormularioComercial
      titulo={negociacao ? 'Editar negociação' : 'Abrir negociação'}
      ocupado={ocupado}
      fechar={fechar}
      mensagem={mensagem}
      onSubmit={async (evento) => {
        evento.preventDefault();
        const campos = new FormData(evento.currentTarget);
        const valor = valorDigitado(campos.get('valor'));
        if (!Number.isSafeInteger(valor) || valor < 0 || valor > 999_999_999) {
          definirMensagem('Informe um valor positivo ou zero, com até duas casas decimais.');
          return;
        }
        definirMensagem('');
        await enviar({
          acao: 'salvar_negociacao',
          id: negociacao?.id,
          contato_id: negociacao?.contato_id ?? textoDoCampo(campos, 'contato'),
          titulo: textoDoCampo(campos, 'titulo'),
          valor_centavos: valor,
          proximo_passo: textoDoCampo(campos, 'proximo-passo'),
        });
      }}
    >
      <label>
        Contato{' '}
        <select
          name="contato"
          required
          defaultValue={negociacao?.contato_id ?? contatoInicial ?? ''}
          disabled={Boolean(negociacao)}
        >
          <option value="">Selecione</option>
          {contatos.map((contato) => (
            <option key={contato.id} value={contato.id}>
              {contato.nome}
            </option>
          ))}
        </select>
      </label>
      <label>
        Título <input name="titulo" required maxLength={140} defaultValue={negociacao?.titulo} />
      </label>
      <label>
        Valor (R$){' '}
        <input
          name="valor"
          inputMode="decimal"
          required
          defaultValue={
            negociacao ? (negociacao.valor_centavos / 100).toFixed(2).replace('.', ',') : '0,00'
          }
        />
      </label>
      <label>
        Próximo passo{' '}
        <input name="proximo-passo" maxLength={300} defaultValue={negociacao?.proximo_passo} />
      </label>
    </FormularioComercial>
  );
}

function DetalhesNegociacao({
  etapaInicial,
  fechar,
  negociacao,
  dados,
  ocupado,
  enviar,
  abrir,
  editar,
}: {
  etapaInicial?: string;
  fechar: () => void;
  negociacao: Negociacao;
  dados: DadosComerciais;
  ocupado: boolean;
  enviar: EnviarOperacao;
  abrir: AbrirSecao;
  editar: () => void;
}) {
  const [destino, definirDestino] = usarEstado(etapaInicial ?? negociacao.etapa_id);
  const painel = usarReferencia<HTMLDialogElement>(null);
  const [falhou, informarFalha] = usarEstado(false);
  usarEfeito(() => {
    painel.current?.showModal();
  }, []);
  const [motivo, definirMotivo] = usarEstado(negociacao.motivo_perda);
  const contato = dados.contatos.find((item) => item.id === negociacao.contato_id);
  const etapa = dados.etapas.find((item) => item.id === destino);

  return (
    <dialog
      className="crm-detalhes crm-cartao-negociacao"
      ref={painel}
      aria-label={negociacao.titulo}
      onCancel={fechar}
    >
      <div className="crm-caixa-cabecalho">
        {' '}
        <span>Detalhes da negociação</span>
        <button aria-label="Fechar detalhes" onClick={fechar}>
          <Fechar size={18} />
        </button>
      </div>
      <h3>{negociacao.titulo}</h3>
      <button
        type="button"
        className="crm-ligacao"
        onClick={() => abrir('contatos', { acao: 'contato', contatoId: negociacao.contato_id })}
      >
        {contato?.nome}
      </button>
      <strong className="crm-valor">{formatarValor(negociacao.valor_centavos)}</strong>
      {negociacao.proximo_passo && <p>{negociacao.proximo_passo}</p>}
      <form
        onSubmit={async (evento) => {
          evento.preventDefault();
          const salvo = await enviar({
            acao: 'mover_negociacao',
            id: negociacao.id,
            etapa_id: destino,
            motivo_perda: motivo,
          });
          if (!salvo) informarFalha(true);
        }}
      >
        <label>
          Etapa{' '}
          <select value={destino} onChange={(evento) => definirDestino(evento.target.value)}>
            {etapasOrdenadas(dados.etapas).map((item) => (
              <option value={item.id} key={item.id}>
                {item.nome}
              </option>
            ))}
          </select>
        </label>
        {etapa?.situacao === 'perdida' && (
          <label>
            Motivo da perda{' '}
            <input
              value={motivo}
              onChange={(evento) => definirMotivo(evento.target.value)}
              maxLength={250}
              placeholder="Opcional"
            />
          </label>
        )}
        <button
          type="submit"
          className="crm-botao-secundario"
          disabled={
            ocupado || (destino === negociacao.etapa_id && motivo === negociacao.motivo_perda)
          }
        >
          Salvar etapa
        </button>
        {falhou && <p role="alert">Não foi possível salvar a etapa. Confira o aviso no funil.</p>}
      </form>
      <div className="crm-acoes">
        <button
          type="button"
          className="crm-ligacao"
          onClick={() => abrir('orcamentos', { acao: 'orcamento', negociacaoId: negociacao.id })}
        >
          Novo orçamento
        </button>
        <button type="button" className="crm-ligacao" onClick={editar}>
          Editar
        </button>
        <button
          type="button"
          className="crm-ligacao"
          onClick={() =>
            abrir('agenda', {
              acao: 'tarefa',
              contatoId: negociacao.contato_id,
              negociacaoId: negociacao.id,
            })
          }
        >
          Agendar retorno
        </button>
      </div>
    </dialog>
  );
}
