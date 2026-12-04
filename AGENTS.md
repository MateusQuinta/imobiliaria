# Agent Notes - Viva Belle Imobiliária

## Project Overview

Site imobiliário React + Vite para Viva Belle Imobiliária (médio/alto padrão em São Paulo).

## Build Commands

```bash
# Development
npm run dev

# Production build
npm run build

# Preview production build
npm run preview

# Lint
npm run lint
```

## Dependencies Installed

- `@supabase/supabase-js` - SDK do Supabase para backend
- `react-hot-toast` - Toast notifications
- `react-helmet-async` - SEO com meta tags dinâmicas

## Key Technical Decisions

### Backend: Supabase
- Revisão mais recente a partir de a251a19: check:publish ajustado para CRECI F sem CNPJ/escritório; continua bloqueado por 11 alertas. Interface distingue CRECI do responsável/empresa e evita CPF no campo CNPJ antes do envio, sem alegar restrição nova na API ou validação cadastral. Formato alfanumérico de CNPJ aceito; não valida dígitos/inscrição. Unitários atuais: 22; quatro E2E direcionados aprovados, dois novos (88 casos cobertos junto à suíte anterior de 86). SQL não alterado, 45 testes anteriores. Build aprovado e lint saída 0 com 74 avisos. Consulta CRECISP em rascunho não enviado; marca continua somente prévia. Browser permanece em handoff de senha, sem retorno da titular: não fazer CUA até ela devolver controle.
- Continuação atual a partir de e70cc4f: `20261203_public_lead_intake.sql` preparada/testada apenas isoladamente, não aplicada remotamente. RPC de contatos/interesses valida e deduplica, limita por contato e fecha INSERT direto, preservando CRM/owner RPC; exige `VITE_PUBLIC_LEAD_RPC_ENABLED=true` só após migrar/homologar. Browser conectado em handoff de senha: não fazer CUA até a titular devolver controle. Resultados finais desta continuação: 18 unitários, 45 de permissões e 86 de navegador aprovados; build aprovado; lint saída 0 com 74 avisos. Check:publish bloqueado por 13 alertas, incluindo requisitos legados a revisar para PF. Testes atuais e limites em `AUDITORIA_SEGURANCA_20261203.md`; plano de ativação/backup em `PLANO_ATIVACAO_PRODUCAO.md`. Não considerar cota por telefone como proteção completa contra abuso.
- Auditoria atual 03/12/2026: leia `AUDITORIA_SEGURANCA_20261203.md`; contagens/pendências anteriores abaixo são históricas. Guarda de identidade e projeção `property_catalog` aplicadas somente à homologação, com teste SQL real revertido e API anônima 200/401/400. Produção ainda exige aprovação específica para owner_intake + as duas correções. `VITE_PUBLIC_CATALOG_VIEW_ENABLED=true` exige migração correspondente; falha da view não retorna à tabela privada. Duas conexões SQL reais confirmaram bloqueio de publicação concorrente à revogação (espera 19,811688s). Não confundir com duas contas no navegador. Recuperação de homologação aguarda entrada manual da nova senha, sem copiar credenciais. Segurança isolada atual: 37 casos; unitários: 14; navegador: 81 aprovados na suíte completa final. Build aprovado; lint saída 0 com 74 avisos. Publicação bloqueada, não prometer segurança absoluta nem afirmar que só falta domínio.
- Rodada real de homologação autorizada em 03/12/2026: convite entregue/aceito, pendente bloqueado, admin funcional, corretor responsável atendeu e não abriu configurações, suspenso bloqueado; conta restaurada admin/active. Formulário anônimo/reenvio: um lead/aviso, prazo de uma hora, rascunho e atendimento com lembrete cancelado após recarga. Falha remota manteve campos e não criou lead. Autorizações fictícias separadas e revogadas; rascunho preparado sem salvar. SQL em transação revertida recusou publicação sem consentimentos. Estado final: um lead/aviso fictícios, zero imóveis/comissões. Inventário `validacao-homologacao.local` ignorado. Não alegar teste multissessão ou validação de CRECI. Relatório atual em `supabase/staging/VALIDACAO_20261203.md`; notas anteriores de contas/fluxo pendentes são históricas. Produção preservada.
- Homologação criada pelo usuário em 03/12/2026: `gbdhtzofzycpfqbaokdy`, `vivabelle-homologacao`. Base `supabase/staging/empty-project-base.sql` e duas migrações aplicadas ali em uma transação; sucesso e 11 tabelas com RLS, documentos privados e zero dados/contas conferidos. NÃO aplicar a base vazia em projeto existente. Produção `kgmbdsamqczrkcphopbd` preservada, sem migração owner_intake. Iniciar homologação com `npm run dev:staging` (5175), configuração ignorada `.env.homologacao.local`; guarda bloqueia URL operacional e foi testada. Auth usa 127.0.0.1:5175 e dois retornos exatos. Captação ainda desativada; faltam contas/papéis e fluxo real. Segurança isolada agora 34 casos aprovados. Detalhes em `supabase/staging/README.md`; notas anteriores de ausência de homologação são históricas.
- PostgreSQL + Auth + Storage + Edge Functions
- Migração aplicada ao projeto existente em 02/12/2026: `supabase/migrations/20261201_existing_project_crm.sql`.
- Tabelas operacionais: properties, admin_users, leads, visits, commissions, audit_logs, agency_settings. Tabelas antigas de contato foram preservadas.
- `schema.sql` e os demais scripts históricos não devem ser executados como configuração final.
- Demonstração local somente em desenvolvimento, se Supabase não configurado. Não simular sucesso de envios em produção.
- Revisão e limites reais em `PREPARACAO_PUBLICACAO.md`. Migração/SQL e sessão administrativa real passaram, incluindo foto, rascunho, CRM, visita, comissão e saída. Os registros fictícios autorizados foram removidos. Documentos privados, sessões de corretor, entrega de e-mail e o novo fluxo estruturado de proprietários ainda exigem validação. Não aplicar novas migrações em produção nem fazer deploy sem aprovação específica. Exclusão de anúncio não limpa automaticamente arquivos do Storage.
- Captação estruturada implementada localmente: `CAPTACAO_PROPRIETARIOS.md`. Migração `20261202_owner_intake.sql` NÃO aplicada ao Supabase real; fluxo remoto começa desativado (`VITE_OWNER_INTAKE_ENABLED=false`). Testes isolados: 13 unitários e 32 de permissões aprovados; navegador com 73 casos na suíte completa e um caso novo local aprovado separadamente (74 cobertos). Homepage, `/vender` e assunto de anúncio em `/contato` usam o fluxo quando habilitado. Reenvios são idempotentes, atendimento cancela lembrete interno, e autorizações de anúncio/fotos exigem registros separados e revisão humana. Renovação da mesma sessão preserva edições e continua revalidando papel/status. Upload de avatar bloqueia gravação concorrente; troca de documento reinicializa o link privado. Não confundir aviso interno com e-mail/push entregue.
- Dados de 03/12/2026: nome de divulgação, registro PF/SP e contatos confirmados foram salvos em `agency_settings` e conferidos no site conectado. Não há CNPJ nem sede física informados; não inventar dados nem usar identificador fiscal pessoal no site/Git. E-mail comercial autorizado para testes de cadastro/recuperação, com entrega comprovada na rodada posterior abaixo. O usuário escolheu manter VivaBelle apenas na prévia e consultar o CRECISP antes de comprar domínio/publicar. Verificador atual aponta 7 pendências, com requisitos de empresa ainda a revisar conforme o enquadramento. Vercel Hobby não admite uso comercial; validar hospedagem/plano antes da implantação. Detalhes em `PREPARACAO_PUBLICACAO.md`.
- Rodada real posterior: convite e recuperação chegaram ao Gmail comercial autorizado; usuário redefiniu a senha manualmente e entrou novamente (Auth confirmou login às 15:23 em 03/12/2026). Nova conta permaneceu pendente e bloqueada no CRM/aprovações; recuperação não concede aprovação. Administrador principal anterior continua admin/active, conferido sem alterações. Nome de exibição no Auth não prova papel administrativo. Dois anexos fictícios privados foram enviados e lidos pelo titular; expiração do link e negação de acesso anônimo/rota pública foram comprovadas. Não usar as imagens fictícias para aprovação. Objetos ainda vinculados, inventário em `validacao-email-documentos.local` ignorado pelo Git; limpeza definitiva exige confirmação específica. Não promover/apagar a conta comercial automaticamente. SMTP próprio e validação real dos outros papéis continuam pendentes.
- Depois dessa rodada, o usuário autorizou especificamente ativar a conta comercial como administradora. Somente role/status desse perfil passaram para admin/active pelo painel autenticado; dashboard, CRM e catálogo carregaram na sessão real e o acesso persistiu após recarregar. Não equivale a conferir CRECI. Após confirmação específica, os dois PNGs fictícios foram excluídos individualmente e somente seus vínculos ficaram NULL; persistência, admin/active e anúncio original foram conferidos. Limpeza concluída no inventário local. Barra lateral/perfil mostram CRECI ausente como “Não informado”; perfil informa acesso ativo, sem alegar cadastro/registro verificado.

### Analytics: Google Analytics 4
- Componente `Analytics.jsx` carrega script GA4
- Hook `useAnalytics()` para tracking de eventos
- Configurável via `VITE_GA_MEASUREMENT_ID`

### State Management
- Favoritos: localStorage via custom hook `useFavorites.js`
- React state para formulários e filtros
- Contexto restrito a autenticação e dados públicos da imobiliária; sem Redux.

### SEO
- React Helmet Async para meta tags dinâmicas
- Componente `SEOHelmet.jsx` reutilizável
- sitemap.xml e robots.txt gerados pelo build a partir de VITE_SITE_URL; preview de testes usa dist-e2e/.
- Open Graph e Twitter cards configurados

### Images
- Componente `LazyImage.jsx` para lazy loading
- Skeleton loading states
- Error handling com fallback

## File Structure Notes

### New Files Created
- `src/lib/supabase.js` - Configuração do Supabase
- `src/lib/api.js` - Funções de API com fallback
- `src/hooks/useFavorites.js` - Hook de favoritos
- `src/components/SEOHelmet.jsx` - SEO component
- `src/components/Analytics.jsx` - GA4 integration
- `src/components/LazyImage.jsx` - Lazy loading images
- `supabase/schema.sql` - Database schema
- `SETUP.md` - Setup guide completo
- `.env.example` - Environment variables template

### Modified Files
- `src/main.jsx` - Added Toaster and Analytics
- `src/App.jsx` - Added HelmetProvider
- `src/pages/HomePage/index.jsx` - Added SEOHelmet
- `src/pages/ListingPage/index.jsx` - Added SEOHelmet, LazyImage, useFavorites
- `src/pages/PropertyDetailPage/index.jsx` - Added SEOHelmet, LazyImage, useFavorites, API integration
- `src/pages/ContatoPage/index.jsx` - Added SEOHelmet, API integration
- `src/components/Header.jsx` - Added useFavorites for badge count
- `public/robots.txt` - Created
- `public/sitemap.xml` - Created
- `README.md` - Updated with project info

## Known Issues / TODOs

### Critical (Before Production)
- [ ] Substituir todos os dados fictícios:
  - Endereço real da empresa
  - Telefone real
  - Email real
  - CRECI real
  - CNPJ real
- [ ] Substituir imagens do Unsplash por fotos reais
- [x] Reconectar Supabase existente e aplicar migração CRM revisada, com confirmação.
- [ ] Validar login, e-mail, arquivos e sessões reais do site após a migração.
- [ ] Atualizar VITE_SITE_URL com domínio real

### Important
- [x] Restringir StyleGuide ao desenvolvimento
- [ ] Configurar Google Analytics se quiser tracking
- [x] Revisar Sobre, equipe e perfis públicos sem métricas ou pessoas fictícias em produção
- [x] Remover links sem destino do rodapé
- [ ] Verificar acessibilidade WCAG

### Nice to Have
- [ ] Migrar dados de src/data/index.js para Supabase
- [ ] Adicionar página de Login para admin
- [ ] Painel admin para gerenciar imóveis
- [ ] Upload de imagens via Supabase Storage
- [ ] Email real via Resend (integrado no Supabase)
- [x] Testes E2E com Playwright para os fluxos locais e produção sem backend (`npm run test:e2e`)
- [x] Testes unitários com Node e de permissões com PostgreSQL isolado (`test:unit`, `test:security`)
- [ ] Type checking com TypeScript

## Environment Variables

Required:
- `VITE_SUPABASE_URL` - URL do projeto Supabase
- `VITE_SUPABASE_ANON_KEY` - Chave anônima do Supabase

Optional:
- `VITE_GA_MEASUREMENT_ID` - Measurement ID do GA4
- `VITE_SITE_URL` - URL do site (para SEO/canonical)

## Deployment

Target: Vercel
- Build command: `npm run build`
- Output directory: `dist`
- Environment variables configuradas no Vercel

## Data Flow

### Contact Form
1. User submits form in ContatoPage
2. `submitContactForm()` calls Supabase
3. Em desenvolvimento sem backend, salva um lead local com recibo explícito. Em produção, erro de envio é apresentado ao visitante.
4. Toast notification shown

### Property Inquiry
1. User submits form in PropertyDetailPage
2. `submitPropertyInquiry()` calls Supabase
3. Usa a mesma tabela `leads` do CRM. Não confirma sucesso após falha do backend.
4. Toast notification shown

### Favorites
1. User clicks heart icon
2. `toggleFavorite()` updates localStorage
3. Header badge count updates
4. Toast notification shown

## Design System

Colors (defined in src/index.css):
- Navy: #0F2A4A (primary)
- Gold: #C9952A (accent)
- Warm neutrals: #F8F5F0, #3A3A32

Fonts:
- Serif: Playfair Display (headings)
- Sans: Inter (body)

Components:
- Buttons: .btn, .btn-primary, .btn-secondary, .btn-ghost
- Inputs: .input-field
- Badges: .badge, .badge-venda, .badge-aluguel, .badge-lancamento
- Cards: .property-card
