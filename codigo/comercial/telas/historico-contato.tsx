import { formatarData } from '../indicadores';
import type { Anotacao, Contato, Negociacao, Tarefa } from '../modelo';
import { textoDoCampo } from './controles';
import type { EnviarOperacao } from './controles';

export function HistoricoContato({
  contato,
  anotacoes,
  negociacoes,
  tarefas,
  enviar,
  ocupado,
}: {
  contato: Contato;
  anotacoes: Anotacao[];
  negociacoes: Negociacao[];
  tarefas: Tarefa[];
  enviar: EnviarOperacao;
  ocupado: boolean;
}) {
  const historico = [
    { id: 'cadastro', data: contato.criado_em, texto: 'Ficha cadastrada' },
    ...anotacoes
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
  );
}
