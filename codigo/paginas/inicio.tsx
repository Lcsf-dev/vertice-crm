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
            <Ligacao to="/acesso" target="_blank" rel="noopener noreferrer">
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
                  <Ligacao to="/acesso" target="_blank" rel="noopener noreferrer">
                    Acessar o Vértice <SetaParaDireita size={18} aria-hidden="true" />
                  </Ligacao>
                </Botao>
                <Botao comoFilho variante="contorno">
                  <Ligacao to="/demonstracao" target="_blank" rel="noopener noreferrer">
                    Explorar demonstração
                  </Ligacao>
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
        <div className="rodape__acoes">
          <a
            href="https://wa.me/5521993449434"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Falar pelo WhatsApp, (21) 99344-9434"
          >
            <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
              <path
                fill="#128447"
                d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z"
              />
            </svg>
            (21) 99344-9434
          </a>
          <Ligacao to="/acesso" target="_blank" rel="noopener noreferrer">
            Acessar o Vértice
          </Ligacao>
        </div>
      </footer>
    </>
  );
}
