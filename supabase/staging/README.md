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
6. `../migrations/20261203_public_lead_intake.sql` fecha INSERT direto dos contatos e cria RPC validada/idempotente. **Ainda não aplicada remotamente**. Só depois de homologá-la, habilitar `VITE_PUBLIC_LEAD_RPC_ENABLED=true` e conferir contatos/interesse e owner RPC pelo navegador.

Não executar os scripts históricos como setup final. Esta base não importa dados de produção nem cria contas, senhas ou administradores. Contas e promoção de acesso são etapas separadas, com autorização apropriada. Configurar responsável, prazo e cota antes de habilitar o fluxo.

`tests/security/staging-base.test.js` verifica em PGlite o bloqueio inicial, a recusa de reaplicação, as duas migrações e a solicitação idempotente até o atendimento. Auth/Storage são interfaces SQL isoladas; não representam teste remoto ou entrega de e-mail.

Projeto criado pelo usuário e conferido no painel em 03/12/2026: `gbdhtzofzycpfqbaokdy`, nome `vivabelle-homologacao`, região `us-east-1`. O projeto operacional continua separado, `kgmbdsamqczrkcphopbd`. Não copiar dados privados entre eles. Nenhuma senha deve ser colocada em variável `VITE_*`, documentação ou Git.

## Aplicação e servidor local

Em 03/12/2026, base e duas migrações do commit `d53e3c9` foram aplicadas juntas, em uma transação, somente no projeto de homologação. O SQL Editor retornou sucesso. Consulta posterior confirmou 11 tabelas públicas e 11 com RLS, bucket de documentos privado, zero usuários Auth, imóveis e leads, e RPC com versão 1, enabled=false e ready=false. A indicação main/PRODUCTION do painel é o nome da branch interna desse projeto novo, não o projeto operacional.

Configuração local ignorada pelo Git: `.env.homologacao.local`, somente com URL, chave publicável e opções públicas. Iniciar com `npm run dev:staging`. O comando exige o arquivo específico, confere exatamente a URL deste projeto, a chave publicável e as opções `VITE_OWNER_INTAKE_ENABLED=true` e `VITE_PUBLIC_CATALOG_VIEW_ENABLED=true`, e usa porta 5175 em 127.0.0.1. Aplicar as migrações antes de habilitar as opções. Não usar o comando genérico para evitar herdar o backend operacional sem perceber. A recusa de uma URL de produção foi exercitada e passou.

O navegador real abriu `/vender` em 5175 e mostrou indisponibilidade, sem formulário ou confirmação falsa, enquanto o serviço está desativado. Auth Site URL foi salvo como `http://127.0.0.1:5175`, com somente os dois retornos exatos `/cadastro-em-analise` e `/admin/redefinir-senha`. Nenhuma configuração do projeto operacional foi alterada.

Próximas etapas: contas de teste e autorização para seus papéis, responsável/prazo/cota, ativação somente na homologação e fluxo completo com sessão real. Nenhuma concessão administrativa nesse projeto novo foi feita. A configuração inicial não equivale a validar Auth, e-mail, concorrência ou o fluxo completo por navegador.

## API anônima real — 03/12/2026

Cliente separado do SDK, com somente a chave publicável da homologação e sem sessão/cookies, recebeu HTTP 401 e código 42501 ao consultar cada uma das sete tabelas privadas: leads, owner_requests, owner_notices, admin_users, visits, commissions e audit_logs. A RPC pública de disponibilidade retornou HTTP 200, versão 1, enabled=false e ready=false. O catálogo público respondeu HTTP 200 com lista vazia. Todas as nove verificações passaram e foram somente de leitura, sem criar contas, leads ou anúncios.

Essa rodada comprova as recusas anônimas nesses endpoints reais, sem substituir testes de uma sessão autenticada, diferenciação entre corretores ou documentos existentes no Storage. A autorização para a conta/papéis de teste continua pendente.
