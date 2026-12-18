import { Avatar } from './navegacao';
import { tarefasOrdenadas, formatarData } from '../indicadores';
import { Plus as Adicionar, Search as Procurar, ChevronRight as Ver } from 'lucide-react';
import { useState as usarEstado } from 'react';
import { Botao } from '../../componentes/botao';
import type { Contato, DadosComerciais } from '../modelo';
import type { AbrirSecao, AtalhoComercial } from '../navegacao';
import { CabecalhoDeSecao, EstadoVazio, FormularioComercial, textoDoCampo } from './controles';
import type { EnviarOperacao } from './controles';
import { FichaContato } from './ficha-contato';
import { ImportarContatos } from './importar-contatos';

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
  const [formulario, definirFormulario] = usarEstado<'novo' | 'editar' | 'importar' | undefined>(
    atalho?.acao === 'contato' && !atalho.contatoId ? 'novo' : undefined,
  );
  // A primeira tarefa pendente de cada pessoa é a próxima ação comercial.
  const retornos = new Map<string, string>();
  for (const tarefa of tarefasOrdenadas(dados.tarefas)) {
    if (!tarefa.concluida_em && !retornos.has(tarefa.contato_id))
      retornos.set(tarefa.contato_id, tarefa.vencimento_em);
  }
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
          <div className="crm-acoes">
            <Botao type="button" onClick={() => definirFormulario('novo')}>
              <Adicionar size={17} aria-hidden="true" /> Novo contato
            </Botao>
            <button
              type="button"
              className="crm-botao-secundario"
              onClick={() => definirFormulario('importar')}
            >
              Importar CSV
            </button>
          </div>
        }
      />
      {formulario === 'importar' && (
        <ImportarContatos
          contatos={dados.contatos}
          enviar={enviar}
          ocupado={ocupado}
          fechar={() => definirFormulario(undefined)}
        />
      )}
      {(formulario === 'novo' || formulario === 'editar') && (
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
                placeholder={
                  contato ? 'Buscar contato' : 'Buscar nome, empresa, e-mail ou telefone'
                }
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
            <>
              <div className="crm-cabecalho-lista" aria-hidden="true">
                <span>Contato</span>
                <span>Empresa</span>
                <span>Situação</span>
                <span>Próximo retorno</span>
                <span />
              </div>
              <ul className="crm-lista crm-lista-contatos">
                {lista.map((item) => {
                  const retorno = retornos.get(item.id);
                  const atrasado = retorno && new Date(retorno) < new Date();
                  return (
                    <li key={item.id}>
                      <button
                        type="button"
                        id={'contato-' + item.id}
                        className="crm-linha-contato"
                        aria-pressed={item.id === selecionado}
                        onClick={() => {
                          definirSelecionado(item.id);
                          definirFormulario(undefined);
                        }}
                      >
                        <span className="crm-pessoa">
                          <Avatar nome={item.nome} />
                          <span>
                            <strong>{item.nome}</strong>
                            <small>{item.empresa || item.email || item.origem}</small>
                          </span>
                        </span>
                        <span className="crm-empresa">{item.empresa || '—'}</span>
                        <span
                          className={
                            item.tipo === 'cliente'
                              ? 'crm-marcador crm-marcador--ganha'
                              : 'crm-marcador'
                          }
                        >
                          {item.tipo === 'cliente' ? 'Cliente' : 'Interessado'}
                        </span>
                        <span className={'crm-data-retorno ' + (atrasado ? 'crm-atrasado' : '')}>
                          {retorno ? (atrasado ? 'Atrasado · ' : '') + formatarData(retorno) : '—'}
                        </span>
                        <Ver size={16} aria-hidden="true" />
                      </button>
                    </li>
                  );
                })}
              </ul>
            </>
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
            fechar={() => {
              definirSelecionado(undefined);
              definirFormulario(undefined);
              requestAnimationFrame(() =>
                document.getElementById('contato-' + contato.id)?.focus(),
              );
            }}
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
