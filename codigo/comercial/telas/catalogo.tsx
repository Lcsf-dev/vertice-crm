import { Plus as Adicionar } from 'lucide-react';
import { useState as usarEstado } from 'react';
import { Botao } from '../../componentes/botao';
import { formatarValor, valorDigitado } from '../indicadores';
import type { DadosComerciais, Produto } from '../modelo';
import { CabecalhoDeSecao, EstadoVazio, FormularioComercial, textoDoCampo } from './controles';
import type { EnviarOperacao } from './controles';

export function Catalogo({
  buscaInicial,
  dados,
  enviar,
  ocupado,
}: {
  buscaInicial?: string;
  dados: DadosComerciais;
  enviar: EnviarOperacao;
  ocupado: boolean;
}) {
  const [edicao, definirEdicao] = usarEstado<'novo' | Produto>();
  const [busca, definirBusca] = usarEstado(
    dados.produtos.find((item) => item.id === buscaInicial)?.nome ?? '',
  );
  const [situacao, definirSituacao] = usarEstado('todos');
  const produtos = dados.produtos
    .filter(
      (produto) =>
        (situacao === 'todos' || produto.situacao === situacao) &&
        produto.nome.toLocaleLowerCase('pt-BR').includes(busca.trim().toLocaleLowerCase('pt-BR')),
    )
    .sort((primeiro, segundo) => primeiro.nome.localeCompare(segundo.nome, 'pt-BR'));

  return (
    <>
      <CabecalhoDeSecao
        titulo="Catálogo"
        descricao="Organize produtos e serviços usados nos orçamentos."
        acao={
          <Botao type="button" onClick={() => definirEdicao('novo')}>
            <Adicionar size={17} aria-hidden="true" /> Novo item
          </Botao>
        }
      />
      {edicao && (
        <FormularioProduto
          key={edicao === 'novo' ? 'novo' : edicao.id}
          produto={edicao === 'novo' ? undefined : edicao}
          ocupado={ocupado}
          enviar={async (operacao) => {
            const salvo = await enviar(operacao);
            if (salvo) definirEdicao(undefined);
            return salvo;
          }}
          fechar={() => definirEdicao(undefined)}
        />
      )}
      <section aria-label="Produtos e serviços" className="crm-caixa">
        <div className="crm-grade-campos crm-filtros-catalogo">
          <label>
            Buscar no catálogo{' '}
            <input value={busca} onChange={(evento) => definirBusca(evento.target.value)} />
          </label>
          <label>
            Situação{' '}
            <select value={situacao} onChange={(evento) => definirSituacao(evento.target.value)}>
              <option value="todos">Todos</option>
              <option value="ativo">Ativos</option>
              <option value="inativo">Inativos</option>
            </select>
          </label>
        </div>
        {produtos.length ? (
          <ul className="crm-lista">
            {produtos.map((produto) => (
              <li key={produto.id}>
                <div>
                  <strong>{produto.nome}</strong>
                  <span>
                    {produto.tipo === 'produto' ? 'Produto' : 'Serviço'} ·{' '}
                    {produto.situacao === 'ativo' ? 'Ativo' : 'Inativo'}
                  </span>
                </div>
                <div className="crm-acoes">
                  <strong className="crm-valor">{formatarValor(produto.preco_centavos)}</strong>
                  <button
                    className="crm-botao-secundario"
                    type="button"
                    onClick={() => definirEdicao(produto)}
                  >
                    Editar
                  </button>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <EstadoVazio titulo="Nenhum item encontrado." />
        )}
      </section>
    </>
  );
}

function FormularioProduto({
  produto,
  ocupado,
  enviar,
  fechar,
}: {
  produto?: Produto;
  ocupado: boolean;
  enviar: EnviarOperacao;
  fechar: () => void;
}) {
  const [mensagem, definirMensagem] = usarEstado('');
  return (
    <FormularioComercial
      titulo={produto ? 'Editar item' : 'Cadastrar produto ou serviço'}
      ocupado={ocupado}
      fechar={fechar}
      mensagem={mensagem}
      onSubmit={async (evento) => {
        evento.preventDefault();
        const campos = new FormData(evento.currentTarget);
        const preco = valorDigitado(campos.get('preco'));
        if (!Number.isSafeInteger(preco) || preco < 0 || preco > 999_999_999) {
          definirMensagem('Informe um preço válido, com até duas casas decimais.');
          return;
        }
        definirMensagem('');
        await enviar({
          acao: 'salvar_produto',
          id: produto?.id,
          nome: textoDoCampo(campos, 'nome'),
          tipo: textoDoCampo(campos, 'tipo') === 'servico' ? 'servico' : 'produto',
          preco_centavos: preco,
          situacao: textoDoCampo(campos, 'situacao') === 'inativo' ? 'inativo' : 'ativo',
        });
      }}
    >
      <label>
        Nome <input name="nome" required maxLength={120} defaultValue={produto?.nome} />
      </label>
      <label>
        Tipo{' '}
        <select name="tipo" defaultValue={produto?.tipo ?? 'produto'}>
          <option value="produto">Produto</option>
          <option value="servico">Serviço</option>
        </select>
      </label>
      <label>
        Preço (R$){' '}
        <input
          name="preco"
          inputMode="decimal"
          required
          defaultValue={produto ? (produto.preco_centavos / 100).toFixed(2).replace('.', ',') : ''}
        />
      </label>
      <label>
        Situação{' '}
        <select name="situacao" defaultValue={produto?.situacao ?? 'ativo'}>
          <option value="ativo">Ativo</option>
          <option value="inativo">Inativo</option>
        </select>
      </label>
    </FormularioComercial>
  );
}
