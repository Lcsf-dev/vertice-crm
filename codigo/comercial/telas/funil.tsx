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
  const [mostrarEncerradas, definirMostrarEncerradas] = usarEstado(true);

  return (
    <>
      <CabecalhoDeSecao
        titulo="Funil de vendas"
        descricao="Acompanhe cada negociação e mova os cartões pelo seletor de etapa."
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
      <div className="crm-quadro" aria-label="Quadro de negociações">
        {etapas
          .filter((etapa) => mostrarEncerradas || etapa.situacao === 'aberta')
          .map((etapa) => {
            const negociacoes = dados.negociacoes.filter(
              (negociacao) => negociacao.etapa_id === etapa.id,
            );
            return (
              <section
                className={'crm-coluna crm-coluna--' + etapa.situacao}
                key={etapa.id}
                aria-label={etapa.nome}
              >
                <div className="crm-coluna-cabecalho">
                  <h2>{etapa.nome}</h2>
                  <span aria-label={negociacoes.length + ' negociações'}>{negociacoes.length}</span>
                </div>
                <p className="crm-coluna-total">{formatarValor(somarNegociacoes(negociacoes))}</p>
                {negociacoes.length ? (
                  negociacoes.map((negociacao) => (
                    <CartaoNegociacao
                      key={negociacao.id}
                      negociacao={negociacao}
                      dados={dados}
                      ocupado={ocupado}
                      enviar={enviar}
                      abrir={abrir}
                      editar={() => definirFormulario(negociacao)}
                    />
                  ))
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

function CartaoNegociacao({
  negociacao,
  dados,
  ocupado,
  enviar,
  abrir,
  editar,
}: {
  negociacao: Negociacao;
  dados: DadosComerciais;
  ocupado: boolean;
  enviar: EnviarOperacao;
  abrir: AbrirSecao;
  editar: () => void;
}) {
  const [destino, definirDestino] = usarEstado(negociacao.etapa_id);
  const [motivo, definirMotivo] = usarEstado(negociacao.motivo_perda);
  const contato = dados.contatos.find((item) => item.id === negociacao.contato_id);
  const etapa = dados.etapas.find((item) => item.id === destino);

  return (
    <article className="crm-cartao-negociacao" aria-label={negociacao.titulo}>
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
          await enviar({
            acao: 'mover_negociacao',
            id: negociacao.id,
            etapa_id: destino,
            motivo_perda: motivo,
          });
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
    </article>
  );
}
