# Configuração — Viva Belle Imobiliária

## Estado e requisitos

Projeto React 19/Vite 8, na pasta principal `D:\Imobiliaria`. Use Node.js compatível com o Vite instalado: **20.19+ na série 20 ou 22.12+**. Instale as dependências com `npm ci`.

O Supabase existente é `kgmbdsamqczrkcphopbd`. A migração CRM `supabase/migrations/20261201_existing_project_crm.sql` já foi aplicada com autorização. Não executar `schema.sql` ou scripts históricos como configuração final, nem apontar testes destrutivos para o projeto real. Não aplicar a nova migração de proprietários em produção ou fazer deploy sem aprovação específica.

A fonte de verdade para publicação é [PREPARACAO_PUBLICACAO.md](./PREPARACAO_PUBLICACAO.md). O roteiro do novo fluxo fica em [CAPTACAO_PROPRIETARIOS.md](./CAPTACAO_PROPRIETARIOS.md).

## Configuração local

Preserve o `.env.local` existente, ignorado pelo Git. Em uma cópia nova, use `.env.example` como referência e preencha:

```env
VITE_SUPABASE_URL=https://SEU-PROJETO.supabase.co
VITE_SUPABASE_ANON_KEY=CHAVE_PUBLICAVEL_OU_ANON
VITE_SITE_URL=http://127.0.0.1:5173
VITE_OWNER_INTAKE_ENABLED=false
```

Nunca use chave `service_role`, chave secreta, senha do banco ou credencial de SMTP em variáveis `VITE_`. O build rejeita chaves de servidor no frontend. Para produção, `VITE_SITE_URL` precisa ser o domínio HTTPS real.

```powershell
npm ci
npm run dev -- --host 127.0.0.1 --port 5173 --strictPort
```

Acesso local: `http://127.0.0.1:5173`. O painel fica em `/admin/login`; utilize a conta existente, sem criar ou promover administradores por suposição. Recuperação de senha depende da configuração de Auth e entrega de e-mail. Não é necessário transferir senhas entre computadores pelo repositório.

## Demonstração isolada opcional

A demonstração só existe no desenvolvimento sem backend configurado. Para abrir uma segunda instância sem alterar o `.env.local`, use **outro terminal PowerShell**, com variáveis restritas àquele processo:

```powershell
$env:VITE_SUPABASE_URL=''
$env:VITE_SUPABASE_ANON_KEY=''
$env:VITE_GA_MEASUREMENT_ID=''
npm run dev -- --host 127.0.0.1 --port 5174 --strictPort
```

Abra `http://127.0.0.1:5174`. Os botões de demonstração preenchem credenciais fictícias; clique em Acessar Painel. Os dados ficam apenas no navegador dessa origem, separados da porta 5173. Isso não valida o backend real. Produção sem backend não concede acesso demo nem confirma envios.

## Testes

```powershell
npm run test:unit
npm run test:security
npm run test:e2e
npm run lint
npm run build
npm run check:publish
```

- Unitários: regras de dados, dinheiro, CSV, configuração e reenvios.
- Segurança: PostgreSQL isolado PGlite com papéis e interfaces Auth/Storage de teste, sem conexão com produção.
- Navegador: Playwright inicia instâncias próprias nas portas 5190–5192. Usa demonstração, produção sem backend e interceptação de contratos HTTP. O preview usa `dist-e2e/`.
- No Windows, usa o Chrome instalado. Em outro ambiente, informe `PLAYWRIGHT_CHROME_PATH` ou instale o navegador do Playwright.
- Guarde logs redirecionados fora de `test-results/`, pois o Playwright limpa essa pasta antes de executar.
- `check:publish` faz consultas de leitura e pode falhar por requisitos externos. Não significa que uma migração tenha sido aplicada ou que e-mail tenha sido entregue.

## Proprietários: ativação somente após homologação

O código novo reutiliza o formulário da página inicial e o CRM. Tem chave de reenvio, aviso único, responsável, prazo, lembrete interno cancelável e primeira resposta em rascunho. O consentimento para contato não autoriza anúncio ou fotos.

`supabase/migrations/20261202_owner_intake.sql` é uma proposta local não aplicada ao projeto real. Começa desativada no banco e depende de `VITE_OWNER_INTAKE_ENABLED=true` na instância de homologação. Não habilitar essa opção no site principal antes de preparar o esquema e validar o fluxo real.

Em um projeto separado, preparar o esquema existente revisado, aplicar a proposta, configurar responsável ativo ou rodízio, prazo/cota e ativar pelo painel. Validar os critérios de [CAPTACAO_PROPRIETARIOS.md](./CAPTACAO_PROPRIETARIOS.md), inclusive permissões, reenvios concorrentes, revogação de consentimento, documentos, Auth e e-mail para destinatário autorizado. Publicação continua manual, com revisão e autorizações separadas. Nenhum pagamento ou envio de mensagem é automatizado.

## Preparação de produção

1. Preencher no painel os dados empresariais reais: nome, CRECI jurídico, CNPJ, canais, endereço e critérios de conservação de dados. Não inventar valores para passar a checagem.
2. Substituir imagens demonstrativas por fotos autorizadas dos imóveis e revisar conteúdo/identidade.
3. Definir domínio HTTPS, configurar `VITE_SITE_URL` e os retornos exatos de Auth para cadastro e redefinição de senha.
4. Configurar SMTP, validar confirmação e recuperação com destinatário autorizado e exigir confirmação de e-mail no Auth.
5. Validar contas de corretor por papel/status e documentos privados, além dos fluxos reais pendentes.
6. Executar as verificações e revisar os bloqueios. Só após aprovação específica, configurar a hospedagem (destino previsto: Vercel), build `npm run build`, saída `dist`.

Este guia não autoriza deploy. O build gera robots/sitemap com o domínio configurado e não usa domínio fictício como substituição. Google Analytics é opcional via `VITE_GA_MEASUREMENT_ID` e só carrega após consentimento de estatísticas.

O plano [Vercel Hobby](https://vercel.com/docs/plans/hobby) é restrito a uso pessoal não comercial; validar plano ou alternativa adequada à operação antes de contratar/publicar. O usuário escolheu aguardar consulta ao CRECISP sobre a marca e o enquadramento como pessoa física antes de comprar domínio e publicar. Não preencher CNPJ ou endereço fictícios para satisfazer a versão atual do verificador.

## Operação e diagnóstico

- Erro de conexão não libera demonstração em um site configurado: verifique URL/chave publicável, estado do projeto Supabase e políticas de acesso.
- Não confirme atendimento ao visitante quando a gravação falhar. O formulário preserva os campos para tentar novamente.
- Exclusão de anúncio ainda não limpa automaticamente as fotos no Storage. Planejar limpeza de objetos sem referência, preservando imagens compartilhadas/legadas.
- Fotos de anúncio são públicas; documentos profissionais ficam no bucket privado e usam links temporários.
- Não envie mensagens a clientes durante testes. Use registros fictícios identificados e escopo de limpeza autorizado.
