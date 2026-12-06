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
const grupos = [
  { chave: 'hoje', titulo: 'Hoje' },
  { chave: 'proximas', titulo: 'Próximos' },
  { chave: 'atrasadas', titulo: 'Atrasados' },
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
  const agora = new Date();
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
      <div className="crm-agenda-grade">
        {grupos.map(({ chave, titulo }) => {
          const tarefas = tarefasOrdenadas(
            dados.tarefas.filter((tarefa) => classificarTarefa(tarefa, agora) === chave),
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
                  {tarefas.map((tarefa) => (
                    <li key={tarefa.id}>
                      <div>
                        <strong>{tarefa.titulo}</strong>
                        <span>
                          {tipos[tarefa.tipo]} · {formatarData(tarefa.vencimento_em)}
                        </span>
                        <button
                          type="button"
                          className="crm-ligacao"
                          onClick={() =>
                            abrir('contatos', { acao: 'contato', contatoId: tarefa.contato_id })
                          }
                        >
                          {dados.contatos.find((contato) => contato.id === tarefa.contato_id)?.nome}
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
                            onClick={() => void enviar({ acao: 'concluir_tarefa', id: tarefa.id })}
                          >
                            Concluir
                          </button>
                        </div>
                      )}
                    </li>
                  ))}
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
  tarefa,
  dados,
  atalho,
  enviar,
  ocupado,
  fechar,
  abrir,
}: {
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
