import { useEffect as usarEfeito, useState as usarEstado } from 'react';
import type { FormEvent as EventoFormulario } from 'react';
import { Botao } from '../componentes/botao';
import { definirSenhaPorLink } from './equipe';

export function DefinirSenha() {
  const [chave, definirChave] = usarEstado<string>();
  const [enviando, definirEnvio] = usarEstado(false);
  const [concluido, definirConclusao] = usarEstado(false);
  const [erro, definirErro] = usarEstado('');

  usarEfeito(() => {
    const entrada = new URLSearchParams(window.location.hash.slice(1)).get('chave') ?? '';
    definirChave(entrada);
  }, []);

  async function enviar(evento: EventoFormulario<HTMLFormElement>) {
    evento.preventDefault();
    if (!chave) return;
    const dados = new FormData(evento.currentTarget);
    const senha = String(dados.get('senha') ?? '');
    if (senha !== dados.get('confirmacao')) {
      definirErro('As senhas precisam ser iguais.');
      return;
    }

    definirEnvio(true);
    definirErro('');
    try {
      const resposta = await definirSenhaPorLink({ data: { chave, senha } });
      if (resposta.sucesso) {
        window.history.replaceState(null, '', '/acesso?definirSenha=1');
        definirConclusao(true);
      } else {
        definirErro(resposta.mensagem);
      }
    } catch {
      definirErro('Não foi possível salvar sua senha. Tente novamente.');
    } finally {
      definirEnvio(false);
    }
  }

  if (concluido) {
    return (
      <>
        <p className="acesso__aviso" role="status">
          Senha salva. Entre com seu e-mail e a nova senha.
        </p>
        <Botao comoFilho className="w-full">
          <a href="/acesso">Ir para a tela de acesso</a>
        </Botao>
      </>
    );
  }
  if (chave === undefined) return <p role="status">Carregando link…</p>;
  if (!/^[a-f0-9]{64}$/.test(chave)) {
    return (
      <p className="acesso__aviso" role="alert">
        Abra o link completo de convite ou recuperação.
      </p>
    );
  }

  return (
    <form onSubmit={enviar} aria-busy={enviando}>
      <p className="acesso__aviso">Use uma senha de 12 a 128 caracteres.</p>
      <label className="campo">
        Nova senha
        <input
          type="password"
          name="senha"
          autoComplete="new-password"
          required
          minLength={12}
          maxLength={128}
        />
      </label>
      <label className="campo">
        Confirme a senha
        <input
          type="password"
          name="confirmacao"
          autoComplete="new-password"
          required
          minLength={12}
          maxLength={128}
        />
      </label>
      {erro && (
        <p className="acesso__aviso" role="alert">
          {erro}
        </p>
      )}
      <Botao type="submit" className="w-full" disabled={enviando}>
        {enviando ? 'Salvando…' : 'Salvar senha'}
      </Botao>
    </form>
  );
}
