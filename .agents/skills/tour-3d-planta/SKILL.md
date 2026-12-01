---
name: tour-3d-planta
description: Transforms a 2D floor plan or property layout into an interactive 3D architectural tour using Three.js in React or standalone HTML. Use when building virtual property tours, 3D floor plans, or interactive real estate visualizations.
---

# Tour 3D Interativo a partir de Planta Baixa

Fluxo estruturado em etapas para transformar uma planta baixa 2D (imagem, PDF ou medidas dos cômodos) em um Tour 3D interativo no navegador com **Three.js**.

## Fluxo de Execução

1. **Etapa 1 — Leitura da Planta (O Plano):**
   - Mapear cada cômodo (nome, largura, comprimento, altura de pé-direito, portas, janelas e circulação).
   - Definir o caminho do tour guiado começando pela entrada principal.
2. **Etapa 2 — Construção 3D (Three.js):**
   - Gerar geometria real de pisos, paredes, portas e janelas respeitando escala.
   - Implementar câmera em **1ª Pessoa** (WASD / setas + mouse / toque) e modo **Casa de Bonecas** (vista superior isométrica sem telhado).
3. **Etapa 3 — Mobília e Seletor de Estilos:**
   - Adicionar mobiliário proporcional em cada ambiente.
   - Disponibilizar seletor de estilo instantâneo (ex.: **Moderno**, **Escandinavo**, **Luxo Aconchegante**), alterando paleta de materiais, madeira, pedras e tecidos.
4. **Etapa 4 — Iluminação por Horário:**
   - Controle deslizante de horário (**Manhã**, **Pôr do Sol**, **Noite**):
     - Manhã: luz solar clara entrando pelas janelas.
     - Pôr do Sol: luz quente dourada com sombras alongadas.
     - Noite: ambiente escuro externo com luminárias internas acesas.
5. **Etapa 5 — Tour Guiado Automático:**
   - Botão **Iniciar Tour** que move a câmera suavemente cômodo por cômodo, exibindo legenda com nome do ambiente, metragem (`m²`) e destaque de venda, finalizando na vista Casa de Bonecas.
6. **Etapa 6 — Acabamento para Cliente & Mobile:**
   - Exibir título do imóvel, localização, preço, seletor de ambientes, controles por toque no celular e CTA direto para contato/WhatsApp.
