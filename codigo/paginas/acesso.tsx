import { Link } from '@tanstack/react-router';
import { ArrowLeft, ArrowRight, Eye, LockKeyhole } from 'lucide-react';
import { Botao } from '../componentes/botao';
import { Marca } from '../componentes/marca';

export function PaginaAcesso() {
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
        <Link className="acesso__voltar" to="/">
          <ArrowLeft size={17} aria-hidden="true" /> Voltar ao início
        </Link>

        <section className="acesso__formulario" aria-labelledby="titulo-acesso">
          <div className="acesso__icone">
            <LockKeyhole size={23} aria-hidden="true" />
          </div>
          <h1 id="titulo-acesso">Acesse sua conta</h1>
          <p id="aviso-acesso" className="acesso__aviso">
            O login estará disponível após a configuração da autenticação. Confira a prévia com
            dados ilustrativos.
          </p>

          <div className="campo">
            <label htmlFor="email">E-mail</label>
            <input id="email" type="email" placeholder="voce@empresa.com.br" disabled />
          </div>
          <div className="campo">
            <label htmlFor="senha">Senha</label>
            <div className="campo__senha">
              <input id="senha" type="password" placeholder="Sua senha" disabled />
              <Eye className="campo__alternar" size={18} aria-hidden="true" />
            </div>
          </div>
          <Botao type="button" disabled aria-describedby="aviso-acesso">
            Entrar <ArrowRight size={17} aria-hidden="true" />
          </Botao>
          <Link className="acesso__demonstracao" to="/" hash="demonstracao">
            Ver prévia do produto <ArrowRight size={16} aria-hidden="true" />
          </Link>
        </section>
      </main>
    </div>
  );
}
