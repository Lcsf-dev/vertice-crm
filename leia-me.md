# Vértice CRM

**Veja o próximo passo.** O Vértice CRM é uma aplicação web para organizar contatos, acompanhar negociações e planejar as tarefas comerciais em um só lugar.

## 🚀 Primeira entrega

- Página inicial responsiva com uma prévia do painel usando dados ilustrativos.
- Tela de acesso com navegação para a prévia. O login fica disponível na etapa de autenticação.
- Configuração para compilar e executar com Cloudflare Workers.

## 🧰 Tecnologias

| Área                   | Nesta entrega                                                 |
| ---------------------- | ------------------------------------------------------------- |
| Interface              | React 19, TypeScript, Tailwind CSS 4, Radix UI e Lucide       |
| Rotas e compilação     | TanStack Start, TanStack Router e Vite 7                      |
| Ambiente de publicação | Cloudflare Workers, plugin da Cloudflare para Vite e Wrangler |
| Qualidade              | TypeScript, ESLint e Prettier                                 |

Cloudflare D1 e Better Auth entram na etapa de autenticação. TanStack Query e Recharts entram com as telas que consultam dados e exibem indicadores.

## 💻 Desenvolvimento

Requer Node.js 22.12 ou superior.

```powershell
npm ci
npm run dev
```

Abra [localhost na porta 8081](http://127.0.0.1:8081/). A tela de acesso fica em `/acesso`.

## ✅ Verificações

```powershell
npm run typecheck
npm run lint
npm run format:check
npm run build
```

Os arquivos das telas ficam em `codigo/paginas`, os componentes em `codigo/componentes`, as rotas em `codigo/rotas` e a marca em `imagens`. A árvore de rotas é gerada pelo TanStack Router.
