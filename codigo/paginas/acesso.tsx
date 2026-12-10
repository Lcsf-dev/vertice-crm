import { Link as Ligacao } from '@tanstack/react-router';
import { ArrowLeft as SetaParaEsquerda, LockKeyhole as Cadeado } from 'lucide-react';
import { DefinirSenha } from '../autenticacao/definir-senha';
import { FormularioDeAcesso } from '../autenticacao/formulario-de-acesso';
import { Marca } from '../componentes/marca';

export function PaginaAcesso({
  autenticacaoDisponivel,
  googleDisponivel,
  falhaGoogle,
  definirSenha,
}: {
  autenticacaoDisponivel: boolean;
  googleDisponivel: boolean;
  falhaGoogle: boolean;
  definirSenha: boolean;
}) {
  return (
    <div className="acesso">
      <aside className="acesso__institucional">
        <Marca />
        <div className="acesso__mensagem">
          <p className="sobretitulo">VÉRTICE CRM</p>
          <p>
            Veja o próximo <em>passo.</em>
          </p>
        </div>
      </aside>

      <main id="conteudo" className="acesso__principal">
        <Ligacao className="acesso__voltar" to="/">
          <SetaParaEsquerda size={17} aria-hidden="true" /> Voltar ao início
        </Ligacao>

        <section className="acesso__formulario" aria-labelledby="titulo-acesso">
          <div className="acesso__icone">
            <Cadeado size={23} aria-hidden="true" />
          </div>
          <h1 id="titulo-acesso">{definirSenha ? 'Defina sua senha' : 'Acesse sua conta'}</h1>
          {definirSenha ? (
            <DefinirSenha />
          ) : autenticacaoDisponivel ? (
            <>
              <p className="acesso__aviso">Use o e-mail e a senha da sua conta.</p>
              <FormularioDeAcesso googleDisponivel={googleDisponivel} falhaGoogle={falhaGoogle} />
              <p className="acesso__aviso mt-3">
                Para recuperar sua senha, use o link de recuperação ou fale com o administrador.
              </p>
            </>
          ) : (
            <p className="acesso__aviso">
              O acesso está temporariamente indisponível. Explore a demonstração enquanto isso.
            </p>
          )}
          <Ligacao className="acesso__demonstracao" to="/demonstracao">
            Explorar demonstração
          </Ligacao>
        </section>
      </main>
    </div>
  );
}
