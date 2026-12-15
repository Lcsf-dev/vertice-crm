import { useState as usarEstado } from 'react';
import { conferirImportacao, limiteDaImportacao } from '../importacao-de-contatos';
import type { ContatoParaRevisao } from '../importacao-de-contatos';
import type { Contato } from '../modelo';
import { ErroComercial } from '../regras';
import { FormularioComercial } from './controles';
import type { EnviarOperacao } from './controles';

interface RegistroParaRevisao {
  numero: number;
  dados: ContatoParaRevisao;
}

const campos = [
  ['nome', 'Nome', 120, 'text'],
  ['empresa', 'Empresa', 120, 'text'],
  ['telefone', 'Telefone', 32, 'tel'],
  ['email', 'E-mail', 254, 'email'],
  ['origem', 'Origem', 80, 'text'],
] as const;

const modelo =
  'data:text/csv;charset=utf-8,' +
  encodeURIComponent('\uFEFFNome;Empresa;Telefone;E-mail;Origem;Tipo\r\n');

export function ImportarContatos({
  contatos,
  enviar,
  ocupado,
  fechar,
}: {
  contatos: Contato[];
  enviar: EnviarOperacao;
  ocupado: boolean;
  fechar: () => void;
}) {
  const [registros, definirRegistros] = usarEstado<RegistroParaRevisao[]>([]);
  const [editando, definirEdicao] = usarEstado<number>();
  const [lendo, definirLeitura] = usarEstado(false);
  const [nomeDoArquivo, definirNomeDoArquivo] = usarEstado('');
  const [mensagem, definirMensagem] = usarEstado('');
  const revisao = conferirImportacao(
    registros.map((registro) => registro.dados),
    contatos,
  );
  const validos = revisao.flatMap((registro) => (registro.dados ? [registro.dados] : []));

  async function lerArquivo(arquivo: File) {
    definirLeitura(true);
    definirMensagem('');
    definirRegistros([]);
    definirEdicao(undefined);
    definirNomeDoArquivo('');
    try {
      if (arquivo.size > 512 * 1024) throw new ErroComercial('O arquivo deve ter até 512 KB.');
      const { lerArquivoDeContatos } = await import('../ler-contatos-csv');
      definirRegistros(await lerArquivoDeContatos(arquivo));
      definirNomeDoArquivo(arquivo.name);
    } catch (erro) {
      definirMensagem(erro instanceof ErroComercial ? erro.message : 'Não foi possível ler o CSV.');
    } finally {
      definirLeitura(false);
    }
  }

  function corrigir(numero: number, campo: keyof ContatoParaRevisao, valor: string) {
    definirRegistros((anteriores) =>
      anteriores.map((registro) =>
        registro.numero === numero
          ? { ...registro, dados: { ...registro.dados, [campo]: valor } }
          : registro,
      ),
    );
  }

  function remover(numero: number) {
    definirRegistros((anteriores) => anteriores.filter((registro) => registro.numero !== numero));
    if (editando === numero) definirEdicao(undefined);
  }

  return (
    <FormularioComercial
      titulo="Importar contatos"
      ocupado={ocupado || lendo}
      fechar={fechar}
      mensagem={mensagem}
      rotuloEnviar="Importar contatos"
      onSubmit={async (evento) => {
        evento.preventDefault();
        if (ocupado || lendo) return;
        if (!registros.length || validos.length !== registros.length) {
          definirMensagem(
            'Carregue um CSV e corrija ou remova os registros sinalizados antes de importar.',
          );
          return;
        }
        definirMensagem('');
        if (await enviar({ acao: 'importar_contatos', contatos: validos })) fechar();
      }}
    >
      <div className="crm-campo-inteiro">
        <label>
          Arquivo CSV
          <input
            type="file"
            accept=".csv,text/csv"
            onChange={(evento) => {
              const arquivo = evento.currentTarget.files?.[0];
              evento.currentTarget.value = '';
              if (arquivo) void lerArquivo(arquivo);
            }}
          />
        </label>
        <p>Use a coluna Nome e até {limiteDaImportacao} contatos por arquivo.</p>
        <a className="crm-ligacao" href={modelo} download="modelo-de-contatos.csv">
          Baixar modelo CSV
        </a>
      </div>
      {lendo && (
        <p className="crm-campo-inteiro" role="status">
          Lendo arquivo…
        </p>
      )}
      {nomeDoArquivo && !lendo && (
        <div className="crm-campo-inteiro">
          <h3>Prévia da importação</h3>
          <p role="status" className="break-all">
            {nomeDoArquivo} · {validos.length} de {registros.length} prontos
          </p>
          <ul className="crm-lista crm-lista-tarefas">
            {registros.map(({ numero, dados }, indice) => (
              <li key={numero}>
                <div>
                  <strong>
                    {dados.nome || 'Sem nome'} · registro {numero}
                  </strong>
                  {dados.empresa && <span>{dados.empresa}</span>}
                  {(dados.email || dados.telefone) && (
                    <span>{[dados.email, dados.telefone].filter(Boolean).join(' · ')}</span>
                  )}
                  {revisao[indice].erro && (
                    <p className="crm-erro-formulario">{revisao[indice].erro}</p>
                  )}
                </div>
                <div className="crm-acoes">
                  <button
                    type="button"
                    className="crm-botao-secundario"
                    aria-expanded={editando === numero}
                    aria-label={'Editar registro ' + numero}
                    onClick={() => definirEdicao(editando === numero ? undefined : numero)}
                  >
                    {editando === numero ? 'Fechar edição' : 'Editar'}
                  </button>
                  <button
                    type="button"
                    className="crm-botao-secundario"
                    aria-label={'Remover registro ' + numero}
                    onClick={() => remover(numero)}
                  >
                    Remover
                  </button>
                </div>
                {editando === numero && (
                  <fieldset className="crm-grade-campos w-full">
                    <legend>Editar registro {numero}</legend>
                    {campos.map(([campo, rotulo, limite, tipo]) => (
                      <label key={campo}>
                        {rotulo}
                        <input
                          type={tipo}
                          value={dados[campo]}
                          maxLength={limite}
                          onChange={(evento) => corrigir(numero, campo, evento.target.value)}
                        />
                      </label>
                    ))}
                    <label>
                      Tipo
                      <select
                        value={['interessado', 'cliente'].includes(dados.tipo) ? dados.tipo : ''}
                        onChange={(evento) => corrigir(numero, 'tipo', evento.target.value)}
                      >
                        <option value="">Selecione</option>
                        <option value="interessado">Interessado</option>
                        <option value="cliente">Cliente</option>
                      </select>
                    </label>
                  </fieldset>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}
    </FormularioComercial>
  );
}
