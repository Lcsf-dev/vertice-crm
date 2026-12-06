import {
  ArrowUpRight as SetaDiagonal,
  CalendarDays as Calendario,
  ChartNoAxesColumnIncreasing as GraficoDeColunas,
  Kanban as QuadroKanban,
  Users as Pessoas,
} from 'lucide-react';

const navegacao = [
  { nome: 'Visão geral', Icone: GraficoDeColunas },
  { nome: 'Contatos', Icone: Pessoas },
  { nome: 'Funil', Icone: QuadroKanban },
  { nome: 'Agenda', Icone: Calendario },
];

const indicadores = [
  { nome: 'Em negociação', valor: 'R$ 48.650', cor: 'laranja' },
  { nome: 'Oportunidades', valor: '24', cor: 'verde' },
  { nome: 'Taxa de conversão', valor: '32%', cor: 'azul' },
];

const etapas = [
  { nome: 'Novos contatos', percentual: 100, total: 36 },
  { nome: 'Qualificados', percentual: 76, total: 27 },
  { nome: 'Proposta enviada', percentual: 57, total: 20 },
  { nome: 'Negócios ganhos', percentual: 34, total: 12 },
];

export function PreviaPainel() {
  return (
    <figure className="previa" id="demonstracao" aria-labelledby="legenda-previa">
      <figcaption id="legenda-previa" className="previa__legenda">
        <span className="previa__ponto" />
        VISÃO DO PRODUTO
        <span className="previa__legenda-dados">Dados ilustrativos</span>
      </figcaption>
      <div className="previa__janela">
        <div className="previa__barra" aria-hidden="true">
          <span />
          <span />
          <span />
          <span className="previa__janela-titulo">Vértice CRM</span>
        </div>
        <div className="previa__corpo">
          <ul className="previa__menu" aria-label="Seções ilustradas">
            {navegacao.map(({ nome, Icone }) => (
              <li key={nome} className={nome === 'Visão geral' ? 'previa__menu-atual' : undefined}>
                <Icone size={13} aria-hidden="true" />
                <span>{nome}</span>
              </li>
            ))}
          </ul>
          <div className="previa__conteudo">
            <div className="previa__titulo">
              <div>
                <div className="previa__sobretitulo">ÁREA COMERCIAL</div>
                <h2>Visão geral</h2>
              </div>
              <span className="previa__periodo">
                <Calendario size={11} aria-hidden="true" /> Últimos 30 dias
              </span>
            </div>
            <dl className="previa__indicadores">
              {indicadores.map(({ nome, valor, cor }) => (
                <div key={nome}>
                  <dt>{nome}</dt>
                  <dd>{valor}</dd>
                  <SetaDiagonal
                    size={13}
                    className={`previa__tendencia previa__tendencia--${cor}`}
                    aria-hidden="true"
                  />
                </div>
              ))}
            </dl>
            <div className="previa__grafico">
              <h3>Funil comercial</h3>
              <ul>
                {etapas.map(({ nome, percentual, total }) => (
                  <li key={nome}>
                    <span>{nome}</span>
                    <span className="previa__trilho" aria-hidden="true">
                      <span style={{ width: `${percentual}%` }} />
                    </span>
                    <strong>{total}</strong>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </div>
    </figure>
  );
}
