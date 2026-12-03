# Viva Belle Imobiliária

Site imobiliário profissional desenvolvido com React + Vite + Tailwind CSS.

**Estado atual:** implementação operacional e testes locais ampliados; migração aplicada no Supabase real, com dados empresariais, domínio e validação autenticada/e-mail ainda pendentes. Veja [PREPARACAO_PUBLICACAO.md](./PREPARACAO_PUBLICACAO.md) para o que foi validado e o que falta antes de atender clientes. O modo de demonstração fica restrito ao desenvolvimento sem backend configurado.

O novo fluxo de proprietários está implementado e testado isoladamente, com responsável, prazo, rascunho e autorizações separadas. Sua migração ainda não foi aplicada ao Supabase real e a opção `VITE_OWNER_INTAKE_ENABLED` começa desativada. Veja [CAPTACAO_PROPRIETARIOS.md](./CAPTACAO_PROPRIETARIOS.md) para resultados e ativação em homologação. Não há envio automático de mensagens nem publicação de anúncios por esse fluxo.

## 🚀 Tecnologias

- **Frontend**: React 19, Vite 8
- **Estilização**: Tailwind CSS
- **Backend**: Supabase (PostgreSQL + Auth + Storage)
- **Email**: depende de serviço configurado e validação de entrega
- **Analytics**: Google Analytics 4
- **Deploy**: Vercel
- **SEO**: React Helmet Async + sitemap.xml + robots.txt

## ✨ Funcionalidades

- ✅ Sistema de favoritos com localStorage
- ✅ Formulários ligados ao CRM local; envio real depende de Supabase
- ✅ Lazy loading de imagens
- ✅ SEO otimizado com meta tags dinâmicas
- ✅ Loading states e error handling
- ✅ Toast notifications (react-hot-toast)
- ✅ Responsivo para mobile e desktop
- ✅ Filtragem avançada de imóveis
- ✅ Página de detalhes completa

## 📦 Instalação

```bash
# Instalar dependências
npm install

# Configurar variáveis de ambiente
cp .env.example .env.local
# Edite .env.local com suas credenciais

# Rodar em desenvolvimento
npm run dev
```

Sem credenciais configuradas, `npm run dev` usa dados de exemplo e armazenamento do próprio navegador. `npm run test:unit` verifica as regras de dados, `npm run test:security` exercita a migração e permissões em PostgreSQL isolado, e `npm run check:publish` verifica requisitos externos sem alterar o banco. `npm run test:e2e` executa os fluxos principais em Chrome/Playwright e cria o build usado no preview de teste. `npm run build` gera a versão de produção.

## ⚙️ Configuração

Veja o guia completo em [SETUP.md](./SETUP.md) para:
- Configurar Supabase
- Configurar Google Analytics
- Deploy no Vercel
- Substituir dados fictícios

## 📁 Estrutura

```
src/
├── components/     # Componentes reutilizáveis
├── hooks/         # Custom hooks (useFavorites)
├── lib/           # API e utilitários (Supabase)
├── pages/         # Páginas do site
└── data/          # Dados mockados (temporário)
```

## 🚢 Deploy

O projeto está configurado para deploy no Vercel. Veja [SETUP.md](./SETUP.md) para instruções detalhadas.

## 📝 Notas Importantes

- Contatos empresariais reais devem ser preenchidos nas configurações; exemplos ficam restritos à demonstração de desenvolvimento
- Imagens são do Unsplash e precisam ser substituídas por fotos reais
- O Supabase existente recebeu a migração revisada; ainda é necessário concluir os fluxos autenticados reais antes de operar com clientes
- Google Analytics é opcional e depende da escolha do visitante

## 📄 Licença

Privado - Viva Belle Imobiliária
