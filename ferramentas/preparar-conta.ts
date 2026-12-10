import { randomBytes } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { configurarAutenticacao } from '../codigo/servidor/configuracao-de-autenticacao.ts';

const [, , nome, email] = process.argv;
if (!nome?.trim() || !email?.trim()) {
  throw new Error('Informe o nome e o e-mail da conta administrativa.');
}

process.stdin.setEncoding('utf8');
let entrada = '';
for await (const parte of process.stdin) {
  entrada += parte;
  if (entrada.length > 256) throw new Error('A senha informada excede o limite.');
}
const senha = entrada.replace(/\r?\n$/, '');
if (senha.length < 12 || senha.length > 128) {
  throw new Error('A senha precisa ter de 12 a 128 caracteres.');
}

const banco = new DatabaseSync(':memory:');
try {
  banco.exec(
    readFileSync(
      new URL('../banco/migracoes/0001_criar_autenticacao.sql', import.meta.url),
      'utf8',
    ),
  );
  banco.exec(
    readFileSync(
      new URL('../banco/migracoes/0004_gerenciar_acessos_da_equipe.sql', import.meta.url),
      'utf8',
    ),
  );
  const autenticacao = configurarAutenticacao({
    banco,
    endereco: 'http://127.0.0.1:8081',
    segredo: randomBytes(32).toString('base64url'),
    permitirCadastro: true,
  });
  const { user: usuario } = await autenticacao.api.signUpEmail({
    body: { name: nome.trim(), email: email.trim(), password: senha },
  });

  banco.prepare("UPDATE usuarios SET papel = 'administrador' WHERE id = ?").run(usuario.id);

  // O SQL contém somente o resumo criptográfico da senha, junto dos dados da conta.
  for (const tabela of ['usuarios', 'contas_de_acesso']) {
    const colunaVinculo = tabela === 'usuarios' ? 'id' : 'usuario_id';
    const linha = banco
      .prepare('SELECT * FROM ' + tabela + ' WHERE ' + colunaVinculo + ' = ?')
      .get(usuario.id);
    if (!linha) throw new Error('A configuração da conta ficou incompleta.');
    const colunas = Object.keys(linha).join(', ');
    const valores = Object.values(linha).map(formatarValorSQL).join(', ');
    console.log('INSERT INTO ' + tabela + ' (' + colunas + ') VALUES (' + valores + ');');
  }
} finally {
  banco.close();
}

function formatarValorSQL(valor: unknown) {
  if (valor === null) return 'NULL';
  if (typeof valor === 'number' || typeof valor === 'bigint') return String(valor);
  if (typeof valor === 'string') return "'" + valor.replaceAll("'", "''") + "'";
  throw new Error('O banco retornou um tipo inesperado.');
}
