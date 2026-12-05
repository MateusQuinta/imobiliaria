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
- Perfil apósfdcc42d: duas perdas de rascunho reproduzidas/corrigidas; base por ID preserva campos editados e atualiza intactos na revalidação, com/sem foto. Labels associados. Guarda da agenda captura estado estável no cleanup.139E2E completos passaram4,8min; primeira139interrompida109não somada, sem runner/portas confirmou parada. Buildpass/lint0/71. Unit45/SQL56/nativo anteriores. Sem remoto. Próxima:4contratos de carregamento público em reprodução (perfil/catálogo e Sobre/diretório); continuar sem perguntas/handoffs.
- Agenda após98da395: callback por IDs/escopo e geração/cleanup de leituras corrigem respostas antigas durante gravação/renovação, inclusive StrictMode. Primeira tentativa escalar foi insuficiente (137:135pass/2fail); apósguarda4direcionadosvisitaspassaram. Buildpass/lint0/73naquelaetapa. Última suíte completa verde135, não alegar137verde. Unit45/SQL56anteriores. Perfil corrigido na etapa posterior acima.
- Após45595e9: quatro confirmações malformadas reproduzidas/corrigidas, inclusive objeto que quebrava React. API/owner exigem accepted===true e protocoloUUID via submissionReceipt.js. Mantém campos/chave/reenvio com um registro.135E2E completos/45unitários passaram, buildpass, lint0/72. SQL56/nativo anteriores; sem remoto. Agenda corrigida na etapa posterior acima.
- Após46cd279: catálogo pede projeção explícita também no cliente/legado, sem colunas internas. 131E2E completos passaram, buildpass, lint0/72, check:publish13reexecutado. Unit44/SQL56 anteriores sem mudança. Não confundir minimização da consulta com permissão de servidor. Confirmações corrigidas na etapa posterior acima.
- Apósfb5acd8: autoria falsa em notas novas de contato foi reproduzida isoladamente. 20261205_lead_history_authorship.sql preparada, NÃO aplicada em homologação/produção; vincula novas entradas a auth.uid/nome do perfil/relógio servidor, preserva antigas/CAS/ACL. 56SQL completos passaram (sete novos), recuperação nativa dez migrações passou com prova de ator após restaurar e rollback; clusters parados/nenhum postgres. Lint0/72. Frontend130E2E/build/unit44 anteriores não repetidos. Não chamar history_guarded existente de prova desta extensão. Validar no serviço real antes de aprovação específica de produção.
- CRM após1332e19: leituras com geração/mutações impedem snapshot/erro antigo após gravação;130E2E completos passaram, buildpass, lint0/72. Unit44/SQL49 anteriores. Dois casos de releitura reproduzidos e quatro passaram (anotação/reatribuição, resposta/erro). Autoria tratada na etapa posterior acima; ainda sem aplicação remota.
- Teclado CRM após72640f7: nomes são botões nativos44px, Enter/Espaço/Escape/foco passaram em quatro casos1280/390px; capturas inspecionadas. Buildpass, lint0/73. Última suíte completa122, não somar seleções. Releituras corrigidas na etapa posterior acima.
- CRM após3cfa54e: sete regressões antes/depois confirmaram isolamento de rascunhos/conflitos por ID, trava por contato e callbacks que preservam ficha/texto atuais. Modal de perda tem instância própria. 122E2E completos passaram, buildpass, lint0/73avisos. Unit44/SQL49 anteriores inalterados. Ver AUDITORIA_20261205.md. Sem mudança remota ou de banco;13gates permanecem.
- Leituras05/12 apósbc1422d: src/lib/readDeadline.js cobre consulta/corpo completo com15s e aborta transporte; config/status10s. Páginas ativas do painel, exportações, edição e detalhes/prazos de proprietário protegidos; não alterou gravações/Auth/uploads. CRM só substitui lista/prazos após obter ambos. 44unitários/115navegador completos passaram, buildpass, lint0/72, check:publish13. SQL49/ensaio nativo anteriores não repetidos, banco inalterado. Nova investigação anotada no PROMPT: rascunho global newNote e setters tardios de ficha em LeadsPage, ainda sem teste de reprodução; não alegar corrigido. Continuar sem perguntas/handoffs nem credenciais do usuário.
- Recuperação isolada05/12: npm run recovery:isolated passou, ver RECUPERACAO_ISOLADA.md. Duas instâncias nativasPG17.12 de fixtures em loopback com senha gerada só em memória/stdin e DACL privada foraGit. Nove migrações, dump/papéis sem senhas, criptografia, restauração e inventário lógico/ACL efetiva iguais; nove recusas anônimas, broker só seu lead, CPF/autopromoção/histórico negados e dois grants indevidos detectados/rollback. Duas requisições comprovadamente aguardaram a mesma trava: um lead/aviso. Ambos clusters encerrados; zero PostgreSQL remanescente. NÃO é backup/restauração real, não usa Auth/Storage/SMTP do Supabase e não libera produção. Lint0/72, sem aplicação/migração alterada; suítes anteriores não repetidas. Não executar backup:staging enquanto usuário ausente.
- Complemento UI05/12: após suíte105, fallback da imagem decorativa da capa corrigido. Verificação isolada1280/390 com falha e PNGválido, mais4casos existentes de demo passaram; não somar aos105. Build/lint finais aprovados; sem alteração de banco.
- Continuação local de 05/12: ler AUDITORIA_20261205.md. Filtros descartam respostas antigas; árvore privada remonta ao mudar identidade/papel/origem, preservando formulário em renovação da mesma conta. Visitas têm trava por ID, recuperação de falha, ações44px e confirmação somente quando agendadas. Modal preserva rascunho ao clicar no padding/arrastar, mantendo Escape/fundo/foco. Skills frontend-design/ui-design-references e revisão isolada1280/390px. Guarda recusa credenciais reconhecíveis em qualquer VITE_*. 41unitários/105navegador passaram; SQL49 anterior sem mudança; buildpass, lint0/72avisos, audit0, check:publish13pendências. Sem CUA, sessão do usuário, migração ou alteração remota nesta rodada. Continuar partes autônomas sem perguntas, janelas de senha ou novos handoffs.
- Preparação autônoma posterior: backup de banco ainda NÃO executado. Clientes PostgreSQL17.12 portáteis em tmp.local, ZIP/SHAoficial e assinaturaEnterpriseDB conferidos; 7-Zip26.06 portátil com digests oficiais; CA pública Supabase pinada em scripts/certs. npm run backup:staging:check validou TLS/hostname sem autenticação; CA errada foi recusada. Backup só aceita homologação, destino foraGit com DACL privada verificada, senhas via stdin, 7z criptografado e limpeza da própria pasta temporária. Lançador nativo C# compilado e transporte Unicode testado só com fixture, sem abrir janela. Não executar backup:staging enquanto usuário ausente. Usuário pediu trabalho sem intervenções: avançar outras partes, sem solicitar senha/agendar tarefa ou abrir novos handoffs. 38unitários passaram, lint0/71, buildpass; SQL49/E2E97 anteriores sem alterações de aplicação/banco. check:publish ainda13. Ler BACKUP_HOMOLOGACAO.md. Ferramentas de navegador falharam service_info nas duas tentativas posteriores; não usar outros meios para acessar sessões/tokens do navegador.
- Etapa atual posterior aos testes: handoff de autenticação do dashboard Supabase (aba1) pendente; usuário precisa devolver controle antes de qualquer CUA. Testes do site com duas contas terminaram e suas sessões estão encerradas. Não repetir OAuth; formulário do dashboard não concluiu envio porque o campo e-mail era inválido, sem ler/copiar senha. Não confundir esse acesso administrativo externo com o login do site. Backup/restauração não executados; roteiro em PLANO_ATIVACAO_PRODUCAO.md agora considera CLI atual (--remote), dados/papéis separados e customizações Auth/Storage. Docker/CLI/psql/pg_dump não encontrados no PATH nesta conferência.
- Estado atual: leia AUDITORIA_HOMOLOGACAO_20261204.md e supabase/staging/VALIDACAO_20261203.md. Usuário definiu a nova senha manualmente e devolveu controle; não há handoff pendente. DUAS CONTAS REAIS passaram no navegador simultaneamente: administração1275175 vê6leads, corretorlocalhost5175 vê1atribuído. LoginporSenha com preenchimento disponível, sem ler/copiar credenciais. Conflito real preservou texto/histórico e permitiu salvar após atualizar/revisar; ambasnotasQA persistiram apósreload. Quatro rotas administrativas recusaram corretor, imóveis/visitas/comissõesalheiasocultos. Logoutdeuma não afetououtra; ambasencerradas, CRMdiretoexigelogin. Segunda conta corretor/active autorizada SOMENTE na homologação, CRECI/documentos/approved_at NULL; não pedir de novo essa ativação. Adminpreservadoadmin/active. Aba9loginlocalmantida; abas3/4/7/8fechadas. DashboardSupabase expirou (aba1); não repetirOAuth sem mudança de estado. Nunca copiar links/tokens/senhas.
- Produção kgmbdsamqczrkcphopbd: somente a migração CRM 20261201_existing_project_crm.sql já estava aprovada/aplicada. NÃO aplicar novas migrações em produção nem fazer deploy sem aprovação específica. Não enviar mensagens a clientes, contratar serviços ou inventar identidade empresarial. A prévia continua VivaBelle enquanto a responsável consulta o CRECISP.
- Homologação separada gbdhtzofzycpfqbaokdy: owner_intake, identity_guard, public_catalog, public_lead_intake, private_crm_rpc e photo_listing aplicadas/testadas. As três opções públicas estão true no env ignorado. Usar npm run dev:staging (5175), que recusa URL operacional. A base empty-project-base.sql é EXCLUSIVA para projeto vazio; schema.sql e scripts históricos não são configuração final.
- Estado remoto final: seis leads fictícios, dois registros/avisos de proprietário atendidos com lembrete cancelado; imóveis #5 rascunho e #6 inativo (zero ativos); uma foto compartilhada, uma visita cancelada, comissão fictícia 62.53 processando, sem pagamento. Dois PNGs documentais técnicos permanecem privados; somente seus vínculos voltaram a NULL, como antes. Inventário exato em validacao-homologacao.local ignorado; não excluir arquivos/registros definitivamente sem a confirmação aplicável. Abas antigas 24/25 foram fechadas; não imprimir URLs assinadas/tokens.
- Fluxos reais: contato/reenvio um lead e recibo; nova mensagem explícita cria nova solicitação; falha por cota mantém campos sem falso sucesso; proprietário um lead/aviso, responsável/prazo, rascunho, atendimento e cancelamento; interesse, upload, edição, visita, comissão/CSV e logout. Rodada anterior com papéis alternados mostrou4/6leads e bloqueios pendente/suspenso. Rodada nova usa duas contas simultâneas: admin6/corretor1, com conflito e isolamento comprovados no navegador. Convite/recuperação entregues aos e-mails autorizados; nova senha sempre preenchida manualmente pelo usuário.
- Falhas de carregamento em aprovações, equipe, imóveis, auditoria e CRM mostram erro persistente e nova tentativa; não apresentar lista vazia/zero como sucesso. CSV de auditoria exige eventos carregados. Testes novos cobrem erro/recuperação e acessibilidade; nenhum backend real é acessado por essa suíte.
- Histórico CRM: cliente condiciona edição à versão updated_at e mantém texto em conflito, com atualização/revisão pela ficha. lead_history_guard e lead_history_status aplicadas somente na homologação; status confirmou history_guarded/direct_insert_blocked=true e test:staging passou15. SQLRLSreal com duas identidades: admin6/broker1, alheios e não atribuídos ocultos, UPDATEalheio0, autopromoção e CPF42501. SQLgravação, versão antiga0linhas, cliente antigo40001 e preservação passaram em transações revertidas, notas transitórias ausentes confirmadas. Depois o navegador com duas contas REAIS confirmou conflito, revisão e ambasnotasQA persistentes. Mais duas consultas anônimas pontuais retornaram200[]: perfil de teste fora do diretório e catálogo sem anúncios. Não inflar15API/97E2E somando rodadas. Identificadores somente no inventário local.
- Diagnóstico posterior: espaço C: recuperado para cerca de 1,2GB, sem limpeza do agente; nenhuma prova de erro de armazenamento. Nova tentativa OAuth no provedor existente voltou ao login; não repetir sem mudança de estado. Plugin Supabase encontrado no catálogo, NÃO instalado/conectado/auditado; não há CLI supabase/psql ou conexão administrativa configurada nas verificações feitas. Teste direcionado do conflito passou também com axe/WCAG, dentro dos mesmos 97 casos. Não inferir indisponibilidade global nem alterar src/lib/supabase.js por aviso de SDK do dashboard externo.
- Segurança: documentos privados com links temporários, ACLs do CRM limitadas a autenticados, listagem de fotos limitada à equipe/administrador; fotos do bucket público continuam públicas por URL. Catálogo usa projeção explícita; falha não retorna à tabela privada. Reenvios idempotentes, servidor valida entrada/cota e cancela lembrete após atendimento. Autorizações de anúncio/fotos são separadas; comissão/publicação exigem revisão humana. Aviso interno não é e-mail/push entregue.
- Testes atuais: 29 unitários, 49 PostgreSQL/PGlite isolados, 97 navegador na suíte completa final. API real 25 verificações aprovadas na rodada com foto/frente e tentativas negativas; verso teve duas recusas reais separadas. Build passou, lint 0 com 71 avisos, check:publish bloqueado por 13 pendências; nove checagens privadas exigem HTTP401/403+42501 e passaram na homologação real. Não repetir suítes sem mudança/falha/preocupação nova. Não confundir HTTP interceptado com serviço real.
- Pendências de lançamento: migrações/deploy aprovados, backup e restauração de banco/Storage (Free não inclui backups no painel), duas contas reais, SMTP/remetente e confirmação de e-mail em produção, abuso/monitoramento, conservação/arquivos, CRECISP, domínio/hospedagem comercial/HTTPS/callbacks/headers. Dados de contato e CRECI F/SP informados; não há CNPJ nem sede física. Nunca usar identificador fiscal pessoal no site/Git. Sem promessa de segurança absoluta.
- PostgreSQL + Auth + Storage + Edge Functions; tabelas operacionais properties, admin_users, leads, visits, commissions, audit_logs, agency_settings. Contatos antigos e histórico preservados. Exclusão de anúncio não limpa automaticamente Storage.
- Demonstração local somente em desenvolvimento sem backend. Em produção, falha de gravação apresenta erro e preserva campos, sem simular sucesso. Renovar a mesma sessão preserva edições e revalida papel/status. Uploads de perfil/documentos têm proteção contra gravações concorrentes/respostas atrasadas.
- C: apresentou falta de espaço nesta rodada; cache/temporários dos últimos comandos foram direcionados para npm-cache.local e tmp.local em D:, ignorados. Não apagar arquivos pessoais para repetir testes.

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
- [x] Salvar nome de divulgação, contato comercial e CRECI informado. Não equivale a validar a inscrição ou a marca; não há CNPJ/escritório informados e não se deve inventar dados.
- [ ] Confirmar divulgação da marca/nome profissional com a responsável e CRECISP; VivaBelle permanece somente prévia.
- [ ] Revisar fotos/dados/autorização de cada anúncio antes da publicação; preservar o catálogo existente durante testes.
- [x] Reconectar Supabase existente e aplicar migração CRM revisada, com confirmação.
- [x] Exercitar login por senha, uploads, recuperação/e-mail padrão, CRM, visita, comissão e saída na homologação, com limites documentados.
- [ ] Fechar SMTP, duas contas distintas, backup/restauração, conservação e proteção contra abuso; relatório atual contém o escopo exato do que já passou.
- [ ] Aprovação específica para migrações novas e deploy em produção.
- [ ] Atualizar VITE_SITE_URL com domínio real e validar hospedagem comercial/HTTPS/SEO/retornos.

### Important
- [x] Restringir StyleGuide ao desenvolvimento
- [ ] Configurar Google Analytics se quiser tracking
- [x] Revisar Sobre, equipe e perfis públicos sem métricas ou pessoas fictícias em produção
- [x] Remover links sem destino do rodapé
- [ ] Verificar acessibilidade WCAG

### Nice to Have
- [ ] Migrar dados de src/data/index.js para Supabase
- [x] Adicionar página de Login para admin
- [x] Painel admin para gerenciar imóveis
- [x] Upload de imagens via Supabase Storage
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
