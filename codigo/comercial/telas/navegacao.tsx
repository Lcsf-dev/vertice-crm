import { useEffect as usarEfeito, useRef as usarReferencia, useState as usarEstado } from 'react';
import {
  Search as Lupa,
  X as Fechar,
  Sun as Sol,
  Moon as Lua,
  Monitor,
  Plus as Adicionar,
} from 'lucide-react';
import type { DadosComerciais } from '../modelo';
import type { AbrirSecao, SecaoComercial } from '../navegacao';
import { formatarData, formatarValor } from '../indicadores';
import { Botao } from '../../componentes/botao';

export function Avatar({ nome }: { nome: string }) {
  const partes = nome.trim().split(/\s+/);
  return (
    <span className="crm-avatar" aria-hidden="true">
      {(partes[0].charAt(0) + (partes.length > 1 ? partes.at(-1)?.charAt(0) : '')).toUpperCase()}
    </span>
  );
}

export const temas = [
  { valor: 'automatico', nome: 'Automático', Icone: Monitor },
  { valor: 'claro', nome: 'Claro', Icone: Sol },
  { valor: 'escuro', nome: 'Escuro', Icone: Lua },
];

// O primeiro valor também é usado na renderização do servidor, onde não há localStorage.
export function usarPreferencia(chave: string, inicial: string) {
  const [valor, definir] = usarEstado(inicial);
  usarEfeito(() => {
    try {
      definir(localStorage.getItem(chave) ?? inicial);
    } catch {
      /* Navegação sem armazenamento. */
    }
  }, [chave, inicial]);
  function salvar(proximo: string) {
    definir(proximo);
    try {
      localStorage.setItem(chave, proximo);
    } catch {
      /* A preferência vale para esta sessão. */
    }
  }
  return [valor, salvar] as const;
}

export function Aparencia({ tema, alterar }: { tema: string; alterar: (tema: string) => void }) {
  return (
    <section className="crm-caixa crm-formulario">
      <div className="crm-caixa-cabecalho">
        <div>
          <h2>Aparência</h2>
          <p>Escolha um tema para este navegador. O automático acompanha o sistema.</p>
        </div>
        <div className="crm-abas">
          {temas.map(({ valor, nome, Icone }) => (
            <button
              type="button"
              key={valor}
              aria-pressed={tema === valor}
              onClick={() => alterar(valor)}
            >
              <Icone size={16} />
              {nome}
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}

export function Criar({ abrir }: { abrir: AbrirSecao }) {
  const [aberto, definir] = usarEstado(false);
  return (
    <div
      className="crm-criar"
      onBlur={(evento) => {
        if (!evento.currentTarget.contains(evento.relatedTarget)) definir(false);
      }}
      onKeyDown={(evento) => {
        if (evento.key === 'Escape') definir(false);
      }}
    >
      <Botao type="button" aria-expanded={aberto} onClick={() => definir(!aberto)}>
        <Adicionar size={17} /> Criar
      </Botao>
      {aberto && (
        <div className="crm-caixa crm-opcoes">
          <button onClick={() => abrir('contatos', { acao: 'contato' })}>Novo contato</button>
          <button onClick={() => abrir('funil', { acao: 'negociacao' })}>Nova negociação</button>
          <button onClick={() => abrir('agenda', { acao: 'tarefa' })}>Agendar tarefa</button>
          <button onClick={() => abrir('orcamentos', { acao: 'orcamento' })}>Novo orçamento</button>
        </div>
      )}
    </div>
  );
}

function normalizar(texto: string) {
  return texto
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .trim();
}
interface Resultado {
  secao: SecaoComercial;
  id: string;
  titulo: string;
  detalhe: string;
  texto?: string;
}
// A busca usa apenas os dados que a sessão já carregou. Não envia o termo ao servidor.
function pesquisar(dados: DadosComerciais, termo: string) {
  const resultados: Resultado[] = [];
  const busca = normalizar(termo);
  function incluir(item: Resultado) {
    if (normalizar([item.titulo, item.detalhe, item.texto].join(' ')).includes(busca))
      resultados.push(item);
  }
  for (const contato of dados.contatos)
    incluir({
      secao: 'contatos',
      id: contato.id,
      titulo: contato.nome,
      detalhe: [contato.arquivado_em ? 'Contato arquivado' : 'Contato', contato.empresa]
        .filter(Boolean)
        .join(' · '),
      texto: contato.email + ' ' + contato.telefone,
    });
  const titulos = new Map(
    dados.negociacoes.map((negociacao) => [negociacao.id, negociacao.titulo]),
  );
  for (const negociacao of dados.negociacoes)
    incluir({
      secao: 'funil',
      id: negociacao.id,
      titulo: negociacao.titulo,
      detalhe: 'Negociação · ' + formatarValor(negociacao.valor_centavos),
    });
  for (const tarefa of dados.tarefas)
    incluir({
      secao: 'agenda',
      id: tarefa.id,
      titulo: tarefa.titulo,
      detalhe: 'Tarefa · ' + formatarData(tarefa.vencimento_em),
    });
  for (const produto of dados.produtos)
    incluir({
      secao: 'catalogo',
      id: produto.id,
      titulo: produto.nome,
      detalhe: 'Catálogo · ' + formatarValor(produto.preco_centavos),
    });
  for (const orcamento of dados.orcamentos)
    incluir({
      secao: 'orcamentos',
      id: orcamento.id,
      titulo: titulos.get(orcamento.negociacao_id) ?? 'Proposta',
      detalhe:
        'Orçamento · ' +
        formatarValor(orcamento.total_centavos) +
        ' · ' +
        formatarData(orcamento.criado_em),
      texto: orcamento.itens.map((item) => item.descricao).join(' '),
    });
  return resultados;
}

export function BuscaGlobal({ dados, abrir }: { dados: DadosComerciais; abrir: AbrirSecao }) {
  const caixa = usarReferencia<HTMLDialogElement>(null);
  const [termo, definir] = usarEstado('');
  const resultados = termo.trim() ? pesquisar(dados, termo) : [];
  usarEfeito(() => {
    function tecla(evento: KeyboardEvent) {
      if ((evento.ctrlKey || evento.metaKey) && evento.key.toLowerCase() === 'k') {
        evento.preventDefault();
        caixa.current?.showModal();
      }
    }
    window.addEventListener('keydown', tecla);
    return () => window.removeEventListener('keydown', tecla);
  }, []);
  return (
    <>
      <button
        className="crm-procurar"
        aria-label="Busca global"
        onClick={() => caixa.current?.showModal()}
      >
        <Lupa size={17} />
        <span>Buscar no CRM</span>
        <kbd>Ctrl K</kbd>
      </button>
      <dialog
        className="crm-caixa crm-pesquisa"
        ref={caixa}
        aria-label="Busca global"
        onClose={() => definir('')}
        onClick={(evento) => {
          if (evento.target === evento.currentTarget) caixa.current?.close();
        }}
      >
        <div>
          <div className="crm-acoes">
            <Lupa size={18} />
            <input
              aria-label="Termo de busca"
              autoFocus
              placeholder="Buscar no CRM"
              value={termo}
              onChange={(evento) => definir(evento.target.value)}
            />
            <button aria-label="Fechar busca" onClick={() => caixa.current?.close()}>
              <Fechar size={19} />
            </button>
          </div>
          {!resultados.length && (
            <p role="status">
              {termo.trim()
                ? 'Nenhum resultado encontrado.'
                : 'Busque contatos, negociações, tarefas, produtos ou orçamentos.'}
            </p>
          )}
          {resultados.map((item) => (
            <button
              key={item.secao + item.id}
              onClick={() => {
                caixa.current?.close();
                abrir(item.secao, {
                  acao: 'buscar',
                  registroId: item.id,
                  contatoId: item.secao === 'contatos' ? item.id : undefined,
                });
              }}
            >
              {item.titulo}
              <small>{item.detalhe}</small>
            </button>
          ))}
        </div>
      </dialog>
    </>
  );
}
