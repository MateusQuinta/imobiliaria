---
name: ui-design-references
description: Applies high-craft UI/UX patterns, micro-interactions, and motion design references (Aceternity UI, Design Spells, Cosmos, 24fps, Raivcoo, Motion Index) to React and Tailwind CSS interfaces. Use when designing landing pages, hero sections, interactive cards, or polishing UI details.
---

# UI Design References & Micro-interactions

Guia de direção visual e micro-interações para elevar interfaces React + Tailwind CSS acima do padrão genérico.

## Catálogos de Referência

- **Aceternity UI:** Componentes React + Tailwind + Motion prontos para fundos animados, glassmorphism (`Liquid Glass`), `Parallax Hero`, grades interativas e efeitos de texto.
- **Design Spells:** Micro-interações reais e sutis (menus que respondem ao cursor, botões táteis, feedbacks visuais inesperados e polimento de detalhes).
- **Cosmos:** Curadoria visual por paleta de cores, tipografia e atmosfera.
- **24fps / Raivcoo / Motion Index:** Referências de ritmo, transições de câmera, iluminação e motion graphics para apresentações e vídeos de lançamento.

## Regras Práticas para Projetos React + Tailwind

1. **Consistência de marca primeiro:** Nunca quebrar a paleta principal do projeto (ex.: na Viva Belle Imobiliária, manter Navy + Gold + Warm neutrals).
2. **Micro-interações com propósito:**
   - Cards com elevação suave, brilho sutil na borda ao passar o mouse e transição fluida de imagem (`scale` + `duration-500`).
   - Botões com resposta tátil (`active:scale-[0.98]`), estados de loading claros e feedback visual imediato.
   - Glassmorphism limpo em barras flutuantes e badges sobre imagens (`backdrop-blur-md bg-white/90`).
3. **Performance:** Preferir propriedades compositoras (`transform`, `opacity`) e respeitar acessibilidade (`prefers-reduced-motion`).
