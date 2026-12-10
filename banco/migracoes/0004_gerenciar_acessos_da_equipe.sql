-- Permite revogar acessos e emitir links de uso único para convite e recuperação.
ALTER TABLE usuarios ADD COLUMN acesso_revogado_em TEXT;

CREATE TABLE chaves_da_equipe (
  resumo TEXT PRIMARY KEY NOT NULL,
  finalidade TEXT NOT NULL CHECK (finalidade IN ('convite', 'recuperacao')),
  email TEXT NOT NULL COLLATE NOCASE,
  nome TEXT NOT NULL,
  usuario_id TEXT REFERENCES usuarios(id) ON DELETE CASCADE,
  vence_em INTEGER NOT NULL,
  uso TEXT,
  UNIQUE (finalidade, email),
  CHECK ((finalidade = 'convite') = (usuario_id IS NULL))
);
