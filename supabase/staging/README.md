# Base de homologação

Exclusiva para um projeto novo e separado. Não executar na produção existente.

Ordem de aplicação:

1. `empty-project-base.sql` cria quatro tabelas vazias com RLS e sem acesso para visitantes/equipe. Recusa execução se encontrar tabelas existentes da aplicação.
2. `../migrations/20261201_existing_project_crm.sql` configura CRM, Auth, Storage e permissões.
3. `../migrations/20261202_owner_intake.sql` adiciona a captação estruturada, desativada por padrão.

Não executar os scripts históricos como setup final. Esta base não importa dados de produção nem cria contas, senhas ou administradores. Contas e promoção de acesso são etapas separadas, com autorização apropriada. Configurar responsável, prazo e cota antes de habilitar o fluxo.

`tests/security/staging-base.test.js` verifica em PGlite o bloqueio inicial, a recusa de reaplicação, as duas migrações e a solicitação idempotente até o atendimento. Auth/Storage são interfaces SQL isoladas; não representam teste remoto ou entrega de e-mail.

Projeto criado pelo usuário e conferido no painel em 03/12/2026: `gbdhtzofzycpfqbaokdy`, nome `vivabelle-homologacao`, região `us-east-1`. O projeto operacional continua separado, `kgmbdsamqczrkcphopbd`. Não copiar dados privados entre eles. Nenhuma senha deve ser colocada em variável `VITE_*`, documentação ou Git.
