# Prompt de Continuidade — Viva Belle Imobiliária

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
