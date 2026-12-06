import {
  ArrowDown as SetaParaBaixo,
  ArrowUp as SetaParaCima,
  Plus as Adicionar,
} from 'lucide-react';
import { useState as usarEstado } from 'react';
import { Botao } from '../../componentes/botao';
import type { DadosComerciais, Etapa, PapelComercial } from '../modelo';
import { etapasOrdenadas } from '../operacoes';
import { CabecalhoDeSecao, FormularioComercial, textoDoCampo } from './controles';
import type { EnviarOperacao } from './controles';

export function Configuracoes({
  dados,
  papel,
  enviar,
  ocupado,
}: {
  dados: DadosComerciais;
  papel: PapelComercial;
  enviar: EnviarOperacao;
  ocupado: boolean;
}) {
  const [edicao, definirEdicao] = usarEstado<'nova' | Etapa>();
  const ordenadas = etapasOrdenadas(dados.etapas);
  const abertas = ordenadas.filter((etapa) => etapa.situacao === 'aberta');
  const podeConfigurar = papel === 'administrador';

  return (
    <>
      <CabecalhoDeSecao
        titulo="Configurações"
        descricao="Organize as etapas do funil e consulte as permissões da equipe."
      />
      {edicao && (
        <FormularioComercial
          titulo={edicao === 'nova' ? 'Criar etapa' : 'Renomear etapa'}
          ocupado={ocupado}
          fechar={() => definirEdicao(undefined)}
          onSubmit={async (evento) => {
            evento.preventDefault();
            const nome = textoDoCampo(new FormData(evento.currentTarget), 'nome');
            if (
              await enviar({
                acao: 'salvar_etapa',
                id: edicao === 'nova' ? undefined : edicao.id,
                nome,
              })
            )
              definirEdicao(undefined);
          }}
        >
          <label>
            Nome da etapa{' '}
            <input
              name="nome"
              defaultValue={edicao === 'nova' ? '' : edicao.nome}
              required
              maxLength={55}
            />
          </label>
        </FormularioComercial>
      )}
      <div className="crm-painel-grade">
        <section className="crm-caixa" aria-label="Etapas do funil">
          <div className="crm-caixa-cabecalho">
            <h2>Etapas do funil</h2>
            {podeConfigurar && (
              <Botao type="button" onClick={() => definirEdicao('nova')}>
                <Adicionar size={16} aria-hidden="true" /> Nova etapa
              </Botao>
            )}
          </div>
          <ol className="crm-lista">
            {ordenadas.map((etapa, indice) => (
              <li key={etapa.id}>
                <div>
                  <strong>{etapa.nome}</strong>
                  <span>{etapa.situacao === 'aberta' ? 'Em andamento' : 'Encerramento'}</span>
                </div>
                {podeConfigurar && etapa.situacao === 'aberta' && (
                  <div className="crm-acoes">
                    <button
                      type="button"
                      className="crm-botao-secundario"
                      disabled={ocupado || indice === 0}
                      aria-label={'Subir etapa ' + etapa.nome}
                      onClick={() =>
                        void enviar({ acao: 'reordenar_etapa', id: etapa.id, direcao: -1 })
                      }
                    >
                      <SetaParaCima size={16} aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      className="crm-botao-secundario"
                      disabled={ocupado || indice === abertas.length - 1}
                      aria-label={'Descer etapa ' + etapa.nome}
                      onClick={() =>
                        void enviar({ acao: 'reordenar_etapa', id: etapa.id, direcao: 1 })
                      }
                    >
                      <SetaParaBaixo size={16} aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      className="crm-botao-secundario"
                      onClick={() => definirEdicao(etapa)}
                    >
                      Renomear
                    </button>
                  </div>
                )}
              </li>
            ))}
          </ol>
        </section>
        <section className="crm-caixa" aria-label="Papéis da equipe">
          <div className="crm-caixa-cabecalho">
            <h2>Papéis da equipe</h2>
          </div>
          <ul className="crm-lista">
            <li>
              <div>
                <strong>Administrador</strong>
                <span>
                  Usa a área comercial e configura as etapas do funil. A área exige segundo fator.
                </span>
              </div>
            </li>
            <li>
              <div>
                <strong>Comercial</strong>
                <span>
                  Gerencia contatos, negociações, tarefas, catálogo e orçamentos e consulta
                  relatórios.
                </span>
              </div>
            </li>
          </ul>
          <p className="crm-coluna-total">
            Nesta versão, o cadastro e a atribuição de papéis são operações do ambiente.
          </p>
        </section>
      </div>
    </>
  );
}
