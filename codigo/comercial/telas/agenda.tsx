import { Calendario } from './calendario';
import type { ModoAgenda } from './calendario';
import {
  Phone as Ligacao,
  CalendarDays as Compromisso,
  RotateCcw as Retorno,
  Check as Concluir,
} from 'lucide-react';
import { Plus as Adicionar } from 'lucide-react';
import { useState as usarEstado } from 'react';
import { Botao } from '../../componentes/botao';
import {
  classificarTarefa,
  dataDigitada,
  dataParaFormulario,
  formatarData,
  tarefasOrdenadas,
} from '../indicadores';
import type { DadosComerciais, Tarefa } from '../modelo';
import type { AbrirSecao, AtalhoComercial } from '../navegacao';
import { CabecalhoDeSecao, EstadoVazio, FormularioComercial, textoDoCampo } from './controles';
import type { EnviarOperacao } from './controles';

const tipos = { retorno: 'Retorno', ligacao: 'Ligação', compromisso: 'Compromisso' };
const icones = { ligacao: Ligacao, compromisso: Compromisso, retorno: Retorno };
const grupos = [
  { chave: 'atrasadas', titulo: 'Atrasados' },
  { chave: 'hoje', titulo: 'Hoje' },
  { chave: 'proximas', titulo: 'Próximos' },
  { chave: 'concluidas', titulo: 'Concluídos' },
] as const;

export function Agenda({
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
  const [formulario, definirFormulario] = usarEstado<'novo' | Tarefa | undefined>(
    atalho?.acao === 'tarefa' ? 'novo' : undefined,
  );
  const [modo, alterarModo] = usarEstado<ModoAgenda>('Lista');
  const [dia, escolherDia] = usarEstado(new Date());
  const agora = new Date();
  const exibidos =
    modo === 'Lista'
      ? grupos
      : [
          {
            chave: 'dia',
            titulo: dia.toLocaleDateString('pt-BR', {
              weekday: 'long',
              day: 'numeric',
              month: 'long',
            }),
          },
        ];
  return (
    <>
      <CabecalhoDeSecao
        titulo="Tarefas e agenda"
        descricao="Organize retornos, ligações e compromissos comerciais."
        acao={
          <Botao type="button" onClick={() => definirFormulario('novo')}>
            <Adicionar size={17} aria-hidden="true" /> Agendar tarefa
          </Botao>
        }
      />
      {formulario && (
        <EditarTarefa
          key={formulario === 'novo' ? 'nova' : formulario.id}
          diaInicial={modo === 'Lista' ? undefined : dia}
          tarefa={formulario === 'novo' ? undefined : formulario}
          dados={dados}
          atalho={atalho}
          enviar={async (operacao) => {
            const salvo = await enviar(operacao);
            if (salvo) definirFormulario(undefined);
            return salvo;
          }}
          fechar={() => definirFormulario(undefined)}
          abrir={abrir}
          ocupado={ocupado}
        />
      )}
      <div className="crm-abas">
        {(['Lista', 'Semana', 'Mês'] as const).map((opcao) => (
          <button key={opcao} aria-pressed={modo === opcao} onClick={() => alterarModo(opcao)}>
            {opcao}
          </button>
        ))}
      </div>
      {modo !== 'Lista' && (
        <Calendario modo={modo} dia={dia} escolher={escolherDia} tarefas={dados.tarefas} />
      )}
      <div className={modo === 'Lista' ? 'crm-agenda-grade' : ''}>
        {exibidos.map(({ chave, titulo }) => {
          const tarefas = tarefasOrdenadas(
            dados.tarefas.filter((tarefa) =>
              chave === 'dia'
                ? new Date(tarefa.vencimento_em).toDateString() === dia.toDateString()
                : classificarTarefa(tarefa, agora) === chave,
            ),
          );
          return (
            <section className="crm-caixa" key={chave} aria-label={titulo}>
              <div className="crm-caixa-cabecalho">
                <h2>{titulo}</h2>
                <span
                  className={
                    chave === 'atrasadas' && tarefas.length
                      ? 'crm-marcador crm-marcador--atraso'
                      : 'crm-marcador'
                  }
                >
                  {tarefas.length}
                </span>
              </div>
              {tarefas.length ? (
                <ul className="crm-lista crm-lista-tarefas">
                  {tarefas.map((tarefa) => {
                    const Icone = icones[tarefa.tipo];
                    const estado = classificarTarefa(tarefa, agora);
                    return (
                      <li key={tarefa.id} tabIndex={-1} id={'agenda-' + tarefa.id}>
                        <div>
                          <strong>
                            <Icone size={15} /> {tarefa.titulo}
                          </strong>
                          <span>
                            <b className={estado === 'atrasadas' ? 'crm-atrasado' : ''}>
                              {formatarData(tarefa.vencimento_em)}
                            </b>{' '}
                            · {tipos[tarefa.tipo]}
                            {modo !== 'Lista' && estado === 'concluidas' ? ' · Concluída' : ''}
                            {modo !== 'Lista' && estado === 'atrasadas' ? ' · Atrasada' : ''}
                          </span>
                          <button
                            type="button"
                            className="crm-ligacao"
                            onClick={() =>
                              abrir('contatos', { acao: 'contato', contatoId: tarefa.contato_id })
                            }
                          >
                            {
                              dados.contatos.find((contato) => contato.id === tarefa.contato_id)
                                ?.nome
                            }
                          </button>
                          {tarefa.negociacao_id && (
                            <span>
                              {
                                dados.negociacoes.find(
                                  (negociacao) => negociacao.id === tarefa.negociacao_id,
                                )?.titulo
                              }
                            </span>
                          )}
                        </div>
                        {!tarefa.concluida_em && (
                          <div className="crm-acoes">
                            <button
                              type="button"
                              className="crm-botao-secundario"
                              disabled={ocupado}
                              onClick={() => definirFormulario(tarefa)}
                            >
                              Reagendar
                            </button>
                            <button
                              type="button"
                              className="crm-botao-secundario"
                              disabled={ocupado}
                              onClick={() =>
                                void enviar({ acao: 'concluir_tarefa', id: tarefa.id })
                              }
                            >
                              <Concluir size={15} /> Concluir
                            </button>
                          </div>
                        )}
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <EstadoVazio titulo="Nenhuma tarefa neste grupo." />
              )}
            </section>
          );
        })}
      </div>
    </>
  );
}

function EditarTarefa({
  diaInicial,
  tarefa,
  dados,
  atalho,
  enviar,
  ocupado,
  fechar,
  abrir,
}: {
  diaInicial?: Date;
  tarefa?: Tarefa;
  dados: DadosComerciais;
  atalho?: AtalhoComercial;
  enviar: EnviarOperacao;
  ocupado: boolean;
  fechar: () => void;
  abrir: AbrirSecao;
}) {
  const [contatoId, definirContatoId] = usarEstado(atalho?.contatoId ?? '');
  const [mensagem, definirMensagem] = usarEstado('');
  const contatos = dados.contatos.filter(
    (contato) => !contato.arquivado_em || contato.id === atalho?.contatoId,
  );
  const negociacoes = dados.negociacoes.filter((negociacao) => negociacao.contato_id === contatoId);
  const vencimento = tarefa
    ? new Date(tarefa.vencimento_em)
    : new Date(Date.now() + 60 * 60 * 1000);
  if (!tarefa && diaInicial && diaInicial.toDateString() !== new Date().toDateString()) {
    vencimento.setFullYear(diaInicial.getFullYear(), diaInicial.getMonth(), diaInicial.getDate());
    vencimento.setHours(9, 0, 0, 0);
  }
  if (!tarefa && !contatos.length)
    return (
      <div className="crm-caixa">
        <EstadoVazio
          titulo="Cadastre um contato primeiro"
          descricao="Vincule o retorno a uma ficha ou negociação."
        />
        <button type="button" className="crm-ligacao" onClick={() => abrir('contatos')}>
          Abrir contatos
        </button>
      </div>
    );

  return (
    <FormularioComercial
      titulo={tarefa ? 'Reagendar tarefa' : 'Agendar retorno ou compromisso'}
      ocupado={ocupado}
      fechar={fechar}
      mensagem={mensagem}
      onSubmit={async (evento) => {
        evento.preventDefault();
        const campos = new FormData(evento.currentTarget);
        const quando = dataDigitada(campos.get('vencimento'));
        if (!quando) {
          definirMensagem('Informe a data e a hora do compromisso.');
          return;
        }
        definirMensagem('');
        if (tarefa) {
          await enviar({ acao: 'reagendar', id: tarefa.id, vencimento_em: quando });
          return;
        }
        const tipo = textoDoCampo(campos, 'tipo');
        await enviar({
          acao: 'agendar',
          titulo: textoDoCampo(campos, 'titulo'),
          contato_id: contatoId,
          negociacao_id: textoDoCampo(campos, 'negociacao') || null,
          tipo: tipo === 'ligacao' || tipo === 'compromisso' ? tipo : 'retorno',
          vencimento_em: quando,
        });
      }}
    >
      {!tarefa && (
        <>
          <label>
            Título{' '}
            <input
              name="titulo"
              required
              maxLength={140}
              defaultValue={atalho?.negociacaoId ? 'Retorno da negociação' : ''}
            />
          </label>
          <label>
            Tipo{' '}
            <select name="tipo">
              {Object.entries(tipos).map(([valor, rotulo]) => (
                <option value={valor} key={valor}>
                  {rotulo}
                </option>
              ))}
            </select>
          </label>
          <label>
            Contato{' '}
            <select
              value={contatoId}
              required
              onChange={(evento) => definirContatoId(evento.target.value)}
            >
              <option value="">Selecione</option>
              {contatos.map((contato) => (
                <option value={contato.id} key={contato.id}>
                  {contato.nome}
                </option>
              ))}
            </select>
          </label>
          <label>
            Negociação{' '}
            <select
              name="negociacao"
              key={contatoId}
              defaultValue={contatoId === atalho?.contatoId ? (atalho?.negociacaoId ?? '') : ''}
            >
              <option value="">Sem negociação</option>
              {negociacoes.map((negociacao) => (
                <option value={negociacao.id} key={negociacao.id}>
                  {negociacao.titulo}
                </option>
              ))}
            </select>
          </label>
        </>
      )}
      <label>
        Data e hora{' '}
        <input
          name="vencimento"
          type="datetime-local"
          required
          defaultValue={dataParaFormulario(vencimento)}
        />
      </label>
    </FormularioComercial>
  );
}
