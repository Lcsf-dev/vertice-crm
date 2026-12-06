import { Link as Ligacao } from '@tanstack/react-router';
import {
  ArrowRight as SetaParaDireita,
  ChevronDown as SetaParaBaixo,
  CalendarCheck as CalendarioComConfirmacao,
  GitBranch as Ramificacao,
  UsersRound as GrupoDePessoas,
} from 'lucide-react';
import { Botao } from '../componentes/botao';
import { Marca } from '../componentes/marca';
import { PreviaPainel } from '../componentes/previa-painel';

const recursos = [
  {
    titulo: 'Contatos e prospecção',
    descricao: 'Registre conversas, acompanhe retornos e saiba com quem falar hoje.',
    Icone: GrupoDePessoas,
  },
  {
    titulo: 'Funil de vendas',
    descricao: 'Veja em que etapa cada proposta está e quais negociações precisam de atenção.',
    Icone: Ramificacao,
  },
  {
    titulo: 'Tarefas e agenda',
    descricao: 'Planeje suas atividades e organize os próximos compromissos da equipe.',
    Icone: CalendarioComConfirmacao,
  },
];

export function PaginaInicial() {
  return (
    <>
      <div className="fundo-escuro">
        <header className="cabecalho largura">
          <Marca />
          <nav aria-label="Navegação principal">
            <a href="#recursos">Recursos</a>
            <a href="#demonstracao">Visão do produto</a>
          </nav>
          <Botao comoFilho variante="contorno">
            <Ligacao to="/acesso">
              Acessar <SetaParaDireita size={15} aria-hidden="true" />
            </Ligacao>
          </Botao>
        </header>
      </div>

      <main id="conteudo">
        <div className="fundo-escuro">
          <section className="apresentacao largura" aria-labelledby="titulo-principal">
            <div className="apresentacao__texto">
              <p className="sobretitulo">GESTÃO COMERCIAL</p>
              <h1 id="titulo-principal">
                Veja o<br /> próximo <em>passo.</em>
              </h1>
              <p className="apresentacao__descricao">
                Contatos, negociações e tarefas no mesmo lugar. Acompanhe cada oportunidade, da
                primeira conversa à venda.
              </p>
              <div className="apresentacao__acoes">
                <Botao comoFilho>
                  <Ligacao to="/acesso">
                    Acessar o Vértice <SetaParaDireita size={18} aria-hidden="true" />
                  </Ligacao>
                </Botao>
                <Botao comoFilho variante="contorno">
                  <Ligacao to="/demonstracao">Explorar demonstração</Ligacao>
                </Botao>
                <a className="ligacao-discreta" href="#recursos">
                  Conhecer recursos <SetaParaBaixo size={16} aria-hidden="true" />
                </a>
              </div>
            </div>
            <PreviaPainel />
          </section>
        </div>

        <section id="recursos" className="recursos">
          <div className="largura recursos__conteudo">
            <div>
              <p className="sobretitulo">RECURSOS</p>
              <h2>Da primeira conversa à venda.</h2>
            </div>
            <div className="recursos__grade">
              {recursos.map(({ titulo, descricao, Icone }) => (
                <article className="recurso" key={titulo}>
                  <span className="recurso__icone">
                    <Icone size={21} aria-hidden="true" />
                  </span>
                  <h3>{titulo}</h3>
                  <p>{descricao}</p>
                </article>
              ))}
            </div>
          </div>
        </section>
      </main>

      <footer className="rodape largura">
        <Marca />
        <Ligacao to="/acesso">Acessar o Vértice</Ligacao>
      </footer>
    </>
  );
}
