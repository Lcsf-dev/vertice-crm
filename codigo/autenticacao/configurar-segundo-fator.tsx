import { useRouter as usarRoteador } from '@tanstack/react-router';
import { useState as usarEstado } from 'react';
import type { FormEvent as EventoFormulario } from 'react';
import { Botao } from '../componentes/botao';
import { clienteDeAutenticacao } from './cliente';

export function ConfigurarSegundoFator() {
  const roteador = usarRoteador();
  const [configuracao, definirConfiguracao] = usarEstado<{
    chave: string;
    codigos: string[];
  }>();
  const [mensagem, definirMensagem] = usarEstado('');
  const [enviando, definirEnviando] = usarEstado(false);

  async function configurar(evento: EventoFormulario<HTMLFormElement>) {
    evento.preventDefault();
    const dados = new FormData(evento.currentTarget);
    definirEnviando(true);
    definirMensagem('');
    try {
      if (!configuracao) {
        const resposta = await clienteDeAutenticacao.twoFactor.enable({
          password: String(dados.get('senha') ?? ''),
        });
        if (resposta.error || resposta.data?.method !== 'totp') {
          definirMensagem('Confira sua senha e tente novamente.');
          return;
        }
        const chave = new URL(resposta.data.totpURI).searchParams.get('secret');
        if (!chave) {
          definirMensagem('O aplicativo autenticador não recebeu uma chave válida.');
          return;
        }
        definirConfiguracao({ chave, codigos: resposta.data.backupCodes });
      } else {
        const resposta = await clienteDeAutenticacao.twoFactor.verifyTotp({
          code: String(dados.get('codigo') ?? '').trim(),
        });
        if (resposta.error) {
          definirMensagem('Confira o código gerado no aplicativo.');
          return;
        }
        await roteador.invalidate();
      }
    } catch {
      definirMensagem('Não foi possível configurar o segundo fator. Tente novamente.');
    } finally {
      definirEnviando(false);
    }
  }

  return (
    <section aria-labelledby="titulo-segundo-fator">
      <h2 id="titulo-segundo-fator" className="text-xl font-semibold">
        Configure o segundo fator
      </h2>
      <p className="acesso__aviso">
        Contas administrativas precisam de um código do aplicativo autenticador.
      </p>
      <form onSubmit={configurar} aria-busy={enviando}>
        {configuracao ? (
          <>
            <p>Adicione uma conta baseada em tempo no aplicativo autenticador. Use esta chave:</p>
            <p className="break-all py-2">
              <code>{configuracao.chave}</code>
            </p>
            <p>Guarde os códigos de recuperação em um lugar seguro antes de confirmar.</p>
            <ul className="grid grid-cols-2 gap-1 py-2">
              {configuracao.codigos.map((codigo) => (
                <li key={codigo}>
                  <code>{codigo}</code>
                </li>
              ))}
            </ul>
            <div className="campo">
              <label htmlFor="codigo-segundo-fator">Código do aplicativo autenticador</label>
              <input
                id="codigo-segundo-fator"
                name="codigo"
                inputMode="numeric"
                pattern="[0-9]{6}"
                maxLength={6}
                autoComplete="one-time-code"
                required
              />
            </div>
          </>
        ) : (
          <div className="campo">
            <label htmlFor="confirmar-senha">Sua senha</label>
            <input
              id="confirmar-senha"
              name="senha"
              type="password"
              autoComplete="current-password"
              required
            />
          </div>
        )}
        {mensagem && (
          <p className="acesso__aviso" role="alert">
            {mensagem}
          </p>
        )}
        <Botao type="submit" disabled={enviando}>
          {enviando
            ? 'Aguarde…'
            : configuracao
              ? 'Confirmar código'
              : 'Gerar chave do autenticador'}
        </Botao>
      </form>
    </section>
  );
}
