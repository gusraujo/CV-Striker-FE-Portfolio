# CV Striker · Frontend

Interface de uma plataforma de otimização de currículos. A demonstração inclui a página inicial, biblioteca de currículos, análise ATS, comparação com descrições de vagas e busca de vagas com dados de exemplo.

O projeto usa Next.js, React, TypeScript, Tailwind CSS e Vitest. As páginas ficam em `src/app` e a integração com a API em `src/lib/api.ts`.

## Executar localmente

Use Node.js 22.13 ou superior.

```powershell
Copy-Item .env.local.example .env.local
npm ci
npm run dev -- --hostname 127.0.0.1
```

Acesse `http://localhost:3000`. Páginas públicas e a busca de vagas de exemplo funcionam sem serviços externos de aplicação. Cadastro, login e fluxos autenticados usam o [backend de portfólio](https://github.com/gusraujo/CV-Striker-Backend-Portfolio). Para login via Google, configure um projeto Firebase próprio em frontend e backend.

`npm run test:run` executa os testes. `npm run build` valida a compilação. O formulário de contato está em modo demonstração.
