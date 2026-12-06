import { betterAuth as criarAutenticacao } from 'better-auth';
import type { BetterAuthOptions as OpcoesBetterAuth } from 'better-auth';
import { twoFactor as configurarSegundoFator } from 'better-auth/plugins';

type ConfiguracaoDeAutenticacao = {
  banco: NonNullable<OpcoesBetterAuth['database']>;
  endereco: string;
  segredo: string;
  permitirCadastro?: boolean;
};

export function configurarAutenticacao({
  banco,
  endereco,
  segredo,
  permitirCadastro = false,
}: ConfiguracaoDeAutenticacao) {
  return criarAutenticacao({
    appName: 'Vértice CRM',
    baseURL: endereco,
    basePath: '/api/autenticacao',
    secret: segredo,
    database: banco,
    emailAndPassword: {
      enabled: true,
      disableSignUp: !permitirCadastro,
      minPasswordLength: 12,
      maxPasswordLength: 128,
    },
    session: {
      modelName: 'sessoes',
      expiresIn: 8 * 60 * 60,
      disableSessionRefresh: true,
      fields: {
        expiresAt: 'expira_em',
        token: 'credencial',
        createdAt: 'criada_em',
        updatedAt: 'atualizada_em',
        ipAddress: 'endereco_ip',
        userAgent: 'agente_do_navegador',
        userId: 'usuario_id',
      },
    },
    user: {
      modelName: 'usuarios',
      fields: {
        name: 'nome',
        emailVerified: 'email_verificado',
        image: 'imagem',
        createdAt: 'criado_em',
        updatedAt: 'atualizado_em',
      },
      additionalFields: {
        papel: { type: 'string', defaultValue: 'membro', input: false },
      },
    },
    account: {
      modelName: 'contas_de_acesso',
      fields: {
        accountId: 'identificador_da_conta',
        providerId: 'provedor',
        userId: 'usuario_id',
        accessToken: 'token_de_acesso',
        refreshToken: 'token_de_renovacao',
        idToken: 'token_de_identidade',
        accessTokenExpiresAt: 'acesso_expira_em',
        refreshTokenExpiresAt: 'renovacao_expira_em',
        scope: 'escopo',
        password: 'resumo_da_senha',
        createdAt: 'criada_em',
        updatedAt: 'atualizada_em',
      },
    },
    verification: {
      modelName: 'verificacoes',
      fields: {
        identifier: 'identificador',
        value: 'valor',
        expiresAt: 'expira_em',
        createdAt: 'criada_em',
        updatedAt: 'atualizada_em',
      },
    },
    rateLimit: {
      enabled: true,
      storage: 'database',
      modelName: 'limites_de_tentativas',
      fields: { key: 'chave', count: 'quantidade', lastRequest: 'ultima_requisicao' },
    },
    advanced: {
      cookiePrefix: 'vertice',
      useSecureCookies: new URL(endereco).protocol === 'https:',
      ipAddress: { ipAddressHeaders: ['cf-connecting-ip'] },
    },
    plugins: [
      configurarSegundoFator({
        twoFactorTable: 'segundos_fatores',
        twoFactorCookieMaxAge: 5 * 60,
        schema: {
          user: { fields: { twoFactorEnabled: 'segundo_fator_ativo' } },
          twoFactor: {
            fields: {
              secret: 'segredo_cifrado',
              backupCodes: 'codigos_de_recuperacao',
              userId: 'usuario_id',
              verified: 'verificado',
              failedVerificationCount: 'verificacoes_invalidas',
              lockedUntil: 'bloqueado_ate',
            },
          },
        },
      }),
    ],
  });
}
