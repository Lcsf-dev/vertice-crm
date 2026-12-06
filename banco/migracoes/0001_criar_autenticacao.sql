-- Estrutura para contas, sessões, verificações e segundo fator do Vértice CRM.
CREATE TABLE "usuarios" (
  "id" text not null primary key,
  "nome" text not null,
  "email" text not null unique,
  "email_verificado" integer not null,
  "imagem" text,
  "criado_em" date not null,
  "atualizado_em" date not null,
  "segundo_fator_ativo" integer,
  "papel" text not null
);

CREATE TABLE "sessoes" (
  "id" text not null primary key,
  "expira_em" date not null,
  "credencial" text not null unique,
  "criada_em" date not null,
  "atualizada_em" date not null,
  "endereco_ip" text,
  "agente_do_navegador" text,
  "usuario_id" text not null references "usuarios" ("id") on delete cascade
);

CREATE TABLE "contas_de_acesso" (
  "id" text not null primary key,
  "identificador_da_conta" text not null,
  "provedor" text not null,
  "usuario_id" text not null references "usuarios" ("id") on delete cascade,
  "token_de_acesso" text,
  "token_de_renovacao" text,
  "token_de_identidade" text,
  "acesso_expira_em" date,
  "renovacao_expira_em" date,
  "escopo" text,
  "resumo_da_senha" text,
  "criada_em" date not null,
  "atualizada_em" date not null
);

CREATE TABLE "verificacoes" (
  "id" text not null primary key,
  "identificador" text not null,
  "valor" text not null,
  "expira_em" date not null,
  "criada_em" date not null,
  "atualizada_em" date not null
);

CREATE TABLE "segundos_fatores" (
  "id" text not null primary key,
  "segredo_cifrado" text not null,
  "codigos_de_recuperacao" text not null,
  "usuario_id" text not null references "usuarios" ("id") on delete cascade,
  "verificado" integer,
  "verificacoes_invalidas" integer,
  "bloqueado_ate" date
);

CREATE TABLE "limites_de_tentativas" (
  "id" text not null primary key,
  "chave" text not null unique,
  "quantidade" integer not null,
  "ultima_requisicao" bigint not null
);

CREATE INDEX "sessoes_usuario_id_idx" on "sessoes" ("usuario_id");

CREATE INDEX "contas_de_acesso_usuario_id_idx" on "contas_de_acesso" ("usuario_id");

CREATE INDEX "verificacoes_identificador_idx" on "verificacoes" ("identificador");

CREATE INDEX "segundos_fatores_segredo_cifrado_idx" on "segundos_fatores" ("segredo_cifrado");

CREATE INDEX "segundos_fatores_usuario_id_idx" on "segundos_fatores" ("usuario_id");
