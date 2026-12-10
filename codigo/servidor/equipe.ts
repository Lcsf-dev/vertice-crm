import { hashPassword as resumirSenha } from 'better-auth/crypto';
import type { ComandoDaEquipe, ContaDaEquipe, ConviteDaEquipe } from '../autenticacao/equipe';
import { ErroComercial } from '../comercial/operacoes';

const hora = 60 * 60 * 1000;
const dia = 24 * hora;

export function validarOrigem(requisicao: Request) {
  if (requisicao.headers.get('Origin') !== new URL(requisicao.url).origin) {
    throw new ErroComercial('A origem desta solicitação não foi autorizada.');
  }
}

export async function exigirAdministrador(requisicao: Request, gravacao: boolean) {
  const { exigirAcessoComercial } = await import('./acesso-comercial');
  const acesso = await exigirAcessoComercial(requisicao, gravacao);
  if (acesso.papel !== 'administrador') {
    throw new ErroComercial('Somente o administrador pode gerenciar a equipe.');
  }
  return acesso;
}

export async function listarEquipe(banco: D1Database) {
  const [contas, convites] = await banco.batch([
    banco.prepare(
      'SELECT id, nome, email, papel, acesso_revogado_em FROM usuarios ORDER BY nome, email',
    ),
    banco
      .prepare(
        "SELECT nome, email, vence_em FROM chaves_da_equipe WHERE finalidade = 'convite' AND vence_em > ? ORDER BY email",
      )
      .bind(Date.now()),
  ]);
  return {
    contas: contas.results as unknown as ContaDaEquipe[],
    convites: convites.results as unknown as ConviteDaEquipe[],
  };
}

async function resumirChave(chave: string) {
  const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(chave));
  return hexadecimal(new Uint8Array(bytes));
}

function hexadecimal(bytes: Uint8Array) {
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
}

async function gerarLink(
  banco: D1Database,
  finalidade: 'convite' | 'recuperacao',
  nome: string,
  email: string,
  usuarioId: string | null,
  duracao: number,
) {
  const chave = hexadecimal(crypto.getRandomValues(new Uint8Array(32)));
  const resumo = await resumirChave(chave);
  const resultado = await banco
    .prepare(
      `INSERT INTO chaves_da_equipe (resumo, finalidade, email, nome, usuario_id, vence_em)
       SELECT ?1, ?2, ?3, ?4, ?5, ?6
       WHERE (?2 = 'convite' AND NOT EXISTS (SELECT 1 FROM usuarios WHERE email = ?3 COLLATE NOCASE))
          OR (?2 = 'recuperacao' AND EXISTS (SELECT 1 FROM usuarios WHERE id = ?5 AND acesso_revogado_em IS NULL))
       ON CONFLICT (finalidade, email) DO UPDATE SET
         resumo = excluded.resumo, nome = excluded.nome, usuario_id = excluded.usuario_id,
         vence_em = excluded.vence_em, uso = NULL`,
    )
    .bind(resumo, finalidade, email, nome, usuarioId, Date.now() + duracao)
    .run();

  if (!resultado.meta.changes)
    throw new ErroComercial(
      finalidade === 'convite'
        ? 'Já existe uma conta com este e-mail.'
        : 'A conta precisa estar ativa para recuperar a senha.',
    );
  return chave;
}

export async function aplicarComandoDaEquipe(
  banco: D1Database,
  administradorId: string,
  comando: ComandoDaEquipe,
) {
  if (comando.acao === 'convidar') {
    return gerarLink(banco, 'convite', comando.nome, comando.email, null, dia);
  }
  if (comando.acao === 'cancelar_convite') {
    await banco
      .prepare("DELETE FROM chaves_da_equipe WHERE finalidade = 'convite' AND email = ?")
      .bind(comando.email)
      .run();
    return;
  }

  const propriaConta = comando.acao === 'preparar_recuperacao';
  const conta = await banco
    .prepare('SELECT id, nome, email, papel, acesso_revogado_em FROM usuarios WHERE id = ?')
    .bind(propriaConta ? administradorId : comando.usuarioId)
    .first<ContaDaEquipe>();
  if (!conta || (!propriaConta && conta.papel !== 'comercial' && conta.papel !== 'membro')) {
    throw new ErroComercial('Selecione uma conta comercial válida.');
  }

  if (propriaConta || comando.acao === 'recuperar') {
    return gerarLink(
      banco,
      'recuperacao',
      conta.nome,
      conta.email,
      conta.id,
      propriaConta ? 90 * dia : hora,
    );
  }

  if (comando.acao === 'reativar') {
    await banco
      .prepare(
        "UPDATE usuarios SET acesso_revogado_em = NULL WHERE id = ? AND papel IN ('comercial', 'membro')",
      )
      .bind(conta.id)
      .run();
    return;
  }
  await banco.batch([
    banco
      .prepare(
        "UPDATE usuarios SET acesso_revogado_em = ? WHERE id = ? AND papel IN ('comercial', 'membro')",
      )
      .bind(new Date().toISOString(), conta.id),
    banco
      .prepare(
        'DELETE FROM sessoes WHERE usuario_id = ?1 AND EXISTS (SELECT 1 FROM usuarios WHERE id = ?1 AND acesso_revogado_em IS NOT NULL)',
      )
      .bind(conta.id),
    banco
      .prepare(
        'DELETE FROM chaves_da_equipe WHERE usuario_id = ?1 AND EXISTS (SELECT 1 FROM usuarios WHERE id = ?1 AND acesso_revogado_em IS NOT NULL)',
      )
      .bind(conta.id),
  ]);
}

export async function concluirAcessoPorLink(banco: D1Database, chave: string, senha: string) {
  const resumo = await resumirChave(chave);
  const autorizacao = await banco
    .prepare(
      'SELECT finalidade, usuario_id FROM chaves_da_equipe WHERE resumo = ? AND vence_em > ? AND uso IS NULL',
    )
    .bind(resumo, Date.now())
    .first<{ finalidade: 'convite' | 'recuperacao'; usuario_id: string | null }>();
  const erroDeLink = 'Este link expirou, foi cancelado ou já foi usado.';
  if (!autorizacao) throw new ErroComercial(erroDeLink);

  const credencial = await resumirSenha(senha);
  const uso = crypto.randomUUID();
  const usuarioId = autorizacao.usuario_id ?? crypto.randomUUID();
  const data = new Date().toISOString();
  const etapas = [
    // O identificador de uso liga todas as gravações à mesma utilização da chave.
    banco
      .prepare(
        `UPDATE chaves_da_equipe SET uso = ?1
       WHERE resumo = ?2 AND vence_em > ?3 AND uso IS NULL AND (
         (finalidade = 'convite' AND NOT EXISTS (SELECT 1 FROM usuarios WHERE email = chaves_da_equipe.email COLLATE NOCASE))
          OR (finalidade = 'recuperacao' AND EXISTS (SELECT 1 FROM usuarios WHERE id = chaves_da_equipe.usuario_id AND acesso_revogado_em IS NULL))
       )`,
      )
      .bind(uso, resumo, Date.now()),
    banco
      .prepare(
        `INSERT INTO usuarios (id, nome, email, email_verificado, criado_em, atualizado_em, papel)
       SELECT ?1, nome, email, 0, ?2, ?2, 'comercial' FROM chaves_da_equipe
       WHERE uso = ?3 AND finalidade = 'convite'`,
      )
      .bind(usuarioId, data, uso),
    banco
      .prepare(
        `UPDATE contas_de_acesso SET resumo_da_senha = ?1, atualizada_em = ?2
       WHERE usuario_id = ?3 AND provedor = 'credential'
         AND EXISTS (SELECT 1 FROM chaves_da_equipe WHERE uso = ?4 AND finalidade = 'recuperacao')`,
      )
      .bind(credencial, data, usuarioId, uso),
    banco
      .prepare(
        `INSERT INTO contas_de_acesso
       (id, identificador_da_conta, provedor, usuario_id, resumo_da_senha, criada_em, atualizada_em)
       SELECT ?1, ?2, 'credential', ?2, ?3, ?4, ?4 FROM chaves_da_equipe
       WHERE uso = ?5 AND NOT EXISTS (SELECT 1 FROM contas_de_acesso WHERE usuario_id = ?2 AND provedor = 'credential')`,
      )
      .bind(crypto.randomUUID(), usuarioId, credencial, data, uso),
    banco
      .prepare(
        "DELETE FROM sessoes WHERE usuario_id = ?1 AND EXISTS (SELECT 1 FROM chaves_da_equipe WHERE uso = ?2 AND finalidade = 'recuperacao')",
      )
      .bind(usuarioId, uso),
    banco.prepare('DELETE FROM chaves_da_equipe WHERE uso = ?').bind(uso),
  ];
  const [resultado] = await banco.batch(etapas);
  if (resultado.meta.changes !== 1) throw new ErroComercial(erroDeLink);
}
