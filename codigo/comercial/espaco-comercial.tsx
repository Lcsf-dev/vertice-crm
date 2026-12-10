import { Link as Ligacao, useNavigate as usarNavegacao } from '@tanstack/react-router';
import {
  CalendarDays as Calendario,
  ChartNoAxesColumnIncreasing as Grafico,
  Settings as Engrenagem,
  FileText as Proposta,
  Package as Caixa,
  Kanban as Quadro,
  LayoutDashboard as VisaoGeral,
  LogOut as Sair,
  Menu as IconeMenu,
  RotateCcw as Restaurar,
  Target as Alvo,
  UsersRound as Pessoas,
} from 'lucide-react';
import { useEffect as usarEfeito, useState as usarEstado } from 'react';
import { Botao } from '../componentes/botao';
import { Marca } from '../componentes/marca';
import type { ConexaoComercial, ResultadoComercial } from './conexao';
import type { DadosComerciais, PapelComercial } from './modelo';
import type { AbrirSecao, AtalhoComercial, EnderecoComercial, SecaoComercial } from './navegacao';
import type { OperacaoComercial } from './operacoes';
import { Agenda } from './telas/agenda';
import { Catalogo } from './telas/catalogo';
import { Configuracoes } from './telas/configuracoes';
import { Relatorios } from './telas/relatorios';
import { Orcamentos } from './telas/orcamentos';
import { Contatos } from './telas/contatos';
import { EstadoVazio } from './telas/controles';
import { Equipe } from './telas/equipe';
import { Funil } from './telas/funil';
import { PainelComercial } from './telas/painel';
import { Prospeccao } from './telas/prospeccao';
import './estilos-comerciais.css';

const menu = [
  { secao: 'painel', rotulo: 'Visão geral', Icone: VisaoGeral },
  { secao: 'contatos', rotulo: 'Contatos', Icone: Pessoas },
  { secao: 'prospeccao', rotulo: 'Prospecção', Icone: Alvo },
  { secao: 'funil', rotulo: 'Funil', Icone: Quadro },
  { secao: 'agenda', rotulo: 'Agenda', Icone: Calendario },
  { secao: 'catalogo', rotulo: 'Catálogo', Icone: Caixa },
  { secao: 'orcamentos', rotulo: 'Orçamentos', Icone: Proposta },
  { secao: 'relatorios', rotulo: 'Relatórios', Icone: Grafico },
  { secao: 'configuracoes', rotulo: 'Configurações', Icone: Engrenagem },
] as const;

interface PropriedadesEspaco {
  conexao: ConexaoComercial;
  endereco: EnderecoComercial;
  secao: SecaoComercial;
  nome: string;
  papel: PapelComercial;
  demonstracao?: boolean;
  sair?: () => Promise<boolean>;
}

export function EspacoComercial({
  conexao,
  endereco,
  secao,
  nome,
  papel,
  demonstracao = false,
  sair,
}: PropriedadesEspaco) {
  const navegar = usarNavegacao();
  const [dados, definirDados] = usarEstado<DadosComerciais | null>(null);
  const [carregando, definirCarregando] = usarEstado(true);
  const [ocupado, definirOcupado] = usarEstado(false);
  const [erro, definirErro] = usarEstado('');
  const [aviso, definirAviso] = usarEstado('');
  const [menuAberto, definirMenuAberto] = usarEstado(false);
  const [confirmarRestauracao, definirConfirmarRestauracao] = usarEstado(false);
  const [atalho, definirAtalho] = usarEstado<AtalhoComercial>();

  usarEfeito(() => {
    let ativo = true;
    void conexao
      .carregar()
      .then((resultado) => {
        if (!ativo) return;
        if (resultado.sucesso) definirDados(resultado.dados);
        else definirErro(resultado.mensagem);
      })
      .catch(() => {
        if (ativo) definirErro('Não foi possível carregar a área comercial.');
      })
      .finally(() => {
        if (ativo) definirCarregando(false);
      });
    return () => {
      ativo = false;
    };
  }, [conexao]);

  const abrir: AbrirSecao = (destino, proximaAcao) => {
    definirAtalho(proximaAcao);
    definirMenuAberto(false);
    definirErro('');
    void navegar({ to: endereco, search: { secao: destino } });
  };

  async function executar(operacao: () => Promise<ResultadoComercial>, mensagem: string) {
    if (ocupado) return false;
    definirOcupado(true);
    definirErro('');
    definirAviso('');
    try {
      const resultado = await operacao();
      if (!resultado.sucesso) {
        definirErro(resultado.mensagem);
        return false;
      }
      definirDados(resultado.dados);
      definirAviso(resultado.observacao ?? mensagem);
      return true;
    } catch {
      definirErro('Não foi possível concluir a operação. Tente novamente.');
      return false;
    } finally {
      definirOcupado(false);
    }
  }

  function enviar(operacao: OperacaoComercial) {
    return executar(() => conexao.salvar(operacao), 'Alteração salva.');
  }

  const rotuloAtual = menu.find((item) => item.secao === secao)?.rotulo;

  return (
    <div className="crm-estrutura">
      <aside
        className={menuAberto ? 'crm-lateral crm-lateral--aberta' : 'crm-lateral'}
        id="menu-comercial"
      >
        <div className="crm-lateral-marca">
          <Marca />
        </div>
        <nav aria-label="Navegação comercial">
          {menu.map(({ secao: destino, rotulo, Icone }) => (
            <Ligacao
              key={destino}
              to={endereco}
              search={{ secao: destino }}
              className={secao === destino ? 'crm-menu-atual' : undefined}
              aria-current={secao === destino ? 'page' : undefined}
              onClick={() => {
                definirAtalho(undefined);
                definirMenuAberto(false);
                definirErro('');
              }}
            >
              <Icone size={19} aria-hidden="true" /> {rotulo}
            </Ligacao>
          ))}
        </nav>
        <div className="crm-lateral-rodape">
          {demonstracao ? (
            <Ligacao to="/acesso">Acessar minha conta</Ligacao>
          ) : (
            <button
              type="button"
              onClick={async () => {
                if (sair && !(await sair())) definirErro('Não foi possível encerrar a sessão.');
              }}
            >
              <Sair size={17} aria-hidden="true" /> Sair
            </button>
          )}
        </div>
      </aside>

      <div className="crm-corpo">
        <header className="crm-topo">
          <button
            type="button"
            className="crm-icone-menu"
            aria-label="Menu comercial"
            aria-expanded={menuAberto}
            aria-controls="menu-comercial"
            onClick={() => definirMenuAberto(!menuAberto)}
          >
            <IconeMenu size={23} aria-hidden="true" />
          </button>
          <span className="crm-trajeto">
            <span>Vértice /</span> {rotuloAtual}
          </span>
          <span className="crm-perfil">{demonstracao ? 'Demonstração' : nome}</span>
        </header>

        <main id="conteudo" className="crm-conteudo">
          {demonstracao && (
            <aside className="crm-faixa-demo" aria-label="Modo demonstração">
              <div>
                <strong>Modo demonstração</strong>
                <span>Use dados fictícios. As alterações ficam neste navegador.</span>
              </div>
              <button
                type="button"
                className="crm-botao-secundario"
                onClick={() => definirConfirmarRestauracao(true)}
                disabled={ocupado}
              >
                <Restaurar size={16} aria-hidden="true" /> Restaurar demonstração
              </button>
            </aside>
          )}
          {confirmarRestauracao && (
            <section className="crm-caixa crm-confirmacao" aria-label="Confirmar restauração">
              <p>Restaurar os exemplos apaga as alterações feitas nesta demonstração.</p>
              <div className="crm-acoes">
                <Botao
                  type="button"
                  disabled={ocupado}
                  onClick={async () => {
                    if (
                      conexao.restaurar &&
                      (await executar(conexao.restaurar, 'Demonstração restaurada.'))
                    ) {
                      definirConfirmarRestauracao(false);
                      abrir('painel');
                    }
                  }}
                >
                  Restaurar agora
                </Botao>
                <button
                  type="button"
                  className="crm-botao-secundario"
                  onClick={() => definirConfirmarRestauracao(false)}
                >
                  Cancelar
                </button>
              </div>
            </section>
          )}
          {aviso && (
            <div role="status" className="crm-aviso">
              {aviso}
            </div>
          )}
          {erro && (
            <div role="alert" className="crm-alerta">
              {erro}
            </div>
          )}
          {carregando && <p role="status">Carregando área comercial…</p>}
          {!carregando && !dados && (
            <EstadoVazio
              titulo="Área comercial indisponível"
              descricao="Confira a conexão e atualize a página."
            />
          )}
          {dados && secao === 'painel' && <PainelComercial dados={dados} abrir={abrir} />}
          {dados && secao === 'contatos' && (
            <Contatos
              dados={dados}
              enviar={enviar}
              abrir={abrir}
              atalho={atalho}
              ocupado={ocupado}
              demonstracao={demonstracao}
            />
          )}
          {dados && secao === 'prospeccao' && <Prospeccao dados={dados} abrir={abrir} />}
          {dados && secao === 'funil' && (
            <Funil dados={dados} enviar={enviar} abrir={abrir} ocupado={ocupado} atalho={atalho} />
          )}
          {dados && secao === 'agenda' && (
            <Agenda dados={dados} enviar={enviar} abrir={abrir} ocupado={ocupado} atalho={atalho} />
          )}
          {dados && secao === 'catalogo' && (
            <Catalogo dados={dados} enviar={enviar} ocupado={ocupado} />
          )}
          {dados && secao === 'orcamentos' && (
            <Orcamentos
              dados={dados}
              enviar={enviar}
              ocupado={ocupado}
              abrir={abrir}
              atalho={atalho}
            />
          )}
          {dados && secao === 'relatorios' && <Relatorios dados={dados} />}
          {dados && secao === 'configuracoes' && (
            <Configuracoes dados={dados} papel={papel} enviar={enviar} ocupado={ocupado} />
          )}
          {dados && secao === 'configuracoes' && papel === 'administrador' && !demonstracao && (
            <Equipe />
          )}
          <span className="crm-papel">
            {papel === 'administrador' ? 'Administrador' : 'Comercial'}
          </span>
        </main>
      </div>
    </div>
  );
}
