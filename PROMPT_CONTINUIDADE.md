# Prompt de Continuidade — Viva Belle Imobiliária

## Continuação mais recente — foco em operação e publicação

O usuário priorizou a imobiliária para lançamento e deixou o investimento no modelo 3D para o futuro. Corrigiu a informação anterior: **já existe Supabase**, projeto `kgmbdsamqczrkcphopbd`, organização Viva Belle. O projeto estava pausado e foi restaurado pelo painel. Auth e catálogo responderam HTTP 200, e o site local exibiu o imóvel ativo existente. Nesta cópia, a configuração fica em `.env.local`, ignorado pelo Git. Os dados empresariais reais serão enviados depois. O roteiro histórico de integração do tour abaixo foi superado por essa decisão.

O banco remoto ainda está no esquema antigo: faltam cinco tabelas do CRM e campos do cadastro. Foi preparada a migração `supabase/migrations/20261201_existing_project_crm.sql`, **não executada**, para revisão e confirmação por alterar permissões no banco real. Não confundir conexão recuperada com conclusão da integração do painel. Os contatos antigos permanecem nas tabelas históricas.

- A maquete genérica não é exibida nos anúncios. Vídeo e link de tour são opcionais por imóvel; `PropertyTour3D.jsx` está preservado para evolução futura.
- Página inicial, busca, botões e navegação móvel foram refinados seguindo `frontend-design` e `ui-design-references`, mantendo a identidade existente.
- Catálogo público usa uma única origem de imóveis ativos. Favoritos e contador sincronizam. Cadastro, edição, exclusão dos exemplos, leads e visitas persistem corretamente no modo local.
- Contatos públicos geram leads locais somente em desenvolvimento, com recibo explícito de demonstração. Produção sem backend não concede login demo nem confirma envio inexistente.
- Foi criada uma suíte Playwright com desenvolvimento e preview de produção separados; execute `npm run test:e2e`. Os processos de teste recebem credenciais vazias.
- Veja `PREPARACAO_PUBLICACAO.md` para verificações, limites e pendências concretas de Supabase, RLS, documentos privados, identidade e publicação. Não executar cegamente os vários scripts SQL históricos como se fossem uma migração consolidada.

## Atualização de 01/12/2026 (Codex)

Trabalho realizado na pasta principal `D:\Imobiliaria`, branch `master`:

- A integração lazy do Tour 3D já existia no repositório recebido. O modal foi completado com foco contido, Escape, restauração de foco e bloqueio de rolagem; tratamento de falha WebGL, descarte das geometrias e controles de caminhada por toque. O tour guiado agora termina na vista geral. A planta é genérica e está identificada como maquete ilustrativa, sem correspondência com a planta real do anúncio.
- Polimento de cards e botões seguindo `ui-design-references`: borda dourada, resposta ao toque, foco e respeito a movimento reduzido, preservando Navy + Gold.
- `/admin/properties`: corrigida tela em branco causada pela falta do import de `Trash2`. Em 1280 × 800, as cinco ações ficaram visíveis; a última termina em x=1218.
- `LeadsPage.jsx`: status, motivo de perda, anotações e reatribuição persistem em localStorage no modo local. Erros de gravação remota são verificados. Kanban com colunas horizontais legíveis.
- Navegador Chrome: `/`, busca para `/imoveis?tipo=venda` (3 resultados), `/imoveis` (6 imóveis), `/imoveis/1`, favoritos com persistência, login demo de admin, tabela administrativa e ações do CRM local verificados. Tour testado com três estilos, três iluminações, modos de câmera, conclusão guiada e fechamento por Escape. Em 390 × 844 não houve overflow horizontal do modal. Build de produção também aberto em preview para confirmar rotas e Tour após a divisão dos pacotes.
- `npm run build` concluído sem avisos de bundle. `npm run lint` retorna código 0, ainda com avisos no projeto. `npm audit fix` atualizou versões compatíveis no lockfile; `npm audit` retornou zero vulnerabilidades.
- Os 10 repositórios de ferramentas citados foram inspecionados em cópias temporárias; nenhum plugin foi instalado. Taste identificado como `senlindesign/taste-skill`, com instruções específicas de Claude/Gemini e sem suporte Codex documentado. Os cinco nomes ausentes do segundo reel não foram inferidos.

Os dados empresariais e a autenticação de demonstração existentes continuam exigindo preparação específica antes de uso comercial em produção (ver `AGENTS.md`). O roteiro abaixo é o histórico da transferência original.

Use o prompt abaixo para passar o trabalho para outro agente (Antigravity, Codex ou Claude Code) após clonar o repositório `https://github.com/MateusQuinta/imobiliaria.git` (`master`):

---

```markdown
Você está assumindo o projeto **Viva Belle Imobiliária** (React + Vite + Tailwind CSS + Supabase opcional com fallback localStorage), localizado na raiz deste repositório (`master`).

### Contexto do Negócio
- **Marca:** Viva Belle Imobiliária (`CRECI-SP 12345-J`)
- **Cidade sede:** Taubaté - SP (Rua Marechal Deodoro, 630 - Centro, CEP 12020-060)
- **Telefone:** (12) 3632-4000 | **WhatsApp:** `5512997778899`
- **Modo offline:** Quando o Supabase está inacessível, o site opera normalmente via `localStorage` (`src/lib/propertiesStorage.js`, `src/lib/localAuth.js`, `useAuth()`).

### O que já foi feito até agora
1. **Skills criadas e versionadas em `.agents/skills/`** (também instaladas globalmente no PC original em `~/.gemini/config/skills/`, `~/.agents/skills/` e `~/.cursor/skills/`):
   - `skill-security-audit` — auditoria de segurança antes de instalar skills/plugins/scripts de terceiros.
   - `tour-3d-planta` — fluxo para gerar Tour 3D interativo com Three.js a partir de planta baixa 2D.
   - `ui-design-references` — referências de micro-interações e UI (Aceternity UI, Design Spells, Cosmos, 24fps, Raivcoo, Motion Index).
2. **Dependência `three` (`^0.187.0`) instalada** no `package.json`.
3. **Componente `src/components/PropertyTour3D.jsx` criado** (535 linhas, com modos Casa de Bonecas / 1ª Pessoa, seletor de estilos Moderno / Escandinavo / Luxo Aconchegante, iluminação Manhã / Pôr do Sol / Noite e Tour Guiado).
4. **Correção recente em `src/pages/PropertyDetailPage/index.jsx`** (commit `3851fb3`): remoção da dependência travada de `isLocalMode` para carregar o imóvel imediatamente do `localStorage`.
5. **`npm run build` validado** sem erros.

### O que falta fazer (sua missão agora)
1. **Integrar `PropertyTour3D` em `src/pages/PropertyDetailPage/index.jsx`:**
   - Adicionar botão/seção **"Tour 3D Interativo"** na página de detalhes do imóvel (`/imoveis/:id`) para abrir o `PropertyTour3D` em modal (passando `property` e `onClose`).
   - Testar no navegador se o Tour 3D abre, alterna estilos, iluminação, 1ª pessoa / casa de bonecas e tour guiado sem erros no console.
2. **Aplicar polimento visual / micro-interações** usando a skill `.agents/skills/ui-design-references/SKILL.md` (ex.: cards de imóveis, hero, botões e badges com micro-interações sutis estilo Aceternity UI / Design Spells mantendo a paleta Navy + Gold).
3. **Verificar itens pendentes do painel/site:**
   - Conferir tabela em `/admin/properties` em viewport 1280px (botões de ação à direita visíveis sem corte).
   - Conferir `src/pages/Admin/LeadsPage.jsx` no modo local.
   - Testar fluxos no navegador: `/`, `/imoveis`, `/imoveis/1`, `/favoritos`, `/admin/login` (modo demo), `/admin/properties`.
4. **Build final e Push:**
   - Rodar `npm run build` e garantir saída limpa.
   - Commitar e enviar para `origin/master` (no Windows, se houver erro de certificado Schannel, usar `git -c http.sslBackend=openssl push origin master`).
```
