CREATE TABLE produtos_e_servicos (
  id TEXT PRIMARY KEY,
  nome TEXT NOT NULL,
  tipo TEXT NOT NULL CHECK (tipo IN ('produto', 'servico')),
  preco_centavos INTEGER NOT NULL CHECK (preco_centavos >= 0),
  situacao TEXT NOT NULL CHECK (situacao IN ('ativo', 'inativo'))
);

-- Cada item mantém a descrição e o preço praticado no momento da proposta.
CREATE TABLE orcamentos (
  id TEXT PRIMARY KEY,
  negociacao_id TEXT NOT NULL REFERENCES negociacoes(id),
  situacao TEXT NOT NULL CHECK (situacao IN ('rascunho', 'enviado', 'aceito', 'recusado')),
  itens TEXT NOT NULL CHECK (json_valid(itens) AND json_type(itens) = 'array'),
  desconto_centavos INTEGER NOT NULL CHECK (desconto_centavos >= 0),
  total_centavos INTEGER NOT NULL CHECK (total_centavos >= 0),
  criado_em TEXT NOT NULL
);
CREATE INDEX orcamentos_por_negociacao ON orcamentos(negociacao_id);
