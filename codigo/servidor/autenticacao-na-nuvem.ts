import { env as ambienteCloudflare } from 'cloudflare:workers';
import { configurarAutenticacao } from './configuracao-de-autenticacao';

interface AmbienteVertice {
  BANCO_VERTICE?: D1Database;
  BETTER_AUTH_SECRET?: string;
  ENDERECO_PUBLICO?: string;
  GOOGLE_IDENTIFICADOR?: string;
  GOOGLE_SEGREDO?: string;
}

export function obterCredenciaisGoogle() {
  const ambiente = ambienteCloudflare as AmbienteVertice;
  const identificador = ambiente.GOOGLE_IDENTIFICADOR?.trim();
  const segredo = ambiente.GOOGLE_SEGREDO?.trim();
  return identificador && segredo ? { identificador, segredo } : undefined;
}

export function obterAutenticacao() {
  const ambiente = ambienteCloudflare as AmbienteVertice;
  const banco = ambiente.BANCO_VERTICE;
  const segredo = ambiente.BETTER_AUTH_SECRET;
  const endereco = ambiente.ENDERECO_PUBLICO;
  if (!banco || !endereco || !segredo || segredo.length < 32) return null;
  return configurarAutenticacao({ banco, endereco, segredo, google: obterCredenciaisGoogle() });
}

export function obterBancoVertice() {
  return (ambienteCloudflare as AmbienteVertice).BANCO_VERTICE;
}
