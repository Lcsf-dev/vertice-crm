import { Aparencia, Avatar, BuscaGlobal, usarPreferencia } from './telas/navegacao';
import { PanelLeft as Alternar, LogIn as Entrar } from 'lucide-react';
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
import './interface.css';

const menu = [
  { grupo: 'Principal', secao: 'painel', rotulo: 'Visão geral', Icone: VisaoGeral },
  { grupo: 'Principal', secao: 'agenda', rotulo: 'Agenda', Icone: Calendario },
  { grupo: 'Comercial', secao: 'contatos', rotulo: 'Contatos', Icone: Pessoas },
  { grupo: 'Comercial', secao: 'prospeccao', rotulo: 'Prospecção', Icone: Alvo },
  { grupo: 'Comercial', secao: 'funil', rotulo: 'Funil de vendas', Icone: Quadro },
  { grupo: 'Comercial', secao: 'orcamentos', rotulo: 'Orçamentos', Icone: Proposta },
  { grupo: 'Gestão', secao: 'catalogo', rotulo: 'Catálogo', Icone: Caixa },
  { grupo: 'Gestão', secao: 'relatorios', rotulo: 'Relatórios', Icone: Grafico },
  { grupo: 'Sistema', secao: 'configuracoes', rotulo: 'Configurações', Icone: Engrenagem },
] as const;

// O Set mantém a ordem de aparição e evita repetir os títulos dos grupos.
const gruposDoMenu = [...new Set(menu.map((item) => item.grupo))];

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
  const [tema, alterarTema] = usarPreferencia('vertice.tema', 'automatico');
  const [recolhido, recolher] = usarPreferencia('vertice.menu', 'nao');
  const [chave, renovar] = usarEstado(0);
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

  // Uma nova busca na própria seção precisa reabrir a tela com o registro escolhido.
  const abrir: AbrirSecao = (destino, proximaAcao) => {
    definirAtalho(proximaAcao);
    if (destino === secao) renovar((anterior) => anterior + 1);
    definirMenuAberto(false);
    definirErro('');
    void navegar({ to: endereco, search: { secao: destino } });
  };

  // Leve o foco ao resultado uma única vez para não interromper edições posteriores.
  usarEfeito(() => {
    if (
      !atalho?.registroId ||
      atalho.acao !== 'buscar' ||
      (secao !== 'agenda' && secao !== 'orcamentos')
    )
      return;
    document.getElementById(secao + '-' + atalho.registroId)?.focus();
  }, [secao, atalho]);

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

  const pendentes = dados?.tarefas.filter((tarefa) => !tarefa.concluida_em).length ?? 0;
  const rotuloAtual = menu.find((item) => item.secao === secao)?.rotulo;

  return (
    <div
      className="crm-estrutura"
      data-tema={tema}
      data-recolhido={recolhido}
      onKeyDown={(evento) => {
        if (evento.key === 'Escape') definirMenuAberto(false);
      }}
    >
      <aside
        className={menuAberto ? 'crm-lateral crm-lateral--aberta' : 'crm-lateral'}
        id="menu-comercial"
      >
        <div className="crm-lateral-marca">
          <Marca />
        </div>
        <nav aria-label="Navegação comercial">
          {gruposDoMenu.map((grupo) => (
            <div className="crm-grupo" key={grupo}>
              <small>{grupo}</small>
              {menu
                .filter((item) => item.grupo === grupo)
                .map(({ secao: destino, rotulo, Icone }) => (
                  <Ligacao
                    key={destino}
                    title={rotulo}
                    aria-label={rotulo}
                    to={endereco}
                    search={{ secao: destino }}
                    className={secao === destino ? 'crm-menu-atual' : undefined}
                    aria-current={secao === destino ? 'page' : undefined}
                    onClick={() => {
                      if (destino === secao && atalho) renovar((anterior) => anterior + 1);
                      definirAtalho(undefined);
                      definirMenuAberto(false);
                      definirErro('');
                    }}
                  >
                    <Icone size={19} aria-hidden="true" /> <span>{rotulo}</span>
                    {destino === 'agenda' && pendentes > 0 && (
                      <b title="Tarefas pendentes">{pendentes}</b>
                    )}
                  </Ligacao>
                ))}
            </div>
          ))}
        </nav>
        <div className="crm-lateral-rodape">
          <div className="crm-usuario" title={nome}>
            <Avatar nome={nome} />
            <div>
              {nome}
              <small>{papel === 'administrador' ? 'Administrador' : 'Comercial'}</small>
            </div>
          </div>
          {demonstracao ? (
            <Ligacao to="/acesso" title="Acessar minha conta" aria-label="Acessar minha conta">
              <Entrar size={18} />
              <span>Acessar minha conta</span>
            </Ligacao>
          ) : (
            <button
              type="button"
              aria-label="Sair"
              title="Sair"
              onClick={async () => {
                if (sair && !(await sair())) definirErro('Não foi possível encerrar a sessão.');
              }}
            >
              <Sair size={17} aria-hidden="true" /> <span>Sair</span>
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
          <button
            className="crm-recolher"
            title={recolhido === 'sim' ? 'Expandir menu' : 'Recolher menu'}
            aria-expanded={recolhido !== 'sim'}
            onClick={() => recolher(recolhido === 'sim' ? 'nao' : 'sim')}
          >
            <Alternar size={18} />
          </button>
          <span className="crm-trajeto">
            <span>Vértice /</span> {rotuloAtual}
          </span>
          {dados && <BuscaGlobal dados={dados} abrir={abrir} />}
          <Avatar nome={nome} />
        </header>

        <main key={chave} id="conteudo" className="crm-conteudo">
          {demonstracao && (
            <aside className="crm-faixa-demo" aria-label="Modo demonstração">
              <div>
                <strong>Demonstração</strong>{' '}
                <span>Use dados fictícios. Alterações salvas neste navegador.</span>
              </div>
              <button
                type="button"
                className="crm-botao-secundario"
                onClick={() => definirConfirmarRestauracao(true)}
                disabled={ocupado}
              >
                <Restaurar size={16} aria-hidden="true" /> Restaurar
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
            <Catalogo
              buscaInicial={atalho?.registroId}
              dados={dados}
              enviar={enviar}
              ocupado={ocupado}
            />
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
          {dados && secao === 'relatorios' && <Relatorios dados={dados} atalho={atalho} />}
          {dados && secao === 'configuracoes' && (
            <>
              <Configuracoes dados={dados} papel={papel} enviar={enviar} ocupado={ocupado} />
              <Aparencia tema={tema} alterar={alterarTema} />
            </>
          )}
          {dados && secao === 'configuracoes' && papel === 'administrador' && !demonstracao && (
            <Equipe />
          )}
        </main>
      </div>
    </div>
  );
}
