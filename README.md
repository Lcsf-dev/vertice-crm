# Vértice CRM

**Veja o próximo passo.** O Vértice CRM organiza contatos, negociações, propostas e compromissos comerciais.

![Página inicial do Vértice CRM com a prévia do painel comercial](./imagens/pagina-inicial.png)

## 🌐 Versão publicada

O [Vértice CRM](https://vertice-crm.gestaopro.workers.dev/) está publicado no Cloudflare Workers. Para testar o fluxo comercial sem conta, abra a [demonstração](https://vertice-crm.gestaopro.workers.dev/demonstracao). Para entrar com uma conta, use a [tela de acesso](https://vertice-crm.gestaopro.workers.dev/acesso).

## 🚀 Executar e abrir a demonstração

Requer Node.js 22.12 ou superior.

```powershell
npm ci
npm run desenvolver
```

Abra [o endereço local na porta 8081](http://127.0.0.1:8081/) e escolha **Explorar demonstração**, na página inicial ou na tela de acesso. Também é possível abrir [a demonstração diretamente](http://127.0.0.1:8081/demonstracao).

A demonstração usa fichas fictícias e guarda os registros no navegador. **Restaurar demonstração** repõe os exemplos e apaga as alterações da demonstração naquele navegador. O modo funciona sem conta, segredo, configuração da autenticação ou migração do D1. Use somente dados fictícios nele. Os exemplos têm endereços de e-mail reservados e os campos de telefone começam vazios.

### Conferir o fluxo principal

1. Em **Contatos**, cadastre **Ana** como interessada.
2. Abra a ficha de Ana e crie uma negociação chamada **30 camisas**.
3. No **Funil de vendas**, abra o cartão pelo título ou pelos três pontos, escolha **Orçamento enviado** e salve a etapa. No computador, também é possível arrastar o cartão entre etapas abertas.
4. Abra novamente o cartão, escolha **Agendar retorno** e salve o compromisso.
5. Em **Visão geral**, confira o compromisso na agenda comercial.
6. Volte ao cartão e salve a etapa **Ganha**. Ana passa a **Cliente** na mesma ficha.

### Usar a área comercial

- Em **Visão geral**, o período controla os negócios ganhos e o gráfico de vendas acumuladas pela data de encerramento. A comparação considera os mesmos dias em quantidade, imediatamente antes do intervalo selecionado. O funil, os valores em aberto e os atrasos mostram a situação atual.
- A **busca global** abre pela lupa ou por Ctrl+K (⌘+K no Mac). Ela pesquisa contatos, negociações, tarefas, catálogo e orçamentos nos dados já carregados.
- Em **Contatos**, use as abas da ficha para consultar o histórico, escrever anotações e abrir negociações. No celular, **Voltar à lista** preserva a busca e o filtro.
- Em **Agenda**, alterne entre lista, semana e mês. Selecione uma data para ver os compromissos do dia.
- Em **Configurações → Aparência**, escolha o tema claro, escuro ou automático. O navegador guarda a preferência de tema e o estado do menu lateral.

## ✅ Funcionalidades desta versão

- **Contatos** com cadastro, busca, filtros, arquivamento, ficha, anotações e histórico. Na área autenticada, números válidos podem abrir o WhatsApp com mensagem opcional. O usuário confirma o envio no próprio WhatsApp.
- **Importação de contatos por CSV** com prévia, revisão dos dados antes de importar e identificação de duplicatas.
- **Cadastro de contato com retorno** em um único formulário, com o compromisso vinculado à ficha cadastrada.
- **Prospecção** com interessados ativos, prioridade para retornos atrasados e atalhos para a ficha e a agenda.
- **Funil** com negociações vinculadas aos contatos, valores, próximos passos e mudança de etapa pelo seletor. Negociações podem ser ganhas ou perdidas, com motivo opcional.
- **Agenda e painel** com retornos, ligações e compromissos, reagendamento, conclusão e indicadores calculados a partir dos registros.
- **Catálogo e orçamentos** com produtos e serviços ativos ou inativos, propostas vinculadas a negociações, itens, descontos e situação. O orçamento guarda a descrição e o preço usados em cada item.
- **PDF de orçamentos** para baixar uma cópia da proposta com itens, quantidades, preços, desconto e total.
- **Relatórios** com período por data de encerramento, valor ganho, conversão e motivos de perda. A conversão é ganhas ÷ (ganhas + perdidas). A venda é a negociação ganha.
- **Configurações** com organização das etapas abertas do funil e descrição dos papéis Administrador e Comercial. O servidor verifica sessão, segundo fator administrativo e autorização para editar etapas.

A prévia da página inicial continua ilustrativa. Cadastro autônomo de contas, transcrição, sincronização com o WhatsApp, pagamentos e emissão fiscal estão fora desta entrega.

## 🗄️ Área autenticada e banco

A aplicação usa React 19, TypeScript, TanStack Start e Router, Vite 7, Tailwind CSS 4, Radix UI, Lucide, Better Auth, Cloudflare Workers e D1.

Para testar a área autenticada localmente, copie `.dev.vars.exemplo` para `.dev.vars`, preencha `BETTER_AUTH_SECRET` com um segredo próprio de pelo menos 32 caracteres, confirme `ENDERECO_PUBLICO` e rode `npm run banco:migrar-local`. A pasta `banco/migracoes` contém a sequência de migrações. A base autenticada usa um banco de equipe. Contas previamente provisionadas com o papel legado `membro` usam as permissões de Comercial.

Em **Configurações → Equipe e acessos**, um administrador pode convidar usuários comerciais, cancelar convites, revogar ou reativar acessos e emitir links de recuperação de senha. Compartilhe os convites e links de equipe por um canal privado. Os links são de uso único, e a recuperação encerra as sessões anteriores sem desativar o segundo fator. O administrador pode gerar e guardar seu próprio link de emergência durante uma sessão autenticada.

O cadastro de contas é restrito. O responsável pelo banco pode preparar uma primeira conta administrativa com `ferramentas/preparar-conta.ts` no Node.js 24, fornecendo o nome e o e-mail como argumentos e a senha pela entrada padrão. O SQL contém o resumo criptográfico da senha. Guarde-o temporariamente fora do projeto e aplique-o somente ao banco escolhido. No primeiro acesso, o painel orienta a configuração do aplicativo autenticador.

O botão **Entrar com Google** fica disponível quando `GOOGLE_IDENTIFICADOR` e `GOOGLE_SEGREDO` estão configurados no Worker. Cadastre `https://vertice-crm.gestaopro.workers.dev/api/autenticacao/callback/google` como URI de redirecionamento autorizado no cliente OAuth do Google e guarde o segredo no Cloudflare. O Google só permite o acesso de contas comerciais previamente cadastradas com o mesmo e-mail verificado. Administradores e usuários com segundo fator ativo entram com a senha e o aplicativo autenticador.

A implantação da versão comercial e as migrações remotas dependem de autorização. Em produção, `ENDERECO_PUBLICO` aponta para a origem HTTPS do Worker e `BETTER_AUTH_SECRET` fica nos segredos do Worker.

## 🔎 Verificações

```powershell
npm run verificar-tipos
npm run analisar-codigo
npm run conferir-formatacao
npm run compilar
```

As telas ficam em `codigo/paginas` e `codigo/comercial/telas`, a navegação em `codigo/rotas` e as consultas ao D1 em `codigo/servidor`. A árvore de rotas é gerada pelo TanStack Router.
