# Captação de proprietários — revisão e implantação

Estado atual após a senha: [AUDITORIA_HOMOLOGACAO_20261204.md](AUDITORIA_HOMOLOGACAO_20261204.md). O fluxo foi novamente exercitado após fechar INSERT direto, com um lead/aviso por reenvio, rascunho, atendimento e lembrete cancelado. As RPCs internas exigem execução autenticada; novas migrações e deploy continuam sem aplicação/aprovação na produção. As contagens anteriores abaixo são históricas.

## Atualização: fluxo real exercitado em homologação

Após autorização para a conta de teste, a rodada de 03/12/2026 percorreu formulário anônimo → confirmação → CRM → responsável/prazo → rascunho → atendimento/lembrete cancelado. Reenvio manteve um lead e um aviso; falha real preservou campos. Pendente/corretor/admin/suspenso foram exercitados na mesma conta, restaurada admin/active ao final. Autorizações fictícias separadas foram testadas e revogadas; não houve anúncio salvo/publicado nem comissão. O relatório com evidências, estado final e limites está em [supabase/staging/VALIDACAO_20261203.md](supabase/staging/VALIDACAO_20261203.md). Os relatos abaixo de conta e fluxo ainda pendentes são anteriores a essa rodada. Testes entre contas/sessões diferentes, SMTP e preparação final de publicação ainda não estão concluídos.

## Homologação real criada e inicializada — 03/12/2026

O usuário criou `vivabelle-homologacao` (`gbdhtzofzycpfqbaokdy`). A base vazia fechada e as duas migrações foram aplicadas juntas em uma transação somente nesse projeto, com sucesso no SQL Editor. Foram conferidas 11 tabelas com RLS, documentos privados, nenhuma conta ou dado importado e captação desativada. O site separado em 127.0.0.1:5175 respondeu corretamente ao estado desativado; os dois retornos exatos de Auth foram salvos. A versão operacional permanece em seu projeto anterior, sem a migração nova. Detalhes e limites atuais em `supabase/staging/README.md`; as referências abaixo à ausência de homologação descrevem as rodadas anteriores.

As verificações de segurança passaram agora em **34 casos** (32 anteriores e dois da base vazia). Lint passou com avisos de manutenção. O comando `npm run dev:staging` foi iniciado e sua recusa da URL operacional também foi testada. O fluxo completo real e os papéis das contas de homologação ainda precisam ser exercitados; não foram considerados aprovados por esses resultados.

## Revalidação direcionada — 03/12/2026

Executada sobre `master` em `5b7cd49`, com árvore limpa, após o pedido de validar o próximo passo. **13 unitários, 32 de permissões e 8 testes direcionados de navegador passaram**. A rodada do navegador terminou em 33 segundos e cobriu entrada pelo rodapé e assunto de contato, reenvio após resposta perdida sem duplicar lead/aviso, indisponibilidade sem confirmação falsa, responsável/prazo configuráveis, revisão de rascunho, atendimento/cancelamento do lembrete, autorizações separadas e acessibilidade do perfil.

Os comandos foram `npm run test:unit`, `npm run test:security` e Playwright direcionado a `owner-intake.spec.js`, aos dois casos locais de proprietário/configuração e à acessibilidade de `/admin/profile`. Logs ignorados pelo Git: `owner-validation-unit.log`, `owner-validation-security.log` e `owner-validation-browser.log`. Lint e build já haviam passado no mesmo código, na revisão imediatamente anterior; não foram repetidos por esta atualização documental.

**Esta rodada é isolada, não homologação do serviço Supabase.** O banco dos testes é PGlite, e o navegador usa demonstração local e contratos HTTP interceptados. A migração nova não foi aplicada à produção e o fluxo remoto continua desativado. Para validar o fluxo novo no serviço real, ainda falta disponibilizar o projeto separado descrito no roteiro de ativação. Não confundir os testes reais de login/arquivos do projeto existente com validação remota desse fluxo.

## Ponto de partida confirmado

Revisão iniciada em `master`, commit `85fe1f2`, com árvore limpa. A referência `3375aeb` informada pelo usuário é ancestral; as correções posteriores de contraste, auditoria e upload e as verificações reais do CRM foram preservadas. Não houve reconstrução do site ou migração nova aplicada em produção.

## Achados antes das alterações

| Evidência | Situação confirmada |
| --- | --- |
| `src/pages/HomePage/ListingCTA.jsx:14` e `:24` | O formulário não tem cidade/bairro próprios; tipo e objetivo são concatenados na mensagem e enviados como contato genérico. |
| `src/pages/HomePage/ListingCTA.jsx:62` | Endereço completo obrigatório já na primeira solicitação. |
| `src/lib/api.js:24` | Inserção direta de lead, sem chave de idempotência, recibo próprio ou aviso transacional. O erro do backend já impede confirmação falsa. |
| `supabase/migrations/20261201_existing_project_crm.sql:46` | O modelo de leads existente não diferencia proprietário nem contém os dados estruturados de captação, rascunho, primeiro atendimento e autorizações. |
| `supabase/migrations/20261201_existing_project_crm.sql:375` | A atribuição existente depende do imóvel ou da configuração de rodízio; contatos genéricos podem permanecer na fila manual. |
| `src/pages/Admin/LeadsPage.jsx:44`, `:178`, `:190` | Status, anotação e responsável já são gravados no CRM, inclusive com validação real anterior. Não há prazo, lembrete cancelável ou resposta revisável próprios do proprietário. |
| `src/pages/Admin/LeadsPage.jsx:204` | Os atalhos de WhatsApp usam uma resposta genérica; não há rascunho específico revisado no CRM. Nenhuma mensagem é enviada automaticamente pelo código atual. |

As linhas acima registram o código anterior à implementação, no commit de partida. Registros antigos serão preservados; não se tentará reconstruir campos estruturados a partir de mensagens históricas ambíguas.

## Decisões de implementação

- Reutilizar o formulário e o CRM, com alteração aditiva no banco. Dados de proprietário ficam ligados ao lead existente, sem mover os leads antigos.
- Nova entrada pública por função transacional: validação do servidor, proteção contra reenvio com a mesma chave, limite por contato e campo contra preenchimento automatizado. Reenvio confirmado devolve o mesmo recibo; uma solicitação intencionalmente nova usa outra chave. Não prometer proteção completa contra bots sem um gateway de limitação validado.
- Criar lead, dados estruturados, responsável, prazo, aviso interno único e lembrete agendado na mesma transação. O lembrete é interno ao painel, fica vencido quando chega o prazo e é cancelado ao registrar o primeiro atendimento. Nenhum envio externo está incluído.
- Produzir resposta inicial em rascunho; revisão e registro do atendimento são atos explícitos da equipe. Registrar autorização de anúncio e de fotos separadamente, com evidência e ator autenticado. Não criar comissão automaticamente.
- Anúncios preparados a partir de um proprietário mantêm o vínculo de origem. Publicação exige as autorizações registradas e revisão administrativa, mesmo se a moderação geral estiver desligada. Revogação impede a continuidade de publicação dos anúncios vinculados.
- Ativar a integração nova apenas com a configuração de ambiente e o esquema revisado. O backend de produção existente não receberá a migração sem aprovação específica.

## P0 — ambiente e limites

No início da revisão, o usuário informou não ter projeto separado de homologação nem destinatário autorizado e pediu testes isolados. Em 03/12/2026 autorizou o e-mail comercial configurado e abriu o Gmail: convite e recuperação foram recebidos de verdade, o retorno abriu a página local correta e uma conta inicialmente pendente foi bloqueada no CRM. O usuário depois redefiniu a senha manualmente e entrou novamente; a ativação administrativa posterior teve autorização específica. Também foram comprovados upload/leitura de dois anexos fictícios próprios, expiração do link e bloqueio anônimo no Storage real. Após confirmação específica, os dois arquivos e seus vínculos foram removidos, preservando conta e anúncio; veja limites e inventário em `PREPARACAO_PUBLICACAO.md`. Isso não valida o novo fluxo estruturado nem o credenciamento público completo. Não há homologação separada informada nem Docker/Supabase CLI nas verificações iniciais. PostgreSQL isolado e interceptações HTTP continuam sendo testes isolados.

A rodada anterior validou no serviço real o contato genérico (com sessão e anônimo), CRM, visita, comissão fictícia, foto de anúncio, saída e bloqueio após sair. Todos os registros fictícios autorizados foram removidos. Essa rodada não comprova o fluxo novo de proprietários.

Ainda será necessário um Supabase separado com a nova migração, contas de teste de cada papel e destinatário autorizado para validar o fluxo completo novo, documentos privados, confirmação/recuperação de senha e entrega real de e-mail. Domínio, SMTP, identidade empresarial e acesso continuam pendências de implantação. Não enviar mensagens a clientes, aplicar migrações novas em produção ou fazer deploy sem aprovação específica.

## Critérios a comprovar nos testes isolados

1. Uma solicitação e seus reenvios criam um lead e um aviso, com o mesmo recibo, sem expor dados privados. Nova solicitação legítima é aceita com nova chave dentro do limite.
2. Erro de gravação mantém os campos e não exibe confirmação. Reenvio após resposta perdida não duplica o lead.
3. Anônimo, pendente, suspenso e corretor não atribuído não leem nem modificam dados privados do fluxo.
4. Responsável e administrador revisam o rascunho; o registro explícito de atendimento cancela o lembrete no servidor. Reatribuição mantém o histórico e transfere acesso ao responsável correto.
5. Autorizações de anúncio e fotos são independentes e não podem ser forjadas pelo formulário público. Nenhum anúncio originado do fluxo fica ativo sem autorização e revisão humana.
6. Migração aditiva e repetível preserva os registros antigos e as permissões de catálogo, CRM, visitas, comissões e histórico.

Referências técnicas: [funções e privilégios no Supabase](https://supabase.com/docs/guides/database/functions), [RLS](https://supabase.com/docs/guides/database/postgres/row-level-security) e [bloqueios transacionais no PostgreSQL](https://www.postgresql.org/docs/current/explicit-locking.html). São referências de implementação, não evidência de validação do ambiente deste projeto.

## Implementação entregue, desativada no backend existente

| Arquivo e ponto de entrada | Comportamento |
| --- | --- |
| `src/pages/HomePage/ListingCTA.jsx:60`, `src/components/OwnerIntakeForm.jsx:10` | Mesmo espaço visual do formulário, com cidade, bairro, tipo e objetivo. Endereço completo fica para a avaliação/cadastro posterior. Recibo somente após resposta confirmada. Falhas preservam os campos. |
| `src/lib/ownerIntake.js:23`, `src/lib/ownerIntakeApi.js:20` | Reenvio reutiliza UUID vinculado ao hash dos dados normalizados. Sessão guarda hash e chave, sem nome/telefone; armazenamento bloqueado conserva a chave em memória enquanto a página está aberta. “Nova solicitação” gera outra chave. |
| `supabase/migrations/20261202_owner_intake.sql:125` | RPC transacional valida campos e tamanhos, verifica consentimento de contato, limita solicitações por contato e grava lead, responsável, prazo, aviso único e recibo. Falha reverte a transação inteira. |
| `supabase/migrations/20261202_owner_intake.sql:206`, `:265` | Atendimento e alterações do CRM usam a sessão autenticada, bloqueio de linha e histórico acrescentado pelo servidor. Reatribuição transfere o acesso; não aceita histórico/ator fornecidos pelo navegador. |
| `src/pages/Admin/LeadsPage.jsx:304`, `src/components/Admin/OwnerLeadWorkflow.jsx:11` | Identificação de proprietário, prazo, aviso interno, rascunho revisável, registro explícito de primeiro atendimento e cancelamento persistente do lembrete. Sem envio automático de mensagem. |
| `src/pages/Admin/AgencySettingsPage.jsx:93` | Administração configura ativação, responsável padrão ou rodízio, prazo entre 1 e 168 horas e cota por contato entre 1 e 60 solicitações/hora. Não escolhe administrador legado ao acaso. |
| `src/pages/Admin/PropertyFormPage.jsx:192`, `supabase/migrations/20261202_owner_intake.sql:303` | Preparação manual de anúncio vinculado à origem; autorizações de anúncio e fotos registradas separadamente, com evidência, data e ator. Corretor sempre prepara rascunho para revisão. Revogação pausa anúncios ativos vinculados; não permite remover o vínculo para contornar a regra. |

A migração é **proposta local, não aplicada ao Supabase real**. Por padrão, `owner_intake_enabled=false` e `VITE_OWNER_INTAKE_ENABLED=false`. O site real conserva o formulário anterior até a implantação específica. A demonstração habilita o fluxo apenas no navegador e anuncia essa condição.

Os dados antigos continuam com origem `general`, sem inferência de campos a partir de textos antigos. O histórico anterior fica preservado; alterações do novo atendimento acrescentam eventos. Concessão e revogação guardam evidências anteriores na auditoria. Bloqueios transacionais serializam autorização e publicação; a concorrência entre sessões reais ainda precisa ser exercitada em homologação.

O aviso e o lembrete são registros internos. O painel mostra o vencimento ao abrir e atualiza a avaliação do prazo a cada minuto enquanto a ficha está aberta. **Não existe envio em segundo plano, e-mail, notificação push ou integração externa de lembrete nesta entrega.** A demonstração não comprova segurança, cotas ou concorrência do serviço real.

## Resultados executados

| Verificação | Resultado e alcance |
| --- | --- |
| `npm run test:unit` | **13 passaram**, incluindo normalização, reenvio, solicitação nova e bloqueio do armazenamento pelo navegador. |
| `npm run test:security` | **32 passaram** em PostgreSQL isolado PGlite: 19 anteriores + 13 do fluxo novo. Incluem rollback injetado no aviso, reenvio único, RLS por papel/atribuição, cancelamento, consentimentos, moderação e preservação após reaplicar migração. Auth e Storage são interfaces de teste. |
| `npm run test:e2e` | **73 passaram** na consolidação mais recente, em 2,9 minutos, seguidos de um novo teste local aprovado separadamente (74 casos cobertos): demonstração, produção sem backend e contratos HTTP simulados. Cobrem resposta perdida, chave de reenvio, um lead/aviso, atendimento, autorizações, rascunho, indisponibilidade, caminhos de captação, sessão e a revisão de perfil/arquivos descrita em `PREPARACAO_PUBLICACAO.md`. Consolidações anteriores tinham 59 e 67 casos. |
| Regressão após revisão final | Mais **3 casos direcionados passaram**: reenvio e armazenamento, atendimento local e configurações. A revisão final acrescentou teste unitário de sessão bloqueada e retenção das evidências de autorização no teste de segurança; as suítes respectivas passaram novamente. |
| `npm run build` | Aprovado, com o fluxo remoto desativado por padrão. |
| `npm run lint` | Código 0, com 74 avisos de manutenção; a revisão de perfil removeu sete avisos anteriores. Nenhum aviso nos novos módulos do fluxo. |
| `npm run check:publish` | Após salvar os dados informados em 03/12/2026, passou de 11 para **7 pendências técnicas**. CNPJ/sede ainda refletem o modelo anterior e exigem revisão do enquadramento, conforme `PREPARACAO_PUBLICACAO.md`. Domínio/SEO, confirmação de e-mail e conservação de dados continuam pendentes. Consulta somente de leitura. Com o novo fluxo habilitado, também exige disponibilidade operacional da RPC. |
| Navegador manual | Demonstração isolada na porta 5174: solicitação fictícia → CRM com responsável/prazo/aviso → revisão de rascunho → primeiro atendimento → lembrete cancelado. Identidade visual preservada. Nenhuma mensagem enviada e nenhuma gravação no Supabase real. |

Na regressão direcionada, a primeira tentativa de redirecionar o log para dentro de `test-results/` impediu a limpeza da própria pasta no Windows. A execução foi encerrada sem resultado de teste; o log foi movido para fora dessa pasta e os três testes concluíram com código 0. Não contabilizar a tentativa interrompida como aprovação ou falha funcional.

## Ativação futura: passos concretos, sem executar em produção

Em 03/12/2026, o painel da organização Viva Belle apresentou a criação de projeto no plano FREE. O formulário foi preparado com nome `vivabelle-homologacao` e região Americas; não foi enviado, nenhum projeto foi criado e nenhuma senha foi preenchida pelo agente. A criação exige que o usuário defina a senha do banco no próprio navegador. Não copiar a senha para o chat, repositório ou configuração do frontend. A disponibilidade efetiva da cota gratuita precisa ser confirmada pelo serviço ao criar; se houver cobrança ou pedido de upgrade, interromper antes de contratar. A preparação não autoriza migração na produção existente.

1. Disponibilizar projeto Supabase separado e contas de teste: administrador, corretor responsável, outro corretor, pendente e suspenso. Para cadastro/recuperação, o e-mail comercial configurado já foi autorizado como destinatário de teste; preparar o provedor antes de enviar. Não usar contas de clientes nem ampliar esse escopo para outras mensagens.
2. Reproduzir o esquema revisado do projeto existente em homologação e aplicar `20261202_owner_intake.sql` **somente ali**, após revisão. Os scripts históricos não são uma configuração final segura.
3. Apontar uma configuração local/preview exclusivo para esse projeto, com chave publicável e `VITE_OWNER_INTAKE_ENABLED=true`. Manter o site principal e a produção com a opção desativada.
4. Na administração de homologação, selecionar responsável ativo ou rodízio disponível, prazo/cota e habilitar a captação. A RPC pública `owner_intake_status()` deve retornar versão 1, `enabled=true`, `ready=true`.
5. Repetir todos os critérios de aceite com o serviço real, inclusive reenvios concorrentes e perda de resposta, falha de gravação, reatribuição com duas sessões, atualização simultânea de consentimento/publicação, revogação e leitura anônima. Verificar Auth, documentos privados, upload e recuperação com entrega real ao destinatário autorizado.
6. Configurar identidade empresarial, domínio, retornos exatos de Auth, SMTP e confirmação de e-mail; executar `check:publish` e revisar conservação de dados e proteção contra abuso no gateway. O limite por contato reduz abuso, mas não limita atacantes que alternam números. Não inserir destinatário fictício em teste de entrega.
7. Somente depois desses resultados e da aprovação específica, planejar backup, migração e implantação de produção. Não considerar commit/push ou build local como publicação aprovada.

Paginação, envio externo de rascunhos e integrações de notificação ficaram fora desta entrega, conforme o escopo solicitado. Comissão permanece manual e não é criada nem paga por esse fluxo.

## Revisão adicional de entrada pública e sessão

Depois do commit `9289e6e`, a auditoria encontrou duas lacunas que não apareciam nos 59 testes anteriores:

- `src/hooks/useSupabaseAuth.jsx:46`: toda renovação de token colocava a autenticação em carregamento e retirava o perfil, desmontando as páginas privadas. Um teste reproduziu o desaparecimento de um formulário de anúncio preenchido durante uma consulta de perfil atrasada. A correção conserva a página para a mesma conta, revalida o perfil com prazo máximo de dez segundos e conserva a referência de dados idênticos. Troca de conta, saída, suspensão, perda de papel ou falha de consulta continuam retirando o acesso. Há regressões para anúncio e edição de perfil, suspensão, consulta indisponível, alteração de papel e saída durante resposta atrasada.
- `src/App.jsx:62` e `src/pages/ContatoPage/index.jsx:17`: “Vender”/“Anunciar meu imóvel” levavam ao contato genérico. Agora `/vender` e a escolha de anunciar em `/contato` reutilizam `OwnerIntakeForm` quando o fluxo está habilitado. Nome/telefone já preenchidos são aproveitados; indisponibilidade não desvia silenciosamente para uma inserção genérica. Com a opção desativada, o site anterior continua compatível e `/vender` seleciona o assunto de anúncio, com título/canonical próprios.

Os sete testes direcionados iniciais dessa revisão passaram, incluindo acessibilidade automatizada dos novos pontos de entrada. A primeira tentativa do caso de perfil indisponível excedeu a espera de cinco segundos do teste devido às retentativas reais do SDK para HTTP 503; o limite da expectativa foi alinhado aos dez segundos de timeout da aplicação. Não houve gravação no Supabase real ou mudança de permissões remotas.

A suíte completa ampliada terminou com **67 aprovações e nenhuma falha**, incluindo os seis casos de sessão, os dois caminhos adicionais de captação e todas as regressões anteriores. Build aprovado; lint continua com código 0 e 81 avisos de manutenção. Os testes unitários e SQL anteriores não foram repetidos nesta revisão, pois seus módulos não mudaram.

Depois da consolidação, três casos de sessão foram reforçados para aguardar o corpo da resposta e a atualização visual antes de conferir os campos; o teste de saída retorna à rota privada pelo histórico da mesma página. Os três passaram novamente, sem alteração do código da aplicação.
