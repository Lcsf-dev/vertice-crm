import { env as ambienteCloudflare } from 'cloudflare:workers';
import { configurarAutenticacao } from './configuracao-de-autenticacao';

interface AmbienteVertice {
  BANCO_VERTICE?: D1Database;
  BETTER_AUTH_SECRET?: string;
  ENDERECO_PUBLICO?: string;
}

export function obterAutenticacao() {
  const ambiente = ambienteCloudflare as AmbienteVertice;
  const banco = ambiente.BANCO_VERTICE;
  const segredo = ambiente.BETTER_AUTH_SECRET;
  const endereco = ambiente.ENDERECO_PUBLICO;
  if (!banco || !endereco || !segredo || segredo.length < 32) return null;
  return configurarAutenticacao({ banco, endereco, segredo });
}

export function obterBancoVertice() {
  return (ambienteCloudflare as AmbienteVertice).BANCO_VERTICE;
}
