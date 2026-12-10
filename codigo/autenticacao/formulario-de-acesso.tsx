import { useNavigate as usarNavegacao } from '@tanstack/react-router';
import { ArrowRight as SetaParaDireita, Eye as Olho, EyeOff as OlhoFechado } from 'lucide-react';
import { useState as usarEstado } from 'react';
import type { FormEvent as EventoFormulario } from 'react';
import { Botao } from '../componentes/botao';
import { clienteDeAutenticacao } from './cliente';

export function FormularioDeAcesso({
  googleDisponivel,
  falhaGoogle,
}: {
  googleDisponivel: boolean;
  falhaGoogle: boolean;
}) {
  const navegar = usarNavegacao();
  const [etapa, definirEtapa] = usarEstado<'credenciais' | 'autenticador' | 'recuperacao'>(
    'credenciais',
  );
  const [mostrarSenha, definirMostrarSenha] = usarEstado(false);
  const [enviando, definirEnviando] = usarEstado(false);
  const [mensagem, definirMensagem] = usarEstado(
    falhaGoogle ? 'Não foi possível entrar com o Google. Use uma conta comercial autorizada.' : '',
  );

  async function entrar(evento: EventoFormulario<HTMLFormElement>) {
    evento.preventDefault();
    const dados = new FormData(evento.currentTarget);
    definirEnviando(true);
    definirMensagem('');

    try {
      if (etapa === 'credenciais') {
        const resposta = await clienteDeAutenticacao.signIn.email({
          email: String(dados.get('email') ?? '').trim(),
          password: String(dados.get('senha') ?? ''),
        });
        if (resposta.error) {
          definirMensagem(
            resposta.error.status === 429
              ? 'Muitas tentativas. Aguarde um pouco e tente novamente.'
              : 'Confira seu e-mail e sua senha.',
          );
          return;
        }
        if (
          resposta.data &&
          'twoFactorRedirect' in resposta.data &&
          resposta.data.twoFactorRedirect
        ) {
          definirEtapa('autenticador');
          return;
        }
      } else {
        const codigo = String(dados.get('codigo') ?? '').trim();
        const resposta =
          etapa === 'recuperacao'
            ? await clienteDeAutenticacao.twoFactor.verifyBackupCode({ code: codigo })
            : await clienteDeAutenticacao.twoFactor.verifyTotp({ code: codigo });
        if (resposta.error) {
          definirMensagem(
            resposta.error.status === 429
              ? 'Muitas tentativas. Aguarde um pouco e tente novamente.'
              : 'Não foi possível confirmar o código. Confira o valor ou volte para iniciar outro acesso.',
          );
          return;
        }
      }

      await navegar({ to: '/painel' });
    } catch {
      definirMensagem('O acesso está indisponível. Tente novamente em instantes.');
    } finally {
      definirEnviando(false);
    }
  }

  async function entrarComGoogle() {
    definirEnviando(true);
    definirMensagem('');

    try {
      const resposta = await clienteDeAutenticacao.signIn.social({
        provider: 'google',
        callbackURL: '/painel',
        errorCallbackURL: '/acesso?falhaGoogle=1',
      });
      if (resposta.error) definirMensagem('Não foi possível iniciar o acesso pelo Google.');
    } catch {
      definirMensagem('O acesso pelo Google está indisponível. Tente novamente em instantes.');
    } finally {
      definirEnviando(false);
    }
  }

  function trocarEtapa(proximaEtapa: typeof etapa) {
    definirMensagem('');
    definirEtapa(proximaEtapa);
  }

  return (
    <form onSubmit={entrar} aria-busy={enviando}>
      {etapa === 'credenciais' ? (
        <>
          <div className="campo">
            <label htmlFor="endereco-eletronico">E-mail</label>
            <input
              id="endereco-eletronico"
              name="email"
              type="email"
              autoComplete="username"
              placeholder="voce@empresa.com.br"
              required
            />
          </div>
          <div className="campo">
            <label htmlFor="senha">Senha</label>
            <div className="campo__senha">
              <input
                id="senha"
                name="senha"
                type={mostrarSenha ? 'text' : 'password'}
                autoComplete="current-password"
                placeholder="Sua senha"
                maxLength={128}
                required
              />
              <button
                type="button"
                className="campo__alternar"
                aria-label={mostrarSenha ? 'Ocultar senha' : 'Mostrar senha'}
                onClick={() => definirMostrarSenha(!mostrarSenha)}
              >
                {mostrarSenha ? <OlhoFechado size={18} /> : <Olho size={18} />}
              </button>
            </div>
          </div>
        </>
      ) : (
        <div className="campo">
          <label htmlFor="codigo-de-acesso">
            {etapa === 'recuperacao'
              ? 'Código de recuperação'
              : 'Código do aplicativo autenticador'}
          </label>
          <input
            key={etapa}
            id="codigo-de-acesso"
            name="codigo"
            type="text"
            autoComplete="one-time-code"
            inputMode={etapa === 'autenticador' ? 'numeric' : 'text'}
            pattern={etapa === 'autenticador' ? '[0-9]{6}' : undefined}
            maxLength={etapa === 'autenticador' ? 6 : 128}
            required
          />
        </div>
      )}

      {mensagem && (
        <p className="acesso__aviso" role="alert">
          {mensagem}
        </p>
      )}
      <Botao type="submit" className="w-full" disabled={enviando}>
        {enviando ? 'Aguarde…' : etapa === 'credenciais' ? 'Entrar' : 'Confirmar'}
        <SetaParaDireita size={17} aria-hidden="true" />
      </Botao>
      {etapa === 'credenciais' && googleDisponivel && (
        <Botao
          type="button"
          variante="contorno"
          className="mt-3 w-full"
          disabled={enviando}
          onClick={entrarComGoogle}
        >
          Entrar com Google
        </Botao>
      )}
      {etapa !== 'credenciais' && (
        <div className="flex flex-wrap justify-between gap-3 pt-3">
          <button
            type="button"
            className="acesso__voltar"
            disabled={enviando}
            onClick={() => trocarEtapa('credenciais')}
          >
            Voltar
          </button>
          <button
            type="button"
            className="acesso__voltar"
            disabled={enviando}
            onClick={() => trocarEtapa(etapa === 'autenticador' ? 'recuperacao' : 'autenticador')}
          >
            {etapa === 'autenticador'
              ? 'Usar código de recuperação'
              : 'Usar aplicativo autenticador'}
          </button>
        </div>
      )}
    </form>
  );
}
