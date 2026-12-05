# Viva Belle Imobiliária

Site imobiliário profissional desenvolvido com React + Vite + Tailwind CSS.

**Estado atual:** homologação real avançada, ainda sem liberação para clientes. Leia [a auditoria atual](./AUDITORIA_HOMOLOGACAO_20261204.md) para separar testes reais, testes isolados e pendências. Login, captação/CRM, uploads, visitas, comissões e permissões foram exercitados no projeto separado; as novas migrações não foram aplicadas à produção. Aprovação específica e verificações operacionais continuam necessárias.

O fluxo de proprietários gera atendimento com responsável, prazo, rascunho e autorizações separadas; não envia mensagens nem publica anúncios automaticamente. Consulte [CAPTACAO_PROPRIETARIOS.md](./CAPTACAO_PROPRIETARIOS.md) e [PREPARACAO_PUBLICACAO.md](./PREPARACAO_PUBLICACAO.md). Demonstração restrita ao desenvolvimento sem backend configurado.

Correções e verificações recentes: [auditoria de05/12](./AUDITORIA_20261205.md), incluindo recuperação de leituras sem resposta;44unitários e115 testes de navegador aprovados. O ensaio nativo `npm run recovery:isolated` restaura somente dados fictícios em duas instâncias locais; pré-requisitos, evidências e limites em [RECUPERACAO_ISOLADA.md](./RECUPERACAO_ISOLADA.md). Não substitui backup/restauração do Supabase real.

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
