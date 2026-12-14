import { useEffect as usarEfeito, useRef as usarReferencia, useState as usarEstado } from 'react';
import {
  formatarData,
  formatarValor,
  tarefasOrdenadas,
  telefoneParaWhatsApp,
} from '../indicadores';
import type { Contato, DadosComerciais } from '../modelo';
import type { AbrirSecao } from '../navegacao';
import type { EnviarOperacao } from './controles';
import { HistoricoContato } from './historico-contato';
import { RegistrarContatoERetorno } from './registrar-contato-e-retorno';

export function FichaContato({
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
  const [registrandoContato, definirRegistroDeContato] = usarEstado(false);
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
      <AcoesDaFicha
        contato={contato}
        abrir={abrir}
        enviar={enviar}
        ocupado={ocupado}
        editar={editar}
        registrarContato={() => definirRegistroDeContato(true)}
      />
      {registrandoContato && !contato.arquivado_em && (
        <RegistrarContatoERetorno
          contatoId={contato.id}
          enviar={enviar}
          ocupado={ocupado}
          fechar={() => definirRegistroDeContato(false)}
        />
      )}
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
      <HistoricoContato
        contato={contato}
        anotacoes={dados.anotacoes}
        negociacoes={negociacoes}
        tarefas={tarefas}
        enviar={enviar}
        ocupado={ocupado}
      />
    </article>
  );
}

function AcoesDaFicha({
  contato,
  abrir,
  enviar,
  ocupado,
  editar,
  registrarContato,
}: {
  contato: Contato;
  abrir: AbrirSecao;
  enviar: EnviarOperacao;
  ocupado: boolean;
  editar: () => void;
  registrarContato: () => void;
}) {
  return (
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
          <button type="button" className="crm-botao-secundario" onClick={registrarContato}>
            Registrar contato e retorno
          </button>
        </>
      )}
    </div>
  );
}
