# Vértice CRM

**Veja o próximo passo.** O Vértice CRM é uma aplicação para navegador que ajuda a organizar contatos, acompanhar negociações e planejar as tarefas comerciais em um só lugar.

## 🚀 Primeira entrega

- Página inicial responsiva com uma prévia do painel usando dados ilustrativos.
- Acesso por e-mail e senha com Better Auth e sessões persistidas no D1.
- Área interna protegida e segundo fator por aplicativo autenticador para administradores.

## 🧰 Tecnologias

| Área                   | Nesta entrega                                                   |
| ---------------------- | --------------------------------------------------------------- |
| Interface              | React 19, TypeScript, Tailwind CSS 4, Radix UI e Lucide         |
| Rotas e compilação     | TanStack Start, TanStack Router e Vite 7                        |
| Ambiente de publicação | Cloudflare Workers, extensão da Cloudflare para Vite e Wrangler |
| Qualidade              | TypeScript, ESLint e Prettier                                   |

Cloudflare D1 guarda as contas e as sessões. TanStack Query e Recharts entram com as telas comerciais que consultam dados e exibem indicadores.

## 💻 Desenvolvimento

Requer Node.js 22.12 ou superior. Para preparar a primeira conta administrativa, use Node.js 24.

```powershell
npm ci
Copy-Item .dev.vars.exemplo .dev.vars
npm run banco:migrar-local
npm run desenvolver
```

Preencha o segredo em `.dev.vars` antes de iniciar. Abra o [endereço local na porta 8081](http://127.0.0.1:8081/). A tela de acesso fica em `/acesso`.

## ✅ Verificações

```powershell
npm run verificar-tipos
npm run analisar-codigo
npm run conferir-formatacao
npm run compilar
```

Os arquivos das telas ficam em `codigo/paginas`, os componentes em `codigo/componentes`, as rotas em `codigo/rotas` e a marca em `imagens`. A árvore de rotas é gerada pelo TanStack Router.

## 🗄️ Banco e acesso

A migração inicial está em `banco/migracoes`. Use `npm run banco:migrar` para aplicar migrações ao banco remoto do Vértice.

O cadastro é restrito. O responsável pelo banco pode preparar uma conta administrativa com `ferramentas/preparar-conta.ts`. Informe o nome e o e-mail como argumentos e forneça a senha pela entrada padrão com `Read-Host -MaskInput`. A ferramenta produz o SQL com o resumo criptográfico da senha.

Salve o SQL temporariamente fora do repositório, aplique com o Wrangler ao D1 do Vértice e descarte o arquivo. No primeiro acesso, o painel orienta a configuração do autenticador.

Em produção, configure `ENDERECO_PUBLICO` com a origem HTTPS do Worker e `BETTER_AUTH_SECRET` como segredo do Worker. A publicação usa `npm run publicar`.
