export const initialSchema = `
CREATE TABLE integridade (chave TEXT PRIMARY KEY) STRICT;
CREATE TABLE leads (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  request_hash TEXT NOT NULL UNIQUE,
  payload_hash TEXT NOT NULL,
  phone_key TEXT NOT NULL,
  nome TEXT NOT NULL, telefone TEXT NOT NULL,
  finalidade TEXT NOT NULL CHECK(finalidade IN ('teste','orcamento')),
  versao TEXT NOT NULL, origem TEXT NOT NULL, demo TEXT NOT NULL,
  categoria TEXT NOT NULL, necessidade TEXT NOT NULL,
  etapa TEXT NOT NULL DEFAULT 'novo', recebido INTEGER, qualificado INTEGER,
  criado INTEGER NOT NULL, atualizado INTEGER NOT NULL
) STRICT;
CREATE INDEX lead_created ON leads(criado DESC);
CREATE INDEX lead_number ON leads(phone_key);
CREATE TABLE tentativas (
  lead INTEGER NOT NULL REFERENCES leads(id) ON DELETE CASCADE,
  tipo TEXT NOT NULL CHECK(tipo IN ('teste','aviso')),
  estado TEXT NOT NULL, codigo INTEGER, duracao INTEGER, referencia TEXT,
  PRIMARY KEY(lead, tipo)
) STRICT;
CREATE TABLE bloqueios (chave TEXT PRIMARY KEY, criado INTEGER NOT NULL) STRICT;
CREATE TABLE limites (escopo TEXT NOT NULL, unidades INTEGER NOT NULL, expira INTEGER NOT NULL) STRICT;
CREATE INDEX limite_escopo ON limites(escopo, expira);
CREATE INDEX limite_expira ON limites(expira);
CREATE TABLE sessoes (chave TEXT PRIMARY KEY, expira INTEGER NOT NULL) STRICT;
CREATE TABLE auditoria (quando INTEGER NOT NULL, acao TEXT NOT NULL, alvo INTEGER) STRICT;
CREATE TABLE metricas (
  dia TEXT NOT NULL, evento TEXT NOT NULL, origem TEXT NOT NULL, demo TEXT NOT NULL,
  total INTEGER NOT NULL, PRIMARY KEY(dia, evento, origem, demo)
) STRICT;
CREATE TABLE piloto (
  unico INTEGER PRIMARY KEY CHECK(unico = 1),
  quando INTEGER NOT NULL, estado TEXT NOT NULL, codigo INTEGER
) STRICT;
`;
