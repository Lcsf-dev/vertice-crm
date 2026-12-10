import { useEffect as usarEfeito, useState as usarEstado } from 'react';
import { consultarEquipe, gerenciarEquipe } from '../../autenticacao/equipe';
import type { ComandoDaEquipe, ContaDaEquipe, ConviteDaEquipe } from '../../autenticacao/equipe';
import { Botao } from '../../componentes/botao';
import { formatarData } from '../indicadores';
import { EstadoVazio, FormularioComercial, textoDoCampo } from './controles';

type ListagemDaEquipe = { contas: ContaDaEquipe[]; convites: ConviteDaEquipe[] };

export function Equipe() {
  const [equipe, definirEquipe] = usarEstado<ListagemDaEquipe>();
  const [ocupado, definirOcupado] = usarEstado(false);
  const [formulario, definirFormulario] = usarEstado(false);
  const [link, definirLink] = usarEstado<{ endereco: string; instrucao: string }>();
  const [aviso, definirAviso] = usarEstado('');
  const [erro, definirErro] = usarEstado('');

  usarEfeito(() => {
    let ativo = true;
    void consultarEquipe()
      .then((resposta) => {
        if (!ativo) return;
        if (resposta.sucesso) definirEquipe(resposta);
        else definirErro(resposta.mensagem);
      })
      .catch(() => {
        if (ativo) definirErro('Não foi possível carregar a equipe.');
      });
    return () => {
      ativo = false;
    };
  }, []);

  async function executar(comando: ComandoDaEquipe, instrucao = '') {
    definirOcupado(true);
    definirErro('');
    definirAviso('');
    definirLink(undefined);
    try {
      const resposta = await gerenciarEquipe({ data: comando });
      if (!resposta.sucesso) {
        definirErro(resposta.mensagem);
        return false;
      }
      if (resposta.link) definirLink({ endereco: resposta.link, instrucao });
      definirAviso(resposta.link ? 'Link criado.' : 'Acesso atualizado.');
      definirFormulario(false);
      const atualizada = await consultarEquipe();
      if (atualizada.sucesso) definirEquipe(atualizada);
      else definirErro(atualizada.mensagem);
      return true;
    } catch {
      definirErro('Não foi possível concluir a operação. Atualize a página e confira o resultado.');
      return false;
    } finally {
      definirOcupado(false);
    }
  }

  async function copiarLink() {
    if (!link) return;
    try {
      await navigator.clipboard.writeText(link.endereco);
      definirAviso('Link copiado. Compartilhe em uma conversa privada.');
    } catch {
      definirAviso('Selecione e copie o link manualmente.');
    }
  }

  return (
    <section className="crm-caixa mt-4" aria-labelledby="titulo-equipe">
      <div className="crm-caixa-cabecalho">
        <h2 id="titulo-equipe">Equipe e acessos</h2>
        {equipe && (
          <Botao type="button" disabled={ocupado} onClick={() => definirFormulario(true)}>
            Convidar pessoa
          </Botao>
        )}
      </div>

      {aviso && (
        <p role="status" className="crm-aviso">
          {aviso}
        </p>
      )}
      {erro && (
        <p role="alert" className="crm-alerta">
          {erro}
        </p>
      )}

      {formulario && (
        <FormularioComercial
          titulo="Convidar para a equipe"
          ocupado={ocupado}
          fechar={() => definirFormulario(false)}
          onSubmit={async (evento) => {
            evento.preventDefault();
            const dados = new FormData(evento.currentTarget);
            await executar(
              {
                acao: 'convidar',
                nome: textoDoCampo(dados, 'nome'),
                email: textoDoCampo(dados, 'email'),
              },
              'O convite vence em 24 horas. Envie o link apenas à pessoa convidada.',
            );
          }}
        >
          <label>
            Nome <input name="nome" required minLength={2} maxLength={100} />
          </label>
          <label>
            E-mail <input name="email" type="email" required maxLength={254} />
          </label>
        </FormularioComercial>
      )}

      {link && (
        <div className="crm-caixa mb-3">
          <p>{link.instrucao}</p>
          <label className="campo">
            Link de uso único
            <input
              value={link.endereco}
              readOnly
              onFocus={(evento) => evento.currentTarget.select()}
            />
          </label>
          <button type="button" className="crm-botao-secundario" onClick={() => void copiarLink()}>
            Copiar link
          </button>
        </div>
      )}

      {!equipe && !erro && <p role="status">Carregando equipe…</p>}
      {equipe && (
        <>
          <h3>Contas cadastradas</h3>
          <ul className="crm-lista crm-lista-tarefas">
            {equipe.contas.map((conta) => {
              const administrador = conta.papel === 'administrador';
              return (
                <li key={conta.id}>
                  <div>
                    <strong>{conta.nome}</strong>
                    <span className="break-all">{conta.email}</span>
                    <small>
                      {administrador ? 'Administrador' : 'Comercial'} ·{' '}
                      {conta.acesso_revogado_em ? 'Acesso revogado' : 'Acesso ativo'}
                    </small>
                  </div>
                  {!administrador && (
                    <div className="crm-acoes">
                      {!conta.acesso_revogado_em && (
                        <button
                          type="button"
                          className="crm-botao-secundario"
                          disabled={ocupado}
                          onClick={() =>
                            void executar(
                              { acao: 'recuperar', usuarioId: conta.id },
                              'O link de recuperação vence em 1 hora. Envie-o apenas ao titular.',
                            )
                          }
                        >
                          Recuperar senha
                        </button>
                      )}
                      <button
                        type="button"
                        className="crm-botao-secundario"
                        disabled={ocupado}
                        onClick={() =>
                          void executar({
                            acao: conta.acesso_revogado_em ? 'reativar' : 'revogar',
                            usuarioId: conta.id,
                          })
                        }
                      >
                        {conta.acesso_revogado_em ? 'Reativar acesso' : 'Revogar acesso'}
                      </button>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
          <h3 className="mt-4">Convites pendentes</h3>
          {equipe.convites.length === 0 ? (
            <EstadoVazio titulo="Nenhum convite pendente" />
          ) : (
            <ul className="crm-lista crm-lista-tarefas">
              {equipe.convites.map((convite) => (
                <li key={convite.email}>
                  <div>
                    <strong>{convite.nome}</strong>
                    <span className="break-all">{convite.email}</span>
                    <small>Vence em {formatarData(new Date(convite.vence_em).toISOString())}</small>
                  </div>
                  <button
                    type="button"
                    className="crm-botao-secundario"
                    disabled={ocupado}
                    onClick={() =>
                      void executar({ acao: 'cancelar_convite', email: convite.email })
                    }
                  >
                    Cancelar convite
                  </button>
                </li>
              ))}
            </ul>
          )}
          <h3 className="mt-4">Recuperação do Administrador</h3>
          <p className="mb-2">
            Guarde um link de emergência em local seguro caso esqueça sua senha.
          </p>
          <button
            type="button"
            className="crm-botao-secundario"
            disabled={ocupado}
            onClick={() =>
              void executar(
                { acao: 'preparar_recuperacao' },
                'Guarde este link em local seguro. Ele vence em 90 dias e só pode ser usado uma vez.',
              )
            }
          >
            Gerar meu link de recuperação
          </button>
        </>
      )}
    </section>
  );
}
