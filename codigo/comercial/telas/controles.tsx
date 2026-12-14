import { useEffect as usarEfeito, useRef as usarReferencia } from 'react';
import type { FormEvent as EventoFormulario, ReactNode as ConteudoReact } from 'react';
import { Botao } from '../../componentes/botao';
import type { OperacaoComercial } from '../operacoes';

export type EnviarOperacao = (operacao: OperacaoComercial) => Promise<boolean>;

export function textoDoCampo(dados: FormData, nome: string) {
  return String(dados.get(nome) ?? '').trim();
}

export function CabecalhoDeSecao({
  titulo,
  descricao,
  acao,
}: {
  titulo: string;
  descricao?: string;
  acao?: ConteudoReact;
}) {
  return (
    <div className="crm-cabecalho-secao">
      <div>
        <h1>{titulo}</h1>
        {descricao && <p>{descricao}</p>}
      </div>
      {acao}
    </div>
  );
}

export function EstadoVazio({ titulo, descricao }: { titulo: string; descricao?: string }) {
  return (
    <div className="crm-vazio">
      <strong>{titulo}</strong>
      {descricao && <p>{descricao}</p>}
    </div>
  );
}

export function FormularioComercial({
  titulo,
  onSubmit: enviar,
  fechar,
  ocupado,
  children: campos,
  mensagem,
  rotuloEnviar = 'Salvar',
}: {
  titulo: string;
  onSubmit: (evento: EventoFormulario<HTMLFormElement>) => void | Promise<void>;
  fechar?: () => void;
  ocupado: boolean;
  children: ConteudoReact;
  mensagem?: string;
  rotuloEnviar?: string;
}) {
  const cabecalho = usarReferencia<HTMLHeadingElement>(null);
  usarEfeito(() => {
    cabecalho.current?.focus();
  }, []);

  return (
    <section className="crm-caixa crm-formulario" aria-label={titulo}>
      <h2 ref={cabecalho} tabIndex={-1}>
        {titulo}
      </h2>
      <form onSubmit={enviar} aria-busy={ocupado}>
        <fieldset disabled={ocupado}>
          <div className="crm-grade-campos">{campos}</div>
          {mensagem && (
            <p className="crm-erro-formulario" role="alert">
              {mensagem}
            </p>
          )}
          <div className="crm-acoes">
            <Botao type="submit" disabled={ocupado}>
              {ocupado ? 'Salvando…' : rotuloEnviar}
            </Botao>
            {fechar && (
              <button type="button" className="crm-botao-secundario" onClick={fechar}>
                Cancelar
              </button>
            )}
          </div>
        </fieldset>
      </form>
    </section>
  );
}
