import { Plus as Adicionar, Search as Procurar, UserRound as Pessoa } from 'lucide-react';
import { useEffect as usarEfeito, useRef as usarReferencia, useState as usarEstado } from 'react';
import { Botao } from '../../componentes/botao';
import {
  formatarData,
  formatarValor,
  tarefasOrdenadas,
  telefoneParaWhatsApp,
} from '../indicadores';
import type { Contato, DadosComerciais } from '../modelo';
import type { AbrirSecao, AtalhoComercial } from '../navegacao';
import { CabecalhoDeSecao, EstadoVazio, FormularioComercial, textoDoCampo } from './controles';
import type { EnviarOperacao } from './controles';

interface PropriedadesContatos {
  dados: DadosComerciais;
  enviar: EnviarOperacao;
  abrir: AbrirSecao;
  ocupado: boolean;
  demonstracao: boolean;
  atalho?: AtalhoComercial;
}

type FiltroContatos = 'ativos' | 'interessados' | 'clientes' | 'arquivados';

export function Contatos({
  dados,
  enviar,
  abrir,
  ocupado,
  demonstracao,
  atalho,
}: PropriedadesContatos) {
  const [busca, definirBusca] = usarEstado('');
  const [filtro, definirFiltro] = usarEstado<FiltroContatos>('ativos');
  const [selecionado, definirSelecionado] = usarEstado(atalho?.contatoId);
  const [formulario, definirFormulario] = usarEstado<'novo' | 'editar'>();
  const contato = dados.contatos.find((item) => item.id === selecionado);
  const termo = normalizarBusca(busca.trim());
  const lista = dados.contatos
    .filter((item) => {
      const situacao = filtro === 'arquivados' ? Boolean(item.arquivado_em) : !item.arquivado_em;
      const tipo =
        (filtro !== 'interessados' || item.tipo === 'interessado') &&
        (filtro !== 'clientes' || item.tipo === 'cliente');
      const texto = [item.nome, item.empresa, item.email, item.telefone, item.origem].join(' ');
      return situacao && tipo && normalizarBusca(texto).includes(termo);
    })
    .sort((primeiro, segundo) => primeiro.nome.localeCompare(segundo.nome, 'pt-BR'));

  return (
    <>
      <CabecalhoDeSecao
        titulo="Contatos"
        descricao="Gerencie interessados, clientes e o histórico de cada ficha."
        acao={
          <Botao type="button" onClick={() => definirFormulario('novo')}>
            <Adicionar size={17} aria-hidden="true" /> Novo contato
          </Botao>
        }
      />
      {formulario && (
        <EditarContato
          contato={formulario === 'editar' ? contato : undefined}
          enviar={async (operacao) => {
            const salvo = await enviar(operacao);
            if (salvo) definirFormulario(undefined);
            return salvo;
          }}
          ocupado={ocupado}
          fechar={() => definirFormulario(undefined)}
        />
      )}

      <div className={contato ? 'crm-listagem crm-listagem--ficha' : 'crm-listagem'}>
        <section className="crm-caixa" aria-label="Lista de contatos">
          <div className="crm-filtros">
            <label className="crm-busca">
              <Procurar size={17} aria-hidden="true" />
              <span className="sr-only">Buscar contato</span>
              <input
                value={busca}
                onChange={(evento) => definirBusca(evento.target.value)}
                placeholder="Buscar nome, empresa, e-mail ou telefone"
              />
            </label>
            <label className="sr-only" htmlFor="filtro-contatos">
              Filtrar contatos
            </label>
            <select
              id="filtro-contatos"
              value={filtro}
              onChange={(evento) => definirFiltro(evento.target.value as FiltroContatos)}
            >
              <option value="ativos">Todos os ativos</option>
              <option value="interessados">Interessados</option>
              <option value="clientes">Clientes</option>
              <option value="arquivados">Arquivados</option>
            </select>
          </div>
          {lista.length === 0 ? (
            <EstadoVazio
              titulo="Nenhum contato encontrado"
              descricao="Mude os filtros ou cadastre um novo contato."
            />
          ) : (
            <ul className="crm-lista crm-lista-contatos">
              {lista.map((item) => (
                <li key={item.id}>
                  <button
                    type="button"
                    className="crm-linha-contato"
                    aria-pressed={item.id === selecionado}
                    onClick={() => {
                      definirSelecionado(item.id);
                      definirFormulario(undefined);
                    }}
                  >
                    <span className="crm-realce" aria-hidden="true">
                      <Pessoa size={16} />
                    </span>
                    <span>
                      <strong>{item.nome}</strong>
                      <small>
                        {item.empresa || item.email || item.origem || 'Sem empresa informada'}
                      </small>
                    </span>
                    <span
                      className={
                        item.tipo === 'cliente'
                          ? 'crm-marcador crm-marcador--ganha'
                          : 'crm-marcador'
                      }
                    >
                      {item.tipo === 'cliente' ? 'Cliente' : 'Interessado'}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
        {contato && (
          <FichaContato
            key={contato.id}
            contato={contato}
            dados={dados}
            abrir={abrir}
            enviar={enviar}
            demonstracao={demonstracao}
            ocupado={ocupado}
            editar={() => definirFormulario('editar')}
            fechar={() => definirSelecionado(undefined)}
          />
        )}
      </div>
    </>
  );
}

function normalizarBusca(valor: string) {
  return valor
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase();
}

function EditarContato({
  contato,
  enviar,
  ocupado,
  fechar,
}: {
  contato?: Contato;
  enviar: EnviarOperacao;
  ocupado: boolean;
  fechar: () => void;
}) {
  return (
    <FormularioComercial
      titulo={contato ? 'Editar contato' : 'Cadastrar contato'}
      fechar={fechar}
      ocupado={ocupado}
      onSubmit={async (evento) => {
        evento.preventDefault();
        const campos = new FormData(evento.currentTarget);
        await enviar({
          acao: 'salvar_contato',
          id: contato?.id,
          nome: textoDoCampo(campos, 'nome'),
          empresa: textoDoCampo(campos, 'empresa'),
          telefone: textoDoCampo(campos, 'telefone'),
          email: textoDoCampo(campos, 'email'),
          origem: textoDoCampo(campos, 'origem'),
          tipo: textoDoCampo(campos, 'tipo') === 'cliente' ? 'cliente' : 'interessado',
        });
      }}
    >
      <label>
        Nome <input name="nome" defaultValue={contato?.nome} required maxLength={120} />
      </label>
      <label>
        Empresa <input name="empresa" defaultValue={contato?.empresa} maxLength={120} />
      </label>
      <label>
        Telefone{' '}
        <input name="telefone" type="tel" defaultValue={contato?.telefone} maxLength={32} />
      </label>
      <label>
        E-mail <input name="email" type="email" defaultValue={contato?.email} maxLength={254} />
      </label>
      <label>
        Origem{' '}
        <input
          name="origem"
          defaultValue={contato?.origem}
          placeholder="Ex.: indicação"
          maxLength={80}
        />
      </label>
      <label>
        Tipo{' '}
        <select name="tipo" defaultValue={contato?.tipo ?? 'interessado'}>
          <option value="interessado">Interessado</option>
          <option value="cliente">Cliente</option>
        </select>
      </label>
    </FormularioComercial>
  );
}

function FichaContato({
  contato,
  dados,
  abrir,
  enviar,
  demonstracao,
  ocupado,
  editar,
  fechar,
}: {
  contato: Contato;
  dados: DadosComerciais;
  abrir: AbrirSecao;
  enviar: EnviarOperacao;
  demonstracao: boolean;
  ocupado: boolean;
  editar: () => void;
  fechar: () => void;
}) {
  const [mensagem, definirMensagem] = usarEstado('');
  const tituloFicha = usarReferencia<HTMLHeadingElement>(null);
  usarEfeito(() => {
    tituloFicha.current?.focus();
  }, []);
  const negociacoes = dados.negociacoes.filter(
    (negociacao) => negociacao.contato_id === contato.id,
  );
  const tarefas = tarefasOrdenadas(
    dados.tarefas.filter((tarefa) => tarefa.contato_id === contato.id),
  );
  const proximas = tarefas.filter((tarefa) => !tarefa.concluida_em);
  const telefone = demonstracao ? null : telefoneParaWhatsApp(contato.telefone);
  const historico = [
    { id: 'cadastro', data: contato.criado_em, texto: 'Ficha cadastrada' },
    ...dados.anotacoes
      .filter((anotacao) => anotacao.contato_id === contato.id)
      .map((anotacao) => ({
        id: anotacao.id,
        data: anotacao.criada_em,
        texto: anotacao.texto,
        autor: anotacao.autor,
      })),
    ...negociacoes.flatMap((negociacao) => [
      {
        id: negociacao.id,
        data: negociacao.criada_em,
        texto: 'Negociação aberta: ' + negociacao.titulo,
      },
      ...(negociacao.encerrada_em
        ? [
            {
              id: negociacao.id + '-encerrada',
              data: negociacao.encerrada_em,
              texto: 'Negociação encerrada: ' + negociacao.titulo,
            },
          ]
        : []),
    ]),
    ...tarefas.flatMap((tarefa) =>
      tarefa.concluida_em
        ? [
            {
              id: tarefa.id,
              data: tarefa.concluida_em,
              texto: 'Tarefa concluída: ' + tarefa.titulo,
            },
          ]
        : [],
    ),
  ].sort((primeiro, segundo) => segundo.data.localeCompare(primeiro.data));

  return (
    <article className="crm-caixa crm-ficha" aria-label={'Ficha de ' + contato.nome}>
      <div className="crm-caixa-cabecalho">
        <div>
          <h2 ref={tituloFicha} tabIndex={-1}>
            {contato.nome}
          </h2>
          <p>{contato.empresa || (contato.tipo === 'cliente' ? 'Cliente' : 'Interessado')}</p>
        </div>
        <button type="button" className="crm-ligacao" onClick={fechar}>
          Fechar ficha
        </button>
      </div>
      <dl className="crm-ficha-dados">
        <div>
          <dt>E-mail</dt>
          <dd>{contato.email || '—'}</dd>
        </div>
        <div>
          <dt>Telefone</dt>
          <dd>{contato.telefone || '—'}</dd>
        </div>
        <div>
          <dt>Origem</dt>
          <dd>{contato.origem || '—'}</dd>
        </div>
        <div>
          <dt>Tipo</dt>
          <dd>{contato.tipo === 'cliente' ? 'Cliente' : 'Interessado'}</dd>
        </div>
      </dl>
      <div className="crm-acoes">
        <button type="button" className="crm-botao-secundario" onClick={editar}>
          Editar contato
        </button>
        <button
          type="button"
          className="crm-botao-secundario"
          disabled={ocupado}
          onClick={() =>
            void enviar({
              acao: 'arquivar_contato',
              id: contato.id,
              arquivar: !contato.arquivado_em,
            })
          }
        >
          {contato.arquivado_em ? 'Restaurar contato' : 'Arquivar contato'}
        </button>
        {!contato.arquivado_em && (
          <>
            <button
              type="button"
              className="crm-botao-secundario"
              onClick={() => abrir('funil', { acao: 'negociacao', contatoId: contato.id })}
            >
              Nova negociação
            </button>
            <button
              type="button"
              className="crm-botao-secundario"
              onClick={() => abrir('agenda', { acao: 'tarefa', contatoId: contato.id })}
            >
              Agendar retorno
            </button>
          </>
        )}
      </div>
      {telefone && (
        <div className="crm-whatsapp">
          <label>
            Mensagem opcional{' '}
            <input
              value={mensagem}
              onChange={(evento) => definirMensagem(evento.target.value)}
              maxLength={500}
            />
          </label>
          <a
            className="crm-ligacao"
            target="_blank"
            rel="noopener noreferrer"
            href={
              'https://wa.me/' +
              telefone +
              (mensagem.trim() ? '?text=' + encodeURIComponent(mensagem.trim()) : '')
            }
          >
            Conversar no WhatsApp
          </a>
        </div>
      )}
      <section className="crm-ficha-secao">
        <h3>Negociações</h3>
        {negociacoes.length ? (
          <ul className="crm-lista">
            {negociacoes.map((negociacao) => (
              <li key={negociacao.id}>
                <div>
                  <strong>{negociacao.titulo}</strong>
                  <span>
                    {dados.etapas.find((etapa) => etapa.id === negociacao.etapa_id)?.nome}
                  </span>
                </div>
                <strong className="crm-valor">{formatarValor(negociacao.valor_centavos)}</strong>
              </li>
            ))}
          </ul>
        ) : (
          <p>Nenhuma negociação vinculada.</p>
        )}
      </section>
      <section className="crm-ficha-secao">
        <h3>Próximos retornos</h3>
        {proximas.length ? (
          <ul className="crm-lista">
            {proximas.map((tarefa) => (
              <li key={tarefa.id}>
                <div>
                  <strong>{tarefa.titulo}</strong>
                  <span>{formatarData(tarefa.vencimento_em)}</span>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <p>Nenhum retorno pendente.</p>
        )}
      </section>
      <section className="crm-ficha-secao">
        <h3>Histórico e anotações</h3>
        <form
          className="crm-anotacao"
          onSubmit={async (evento) => {
            evento.preventDefault();
            const formulario = evento.currentTarget;
            const campos = new FormData(formulario);
            if (
              await enviar({
                acao: 'anotar',
                contato_id: contato.id,
                texto: textoDoCampo(campos, 'texto'),
              })
            )
              formulario.reset();
          }}
        >
          <label>
            Nova anotação <textarea name="texto" required maxLength={2000} rows={3} />
          </label>
          <button type="submit" className="crm-botao-secundario" disabled={ocupado}>
            Adicionar anotação
          </button>
        </form>
        <ol className="crm-lista crm-historico">
          {historico.map((item) => (
            <li key={item.id}>
              <div>
                <strong>{item.texto}</strong>
                <span>
                  {formatarData(item.data)}
                  {'autor' in item ? ' · ' + item.autor : ''}
                </span>
              </div>
            </li>
          ))}
        </ol>
      </section>
    </article>
  );
}
