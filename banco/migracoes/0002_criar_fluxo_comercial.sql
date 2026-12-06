-- Registros comerciais da equipe. A revisão protege gravações concorrentes.
CREATE TABLE controle_comercial (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  revisao INTEGER NOT NULL CONSTRAINT revisao_comercial_valida CHECK (revisao >= 0)
);
INSERT INTO controle_comercial (id, revisao) VALUES (1, 0);

CREATE TABLE etapas_do_funil (
  id TEXT PRIMARY KEY,
  nome TEXT NOT NULL,
  ordem INTEGER NOT NULL,
  situacao TEXT NOT NULL CHECK (situacao IN ('aberta', 'ganha', 'perdida'))
);
INSERT INTO etapas_do_funil (id, nome, ordem, situacao) VALUES
  ('novo', 'Novo contato', 0, 'aberta'),
  ('negociacao', 'Em negociação', 1, 'aberta'),
  ('orcamento', 'Orçamento enviado', 2, 'aberta'),
  ('resposta', 'Aguardando resposta', 3, 'aberta'),
  ('ganha', 'Ganha', 4, 'ganha'),
  ('perdida', 'Perdida', 5, 'perdida');

CREATE TABLE contatos (
  id TEXT PRIMARY KEY,
  nome TEXT NOT NULL,
  empresa TEXT NOT NULL,
  telefone TEXT NOT NULL,
  email TEXT NOT NULL,
  origem TEXT NOT NULL,
  tipo TEXT NOT NULL CHECK (tipo IN ('interessado', 'cliente')),
  criado_em TEXT NOT NULL,
  arquivado_em TEXT
);

CREATE TABLE anotacoes (
  id TEXT PRIMARY KEY,
  contato_id TEXT NOT NULL REFERENCES contatos(id),
  texto TEXT NOT NULL,
  autor TEXT NOT NULL,
  criada_em TEXT NOT NULL
);
CREATE INDEX anotacoes_por_contato ON anotacoes(contato_id, criada_em);

CREATE TABLE negociacoes (
  id TEXT PRIMARY KEY,
  contato_id TEXT NOT NULL REFERENCES contatos(id),
  etapa_id TEXT NOT NULL REFERENCES etapas_do_funil(id),
  titulo TEXT NOT NULL,
  valor_centavos INTEGER NOT NULL CHECK (valor_centavos >= 0),
  proximo_passo TEXT NOT NULL,
  motivo_perda TEXT NOT NULL,
  criada_em TEXT NOT NULL,
  encerrada_em TEXT
);
CREATE INDEX negociacoes_por_contato ON negociacoes(contato_id);
CREATE INDEX negociacoes_por_etapa ON negociacoes(etapa_id);

CREATE TABLE tarefas (
  id TEXT PRIMARY KEY,
  contato_id TEXT NOT NULL REFERENCES contatos(id),
  negociacao_id TEXT REFERENCES negociacoes(id),
  titulo TEXT NOT NULL,
  tipo TEXT NOT NULL CHECK (tipo IN ('retorno', 'ligacao', 'compromisso')),
  vencimento_em TEXT NOT NULL,
  concluida_em TEXT
);
CREATE INDEX tarefas_por_contato ON tarefas(contato_id);
CREATE INDEX tarefas_por_vencimento ON tarefas(vencimento_em);
