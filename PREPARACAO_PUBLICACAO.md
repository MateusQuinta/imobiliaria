# Preparação para publicação

Estado em 01/12/2026: o Supabase existente, projeto `kgmbdsamqczrkcphopbd` da organização Viva Belle, foi localizado na transferência e no painel autenticado. Ele estava pausado e foi restaurado. Auth e consulta de imóveis responderam HTTP 200; o catálogo local exibiu o único imóvel ativo existente. A conexão desta cópia usa `.env.local`, ignorado pelo Git, com a chave publicável existente. Os dados empresariais reais continuam pendentes. O site ainda não foi publicado.

Durante a retomada, o provedor registrava o incidente [Auth Service Not Starting Correctly after Restore Operations](https://status.supabase.com/incidents/01M8SDGTEFNA0KGTD36RK1MDB7). Inicialmente os endpoints retornaram HTTP 521. Neste projeto, ambos passaram a responder sem necessidade de reinício adicional.

Nesta sessão, `http://localhost:5173` usa a conexão Supabase. A prévia temporária de demonstração em 5174 foi encerrada após a recuperação do provedor.

## Compatibilidade do banco existente

A inspeção remota de leitura identificou `properties`, `admin_users`, `contact_forms`, `property_inquiries` e `profiles`. Há quatro contas Auth e três perfis administrativos ligados a contas Auth. O banco ainda não possui `leads`, `visits`, `commissions`, `audit_logs` e `agency_settings`, nem os campos adicionais do formulário atual de imóveis. A recuperação da conexão não resolve essas diferenças de esquema.

Foi preparada `supabase/migrations/20261201_existing_project_crm.sql`, ainda **não aplicada**. Ela adiciona os campos faltantes, cria as cinco tabelas e substitui as políticas históricas amplas por acesso de administrador ativo e corretor aprovado aos próprios registros. Formulários públicos podem inserir leads novos sem ler registros privados. A proposta não altera contas, não eleva papéis, não publica documentos e não migra automaticamente contatos históricos. Exige confirmação antes da execução por modificar permissões no banco real. Após a aplicação, devem ser verificados o esquema, os limites por papel e os fluxos com login real; a validação de sintaxe não substitui essas verificações.

## Interface e operação local

- Identidade azul-marinho/dourado preservada. Busca da página inicial visível em desktop e celular, contraste dos botões revisado e menu do painel adaptado ao celular.
- Imóveis: cadastrar com foto, editar, pausar, reativar, marcar como vendido e excluir. A exclusão dos exemplos permanece após recarregar.
- Catálogo público e favoritos usam a mesma origem de imóveis ativos; o contador de favoritos acompanha as alterações.
- Contato e pedido de avaliação geram leads no navegador em desenvolvimento. A confirmação informa que nenhum envio externo ocorreu.
- Visitas e alterações de leads, perfis e corretores persistem no navegador. Limpar os dados do navegador remove essas alterações; não é armazenamento para operação real.
- Vídeo e link de tour são opcionais e pertencem a cada anúncio. O componente 3D foi preservado para evolução futura, mas a maquete genérica não aparece nas páginas dos imóveis.

## Verificação de `/admin/properties` em 1280px

Teste de navegador verifica que a ação de excluir da primeira linha está dentro da largura de 1280px. Cadastro, edição, pausa e exclusão também são exercitados pelo navegador.

## Verificação de `LeadsPage.jsx` no modo local

Teste de navegador altera status, salva uma anotação, atribui um corretor, recarrega e confere a persistência. Outro teste envia um contato público e confere sua presença no painel.

## Testes e build

```sh
npm ci
npm run test:e2e
npm run lint
npm run build
npm audit
```

`test:e2e` inicia seus próprios servidores de desenvolvimento e preview, e constrói o bundle usado no preview. As credenciais Supabase e o Analytics ficam vazios nesses processos para evitar contato com serviços reais. No Windows, usa o Chrome instalado no caminho padrão. Em outros ambientes, instale o Chromium do Playwright (`npx playwright install chromium`) ou defina `PLAYWRIGHT_CHROME_PATH`.

A suíte cobre busca no celular, favoritos, contatos, cadastro e manutenção de imóveis, visitas, leads, exportação, tabela em 1280px, navegação móvel, restrição de telas administrativas e produção sem backend. Não valida Supabase, entrega de e-mail, WhatsApp, notificações ou pagamentos reais.

## Pendências para uso com clientes

1. Receber nome, telefone/WhatsApp, e-mail, endereço, CRECI e demais dados empresariais. Revisar também textos, métricas, depoimentos, fotos e perfis demonstrativos em todo o site.
2. Validar o banco Supabase existente após a restauração. Conferir o esquema e as políticas atuais antes de aplicar alterações: os scripts históricos têm políticas amplas para qualquer usuário autenticado e inserção pública de perfis; não devem ser executados como uma configuração final de produção.
3. Validar RLS de cada tabela e Storage com usuários anônimo, corretor aprovado, corretor pendente/suspenso e administrador. Proteger papel, status e atribuições no servidor; o controle de rotas do React não substitui as permissões do banco.
4. Incluir os campos de `supabase/add-property-media-fields.sql` após preparar o esquema. Contatos e consultas agora são gravados em `leads`, a tabela consumida pelo CRM. Conferir também `history`, notas, responsáveis, visitas e comissões.
5. Concluir o cadastro de corretores: confirmação de e-mail, criação do perfil, documentos privados e revisão administrativa. O fluxo histórico ainda usa `property-images` público para anexos CRECI e precisa ser substituído por armazenamento privado e acesso autorizado antes de receber documentos reais.
6. Configurar e testar recuperação de senha, redirecionamentos Auth e entrega de e-mail. Não existe envio operacional de e-mail confirmado nesta revisão.
7. Publicar políticas de privacidade e termos adequados à operação e ligar seus links. As ligações vazias do rodapé foram removidas.
8. Definir domínio, `VITE_SITE_URL`, sitemap, contatos e redirecionamento SPA no provedor. Validar envio de um lead real, atendimento, permissões, backups e restauração no ambiente final.

Variáveis públicas do frontend: `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY`. Chaves secretas de servidor não devem entrar em variáveis `VITE_*` nem no Git.

Em build de produção sem Supabase, o login de demonstração fica desabilitado, o catálogo não usa os anúncios de exemplo e os formulários não confirmam envios inexistentes. Isso evita uma operação aparente, mas não torna o site pronto para atender clientes.
