> Atualização após senha: veja [AUDITORIA_HOMOLOGACAO_20261204.md](../../AUDITORIA_HOMOLOGACAO_20261204.md). Login, RPC remota, papéis, arquivos e saída concluídos na homologação. Conta admin/active, seis leads, dois avisos, zero imóveis ativos; documentos fictícios desvinculados e preservados. As etapas e contagens anteriores abaixo são históricas. Produção e deploy continuam sem autorização específica.

Atualização da auditoria de segurança: identidade e catálogo público foram migrados **somente em homologação**. A API anônima do catálogo responde 200; a tabela completa responde 401; tentar selecionar complemento na projeção responde 400. Resultado SQL real e limites em [AUDITORIA_SEGURANCA_20261203.md](../../AUDITORIA_SEGURANCA_20261203.md). As etapas anteriores abaixo são históricas.

# Base de homologação

Estado atualizado: a conta comercial e o fluxo anônimo → CRM → rascunho → atendimento foram exercitados no serviço real, incluindo reenvio, falha, permissões e autorizações separadas. A conta ficou admin/active ao final, com um lead/aviso fictícios preservados e zero anúncios/comissões. Veja resultados e limites em [VALIDACAO_20261203.md](VALIDACAO_20261203.md). As notas de banco vazio/conta pendente abaixo descrevem etapas anteriores.

Exclusiva para um projeto novo e separado. Não executar na produção existente.

Ordem de aplicação:

1. `empty-project-base.sql` cria quatro tabelas vazias com RLS e sem acesso para visitantes/equipe. Recusa execução se encontrar tabelas existentes da aplicação.
2. `../migrations/20261201_existing_project_crm.sql` configura CRM, Auth, Storage e permissões.
3. `../migrations/20261202_owner_intake.sql` adiciona a captação estruturada, desativada por padrão.
4. `../migrations/20261203_property_identity_guard.sql` vincula a identidade profissional ao responsável.
5. `../migrations/20261203_public_catalog.sql` separa a projeção pública da tabela privada de imóveis.
6. `../migrations/20261203_public_lead_intake.sql` fecha INSERT direto dos contatos e cria RPC validada/idempotente. Aplicada e homologada somente neste projeto separado; `VITE_PUBLIC_LEAD_RPC_ENABLED=true` no env ignorado. Contatos/interesse e owner RPC exercitados pelo navegador.
7. `../migrations/20261204_private_crm_rpc.sql` remove EXECUTE anônimo herdado das duas funções internas de atendimento, preservando as guardas e atendimento autenticado.
8. `../migrations/20261204_photo_listing.sql` restringe listagem de fotos à administração/equipe na própria pasta, preservando imagens públicas por URL, uploads e documentos privados. Aplicada e conferida na API real.
9. `../migrations/20261204_lead_history_guard.sql` preserva interações anteriores e atualiza a versão no servidor; aplicada somente na homologação, com teste SQL real revertido e dados preservados.
10. `../migrations/20261204_lead_history_status.sql` adiciona o sinal público `history_guarded`. **Aplicada/verificada somente na homologação** após o usuário retomar o acesso. A RPC retornou `history_guarded=true` e `direct_insert_blocked=true`; `test:staging` passou nas 15 verificações de leitura. Seis leads e zero imóveis ativos preservados. Segunda conta recebeu/aceitou convite e foi ativada corretor/active para testes mediante autorização; sem CRECI/documentos/data de aprovação. SQL real confirmou acesso a apenas um contato atribuído e bloqueios; teste de escrita/histórico foi revertido. Duas contas simultâneas passaram também no navegador: recarga, conflito com texto preservado, revisão/histórico e logout independente. Sessões encerradas, sem handoff pendente.
11. `../migrations/20261205_lead_history_authorship.sql` vincula novas notas à conta/horário do servidor, preservando o prefixo e a versão. **Preparada/testada somente isoladamente, NÃO aplicada neste projeto ou na produção.** Sete casos novos e56SQL completos aprovados; ensaio nativo17.12 com restauração e autoria passou. Validar no serviço real quando houver acesso autorizado disponível.


Não executar os scripts históricos como setup final. Esta base não importa dados de produção nem cria contas, senhas ou administradores. Contas e promoção de acesso são etapas separadas, com autorização apropriada. Configurar responsável, prazo e cota antes de habilitar o fluxo.

`tests/security/staging-base.test.js` verifica em PGlite o bloqueio inicial, a recusa de reaplicação, as duas migrações e a solicitação idempotente até o atendimento. Auth/Storage são interfaces SQL isoladas; não representam teste remoto ou entrega de e-mail.

Projeto criado pelo usuário e conferido no painel em 03/12/2026: `gbdhtzofzycpfqbaokdy`, nome `vivabelle-homologacao`, região `us-east-1`. O projeto operacional continua separado, `kgmbdsamqczrkcphopbd`. Não copiar dados privados entre eles. Nenhuma senha deve ser colocada em variável `VITE_*`, documentação ou Git.

## Aplicação e servidor local

Em 03/12/2026, base e duas migrações do commit `d53e3c9` foram aplicadas juntas, em uma transação, somente no projeto de homologação. O SQL Editor retornou sucesso. Consulta posterior confirmou 11 tabelas públicas e 11 com RLS, bucket de documentos privado, zero usuários Auth, imóveis e leads, e RPC com versão 1, enabled=false e ready=false. A indicação main/PRODUCTION do painel é o nome da branch interna desse projeto novo, não o projeto operacional.

Configuração local ignorada pelo Git: `.env.homologacao.local`, somente com URL, chave publicável e opções públicas. Iniciar com `npm run dev:staging`. O comando exige o arquivo específico, confere exatamente a URL deste projeto, chave publicável e opções `VITE_OWNER_INTAKE_ENABLED=true`, `VITE_PUBLIC_CATALOG_VIEW_ENABLED=true` e `VITE_PUBLIC_LEAD_RPC_ENABLED=true`, usando porta 5175 em 127.0.0.1. Aplicar migrações antes de habilitar opções. A recusa de uma URL de produção foi exercitada e passou.

Teste reproduzível da API real: `npm run test:staging` (leitura/listagem). Para tentativas fictícias que devem ser negadas: `npm run test:staging -- --negative-write-probes`. O script recusa qualquer projeto diferente desta homologação; não usa sessão administrativa nem imprime chaves. `STAGING_PRIVATE_DOCUMENT_PATH` permite conferir um objeto de teste privado conhecido, e `STAGING_PUBLIC_PHOTO_PATH` confere uma foto pública conhecida. Não usar arquivos reais sem autorização nem incluir URLs assinadas. Se uma recusa regredir, uma tentativa negativa pode deixar uma fixture; conferir o identificador informado antes de limpar.

O navegador real abriu `/vender` em 5175 e mostrou indisponibilidade, sem formulário ou confirmação falsa, enquanto o serviço está desativado. Auth Site URL foi salvo como `http://127.0.0.1:5175`, com somente os dois retornos exatos `/cadastro-em-analise` e `/admin/redefinir-senha`. Nenhuma configuração do projeto operacional foi alterada.

Próximas etapas: contas de teste e autorização para seus papéis, responsável/prazo/cota, ativação somente na homologação e fluxo completo com sessão real. Nenhuma concessão administrativa nesse projeto novo foi feita. A configuração inicial não equivale a validar Auth, e-mail, concorrência ou o fluxo completo por navegador.

## API anônima real — 03/12/2026

Cliente separado do SDK, com somente a chave publicável da homologação e sem sessão/cookies, recebeu HTTP 401 e código 42501 ao consultar cada uma das sete tabelas privadas: leads, owner_requests, owner_notices, admin_users, visits, commissions e audit_logs. A RPC pública de disponibilidade retornou HTTP 200, versão 1, enabled=false e ready=false. O catálogo público respondeu HTTP 200 com lista vazia. Todas as nove verificações passaram e foram somente de leitura, sem criar contas, leads ou anúncios.

Essa rodada comprova as recusas anônimas nesses endpoints reais, sem substituir testes de uma sessão autenticada, diferenciação entre corretores ou documentos existentes no Storage. A autorização para a conta/papéis de teste continua pendente.
