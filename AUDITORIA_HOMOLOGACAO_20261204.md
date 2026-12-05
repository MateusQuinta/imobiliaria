# VivaBelle — rodada após definição da senha

## Situação

Revisão na pasta principal `D:/Imobiliaria`, branch `master`, partindo de `85a94d5`. As alterações locais anteriores desta rodada foram preservadas. **Ainda não liberado para clientes.** Produção `kgmbdsamqczrkcphopbd` não recebeu migração ou deploy nesta rodada. Somente a homologação separada `gbdhtzofzycpfqbaokdy` recebeu mudanças.

O usuário concluiu a senha manualmente e devolveu o controle. O login por senha funcionou no site real, sem ler/copiar a credencial. Não há handoff pendente. Ao terminar os testes autenticados, o encerramento de sessão voltou ao login e tentar abrir `/admin/leads` novamente exigiu autenticação.

## Achados e alterações

### Preparação autônoma de backup — sem exportação real

Após o usuário retomar o painel, leitura SQL confirmou PostgreSQL17.12, seis leads, dois avisos e zero anúncios ativos. O Connect mostrou os parâmetros do pooler de sessão do projeto separado; somente host, porta, usuário e banco foram registrados, sem senha. A porta5432 respondeu. Nenhum banco foi exportado ou restaurado.

Foram preparados clientes PostgreSQL17.12 e 7-Zip26.06 portáteis no diretório ignorado do discoD. Origem/digests e assinatura válida da EnterpriseDB foram conferidos. O console portátil 7-Zip não é assinado; seus artefatos foram comparados aos digests da release oficial. Binários não entram no Git e não foi instalado servidor. `scripts/backup-tools.lock.json` fixa arquivos/hashes; `scripts/certs` contém somente a CA pública obtida do endereço indicado pelo código oficial Supabase.

`scripts/backup-staging-database.mjs` limita a origem à homologação e requer TLS com CA/hostname verificados, hashes dos utilitários, destino fora do repositório e DACL protegida contendo apenas usuário atual/SYSTEM. A conexão é configurada para leitura. Cria arquivo lógico e papéis sem senhas de papéis; criptografa corpo/nomes e testa integridade antes de registrar sucesso. Senhas não são argumentos nem arquivos de configuração. O relatório mantém restauração/bytesStorage como falsos. Detalhes e limites em [BACKUP_HOMOLOGACAO.md](BACKUP_HOMOLOGACAO.md).

O teste novo de pasta privada revelou que a leitura gerenciada de ACL não comprovava seus campos nesse ambiente. A implementação agora confere o SDDL exportado pelo Windows e recusa herança, terceiros, direitos insuficientes e pasta preexistente. Os testes positivos e negativos passaram com diretórios vazios fictícios. A criptografia foi testada recuperando conteúdo fictício com senha Unicode e recusando chave incorreta. Uma particularidade do `-p` vazio na leitura do 7-Zip foi corrigida antes de qualquer uso real.

O primeiro `.ps1` foi recusado pela política local e descartado. A janela nativa é compilada do C# revisado sem alterar essa política; o modo de teste verifica JSON/UTF-8 por stdin com fixture e sem abrir interface ou conectar ao banco. A primeira verificação de Unicode expôs a codificação padrão do stream .NET; envio explícito UTF-8 corrigiu e o teste passou. A janela real não foi aberta, pois o usuário está ausente e pediu avanço sem intervenções.

Resultados atuais: **38 unitários aprovados**, incluindo nove casos de proteção/criptografia/ACL/transporte; lint saída0 com **71 avisos**, sem os dois avisos introduzidos pelo utilitário inicial; build aprovado. `check:publish` atual continua com **13 pendências**, leitura apenas. SQL49 e navegador97 anteriores permanecem com seus escopos; nenhum código de aplicação ou migração mudou nesta preparação. Pré-verificação TLS real com CA correta passou; CA incorreta falhou antes de autenticação. Nenhuma credencial real foi recebida e nenhum resultado fictício foi tratado como restauração real.

### Duas sessões reais — concluído após redefinição manual

O usuário concluiu a nova senha e devolveu o controle. O segundo corretor entrou por senha em localhost:5175 com os campos já preenchidos, sem o agente ler/copiar a credencial. A administração entrou em 127.0.0.1:5175 usando o preenchimento existente. As duas contas permaneceram autenticadas ao mesmo tempo em origens separadas, no mesmo projeto de homologação. Recarregar ambas preservou os perfis: administração com seis leads e corretor com apenas o contato atribuído.

Edição concorrente no serviço real: ambas abriram o mesmo contato fictício; o corretor digitou uma anotação e a administração salvou primeiro. A gravação com versão antiga do corretor foi recusada, com aviso persistente e texto mantido. “Atualizar dados do funil” carregou a anotação administrativa sem apagar o campo digitado. Após revisão, o corretor salvou. Recarregar as duas sessões e reabrir a ficha confirmou as duas anotações e o responsável correto. Estas duas notas identificadas como `QA MULTISSESSÃO` permanecem no histórico da fixture; não foram apagadas nem houve contato externo.

O corretor tentou abrir diretamente configurações, equipe, aprovações e auditoria; as quatro rotas voltaram ao dashboard, sem menu administrativo. Imóveis e visitas mostraram nenhum registro; comissões mostraram zero e exportação desabilitada. A administração, simultaneamente, continuou vendo a comissão fictícia de 62,53 e volume 1.000,50. Esses resultados de interface complementam as recusas de RLS no SQL real descritas abaixo; não substituem a verificação do servidor.

Sair do corretor levou ao login e tentar `/admin/leads` exigiu autenticação. Recarregar a administração confirmou que a outra conta continuava conectada, com sua comissão preservada. Depois, a administração também saiu; acesso direto ao CRM voltou ao login. Não há handoff pendente. Abas duplicadas, e-mail e sessão do corretor foram fechados; a tela de acesso local ficou disponível. Nenhuma senha foi solicitada no chat, lida ou copiada pelo agente.

Duas verificações anônimas adicionais na API real passaram: o ID da nova conta não aparece no diretório público e o catálogo retorna zero imóveis ativos. Somente chave publicável e consultas de leitura; nenhum dado privado retornado. O script pontual está no diretório local ignorado. As contagens automatizadas anteriores permanecem 29 unitários, 49 SQL e 97 navegador; esta rodada manual não aumenta esses números. Sem mudança de código da aplicação, dependências ou migrações, essas suítes e o build não foram repetidos. Produção, backup/restauração, SMTP operacional e demais gates de lançamento continuam pendentes.

### Segunda conta — aceite confirmado

Após o usuário informar que concluiu o convite, consulta administrativa somente de leitura no projeto de homologação confirmou `email_confirmed=true`, `signed_in=true`, `role=corretor` e `status=pending`. Isso comprova confirmação e entrada registrada pelo Auth; não comprova senha definida nem login por senha no navegador controlado. Abrir `/admin/leads` nesse navegador voltou a `/admin/login`, sem sessão local.

Teste SQL inicial no serviço real, em transação revertida, usou o papel authenticated e as identidades exatas das duas contas existentes: administração viu seis leads; a segunda conta ainda pendente viu zero. A consulta não filtrou responsável no cliente. Resultado `passed=true`. O handoff anterior foi encerrado pelo retorno do usuário.

O usuário autorizou a ativação descrita. Somente `status` da segunda conta mudou de pending para active no projeto de homologação, preservando corretor, CRECI/documentos e data de aprovação ausentes. É acesso técnico a fixtures; não constitui aprovação profissional. Foi atribuído a ela exatamente o contato fictício já inventariado, antes sem responsável. Os demais dados foram preservados.

Novo teste SQL real com as duas identidades: administração vê seis leads; novo corretor vê um, exclusivamente o atribuído; não vê lead alheio nem sem responsável; UPDATE alheio altera zero linhas; autopromoção e leitura da coluna CPF recebem 42501. Todas as verificações passaram dentro de transação revertida. Consulta posterior confirmou os dois perfis corretos, seis leads, dois avisos e zero anúncios ativos.

Outro teste SQL real confirmou gravação no próprio atendimento pelo corretor, recusa da gravação administrativa com versão antiga (zero linhas), recusa do cliente antigo que substitui histórico (40001) e preservação das duas interações ao atualizar a cópia. Transação revertida; consulta posterior confirmou notas e histórico temporários ausentes e atribuição preservada. Testes SQL sequenciais com duas identidades não equivalem a duas sessões simultâneas de navegador.

No navegador, a conta comercial entrou com o preenchimento de credenciais já disponível, sem ler/copiar senha. Dashboard confirmou administração, seis leads e zero imóveis ativos; CRM carregou os seis registros. Foi preparada uma sessão separada em localhost:5175 para a segunda conta. Não havia preenchimento de senha disponível para ela; o usuário informou não saber a senha.

Recuperação da segunda conta: formulário real em 127.0.0.1:5175 aceitou a solicitação; mensagem do Supabase Auth chegou ao destinatário autorizado às 19:06. O botão da mensagem mais recente apontava para o projeto de homologação e o retorno exato `/admin/redefinir-senha`; somente host/caminho do destino foram conferidos, sem copiar links/tokens. A página “Nova senha” abriu. Nenhuma nova credencial foi preenchida ou submetida pelo agente; etapa deixada para a titular.

Abrir a recuperação autenticou a segunda conta em 127.0.0.1 e substituiu a sessão comercial nessa origem. A aba já aberta do CRM passou a mostrar somente o contato atribuído, sem link de Configurações. É uma sessão real obtida por recuperação, não um login por senha nem duas contas simultâneas. Após a definição manual, restabelecer a administração e entrar com o corretor na origem separada antes de concluir o teste conjunto. Não extrair sessões/tokens para transferir acesso.

O dashboard Supabase voltou ao login durante a consulta dos callbacks; não houve repetição de OAuth ou alteração de configuração. A recuperação usou o retorno 127.0.0.1 já validado; o retorno localhost:5175 não foi confirmado nesta consulta. Abas intermediárias duplicadas foram fechadas.

### Continuação atual — histórico e edição concorrente

Partindo de `be6d1ec`, árvore limpa, a revisão confirmou que o CRM comum enviava todo o histórico de uma cópia antiga do lead. Reprodução em PostgreSQL isolado: salvar A e depois B, ambos baseados no mesmo histórico original, apagava A. O fluxo estruturado de proprietário já usava RPC atômica; não foi confundido com esse caminho comum.

- `src/lib/leadUpdates.js:9` condiciona a gravação à versão `updated_at` recebida, retorna o registro completo confirmado e recusa resposta incompleta. Só ID/versão vão no filtro; notas e histórico não são colocados na URL. Versão ausente, zero linhas ou conflito não são apresentados como sucesso.
- `src/pages/Admin/LeadsPage.jsx:229` mantém anotação/motivo preenchidos após conflito e oferece atualização dentro da ficha/modal. Depois de recarregar os dados, o responsável revisa o histórico novo e pode salvar. A resposta confirmada atualiza a versão para a próxima edição. Permissões, campos e fluxo owner foram preservados.
- `supabase/migrations/20261204_lead_history_guard.sql:6` impede apagar/reordenar/substituir interações anteriores e atribui uma nova versão pelo servidor em todo UPDATE, inclusive nota e atribuição. Reenvio de histórico desatualizado é recusado mesmo por cliente antigo sem filtro de versão. Não reescreve os registros existentes.
- A guarda foi aplicada **somente à homologação**. SQL real com papel authenticated confirmou seis resultados: primeira gravação, versão alterada, segunda gravação com versão antiga sem linhas, cliente antigo recusado, histórico preservado e RPCs owner funcionais. Tudo dentro de transação revertida; consulta posterior confirmou ausência das notas transitórias, rascunho original, seis leads, dois avisos e zero anúncios ativos.
- `supabase/migrations/20261204_lead_history_status.sql` foi aplicada **somente na homologação**, após o usuário retomar o acesso ao painel. Ela amplia a RPC de disponibilidade com `history_guarded` e confere INSERT tanto de visitante quanto autenticado nas tabelas históricas. A consulta real confirmou os dois sinais verdadeiros, seis leads e zero imóveis ativos. Os testes isolados de trigger desabilitado e grant legado indevido recusaram a disponibilidade técnica. A presença do trigger não substitui os testes de comportamento.

Resultado final: **29 unitários, 49 de permissões e 97 de navegador aprovados**, estes em 3,6 minutos; build aprovado e lint saída 0 com **71 avisos**. O novo teste de duas abas usa backend interceptado e a mesma conta fictícia; não prova duas contas reais. Preservou três interações anteriores e o texto da aba antiga, recusou a sobrescrita e salvou depois da atualização/revisão. O teste de motivo de perda também mantém seu texto após conflito.

`test:staging` atual: **15 verificações de leitura aprovadas, zero falhas**, após aplicar a migração de status somente na homologação. A pendência anterior de sinal RPC foi resolvida; o comportamento da guarda já havia passado no SQL real acima. Log local ignorado: `audit-lead-history-stage-final.log`. `check:publish` de produção continua com 13 pendências e saída 1 na última execução. Nenhuma produção/deploy novo.

O usuário retomou o acesso ao painel manualmente. A busca pelo segundo e-mail autorizado não encontrou conta anterior. O Supabase confirmou o envio de um convite e criou uma conta Auth ainda sem confirmação/último login. Leitura SQL do perfil confirmou `corretor/pending`, CRECI ausente e documentos ausentes, sem conceder acesso ao CRM. **Recebimento confirmado no Gmail; aceite e login dessa conta ainda não validados.** Endereço e UUID estão somente no inventário local ignorado. Uma concessão posterior de acesso ativo exige autorização apropriada e não equivale a aprovação profissional.

Verificação posterior de entrega: o Gmail da segunda conta mostrou o convite do Supabase Auth, recebido às 17:59. A mensagem foi aberta e deixada para aceite manual; nenhum link/token foi copiado e nenhuma senha foi preenchida. Recebimento confirmado; aceite, login e isolamento entre duas contas continuam pendentes. A prévia local estava encerrada, sem listener em 5175; foi reiniciada com `npm run dev:staging` e respondeu HTTP 200.

Histórico do impedimento anterior: tentativas pelo GitHub voltaram ao login. Uma captura automática exibiu parâmetros OAuth; eles não foram reproduzidos nem copiados para arquivos do projeto. Não tentar adivinhar credenciais ou trocar senhas automaticamente.

Diagnóstico posterior, sem alterar credenciais: C: passou a ter cerca de 1,2 GB livres; não foi necessário apagar arquivos. Os registros de console disponíveis não mostraram erro de quota/armazenamento. Uma tentativa adicional pelo provedor já usado voltou novamente ao login, sem registrar URLs/tokens do retorno. O único aviso de Auth disponível tratava de uma opção de biblioteca descontinuada, sem comprovar a causa do problema. O [status oficial do Supabase](https://status.supabase.com/) indicava operação normal na consulta; isso não comprova acesso da conta nem exclui falha específica. Não continuar repetindo login ou tentar usar outra conta por suposição.

O aviso pertence ao dashboard externo; `src/lib/supabase.js` da aplicação não configura essa opção de lock. Não foi alterado o site para contornar um aviso de outro serviço. Descoberta de alternativas: nenhuma ferramenta Supabase/PostgreSQL conectada na sessão, comandos supabase/psql não encontrados e variáveis administrativas consultadas não configuradas. O catálogo encontrou uma opção Supabase não instalada; somente os metadados foram consultados. Não foi auditada, instalada, conectada ou autorizada, nem houve ampliação de acesso. Uma conexão nova exige revisão da origem/permissões e autenticação apropriada; não foi solicitada durante a ausência do usuário.

O teste de duas abas recebeu verificação WCAG automatizada também **durante o conflito**, antes de atualizar os dados, e passou em rodada direcionada (14,4 segundos no total). Continua sendo um dos 97 casos, sem inflar a contagem. A aplicação não mudou nessa rodada; não foram repetidos build, unitários, SQL ou a suíte inteira sem necessidade. Esse teste não substitui avaliação assistiva completa.

### Rodadas anteriores desta auditoria

Revisão de telas a partir de `0702dd6`: falhas ao carregar aprovações, equipe, imóveis, auditoria e CRM eram apresentadas como listas vazias. Um teste antes da alteração reproduziu “Fila limpa! Nenhuma aprovação pendente” e “Todos os corretores ... revisados” após HTTP 403, em navegador isolado com backend interceptado. `ApprovalsPage.jsx:218`, `BrokersManagementPage.jsx:225`, `PropertiesPage.jsx:215`, `AuditLogsPage.jsx:187` e `LeadsPage.jsx:267` agora exibem erro acessível e “Tentar novamente”. Contagem de equipe, tabela/ações e lembrete antigo ficam ocultos durante erro/carregamento; CSV da auditoria fica desabilitado até carregar os eventos. Não há mudança de permissões ou banco.

Os cinco testes novos de falha → nova tentativa → registros recuperados passaram, incluindo acessibilidade nos estados de erro e ausência de gravações. A primeira rodada após a correção teve três aprovados e um achado `select-name` no filtro de imóveis; o filtro recebeu nome acessível e a rodada de cinco casos passou em 19,9 segundos. A suíte completa final passou nos **96 casos em 3,5 minutos** (`audit-admin-loading-browser-full.log`). Build aprovado; lint saída 0 com **73 avisos**. Não houve mudança de SQL, dependências ou funções unitárias; os 47 testes de permissões e 25 unitários anteriores continuam com esse escopo. `check:publish` foi executado após o novo build e manteve 13 pendências, sem alterar dados. Componentes antigos de blog/estatísticas/financiamento foram localizados, mas não estão montados na homepage atual; suas referências não foram tratadas como links visíveis quebrados ou motivo para reconstruir o site.

Continuação local a partir de `085cebc`, árvore limpa: o verificador aceitava `response.ok` nas checagens de tabelas privadas, mesmo com HTTP 200. `scripts/check-publish.mjs:37` agora usa `scripts/lib/private-access-checks.mjs`, exigindo HTTP 401/403 com código PostgreSQL 42501 para nove tabelas da arquitetura revisada. Todas as consultas usam `limit=0`; não leem valores de registros nem fazem escritas. Chave inválida, tabela ausente, corpo inválido e HTTP 200 vazio não são confundidos com negação correta. Isso não demonstra vazamento novo, nem trata um retorno vazio como prova de exposição de dados: corrige um critério insuficiente de aprovação.

Três testes de regressão novos passaram; total unitário atual **25**. As nove checagens também passaram na API real de homologação. Na produção, `check:publish` agora bloqueia por **13 pendências**, incluindo a ausência das duas tabelas estruturadas de proprietários. Nenhuma configuração ou migração de produção foi alterada. Lint saída 0, 74 avisos; SQL/aplicação não mudaram nesta continuação, portanto os testes de permissões/navegador e build anteriores não foram repetidos sem motivo.

| Evidência confirmada | Tratamento |
| --- | --- |
| `PropertyFormPage.jsx:125`: editar anúncio mostrava o profissional da sessão, embora a gravação preservasse o profissional salvo; ausência de CRECI aparecia como `CRECI-SP SP`. | Exibição e payload usam a mesma identificação do anúncio; ausência aparece como “Não informado”. Sem alegar validação legal do registro. |
| `PropertyDetailPage/index.jsx:434`: imóvel fictício com zero banheiros mostrava um. | Preserva o zero. Regressão de navegador aprovada. |
| `LeadsPage.jsx:477`: responsável sem CRECI aparecia como `CRECI ` vazio. | Texto “CRECI não informado”, sem mudar atribuição ou permissões. |
| ACL remota das duas RPCs internas do CRM concedia EXECUTE diretamente a anon, apesar de REVOKE FROM PUBLIC no SQL original. | `20261204_private_crm_rpc.sql:7` revoga os grants de PUBLIC/anon. As guardas internas já recusavam visitantes; não foi demonstrada alteração indevida de dados. Autenticados continuam autorizados conforme papel/responsável. |
| Storage real devolvia pastas do bucket de fotos para visitante. | `20261204_photo_listing.sql:8` restringe listagem à administração/equipe ativa na própria pasta, inclusive contra política permissiva legada. Foto pública por URL continua HTTP 200. Fotos enviadas a esse bucket continuam públicas; isso não cria sigilo para fotos de rascunhos. |
| Build do preview E2E podia disparar recarga do servidor de desenvolvimento com formulários abertos. | `vite.config.js:14` ignora `dist-e2e` no watcher. |

As duas novas migrações foram aplicadas **somente à homologação**, após testes isolados. Não alteram registros, identidades, comissões, uploads ou buckets legados. A migração `20261203_public_lead_intake.sql` do commit `85a94d5` também foi aplicada e exercitada nesse projeto, com as três opções públicas habilitadas no env local ignorado.

## Fluxos reais exercitados

- Contato anônimo, confirmação e CRM: reenvio com mesma chave/payload gerou exatamente um lead, um recibo e uma unidade de cota. “Enviar outra mensagem” criou nova solicitação legítima. Atribuição e nota persistiram após recarga.
- Cota temporária de dois envios: terceiro foi recusado, os campos e consentimento permaneceram preenchidos, sem confirmação falsa e sem lead. Cota restaurada para seis; repetir o formulário preservado gravou exatamente um.
- Interesse no imóvel fictício #6: entrou no CRM com título e responsável derivados do servidor. A fixture foi pausada pelo painel; recarga pública passou a mostrar imóvel indisponível. Nunca foi um imóvel real ofertado.
- Proprietário após a nova RPC: reenvio devolveu o mesmo protocolo; SQL confirmou um lead, um registro estruturado e um aviso. Rascunho e atendimento persistiram, lembrete cancelado e autorizações de anúncio/fotos falsas. Nenhuma comissão, anúncio ou mensagem foi gerado automaticamente.
- Upload de PNG técnico e rascunho #5: gravação, edição de valor para 2345,67 e recarga passaram. Visitante não abriu o rascunho. Tabela `/admin/properties` conferida em viewport real de 1280: página 1274px, ações até 1241px; sem corte horizontal. Override de viewport removido.
- Comissão fictícia: 1000,50 × 6,25% = 62,53, situação processando, edição/recarga e CSV conferidos. O site não realizou pagamento. Visita fictícia criada, cancelada e conferida após recarga; nenhum aviso externo enviado.
- Corretor ativo: navegador e SQL com RLS real mostraram somente quatro dos seis leads. Lead sem responsável oculto; leitura de CPF negada; INSERT de comissão negado; UPDATE de comissão/configurações não alterou linhas. SQL em transação revertida.
- Pendente: CRM redirecionou para análise. Suspenso: redirecionou para conta suspensa. Controle SQL real confirmou INSERT documental negado para suspenso e permitido para pendente; ambas as transações revertidas. Não foi necessário enfraquecer ou recriar essa proteção.
- Dois PNGs privados fictícios de 68 bytes foram enviados pelo titular pendente, persistiram e abriram como imagens de 1×1. O link da frente recarregado após 131 segundos expirou e recusou a imagem. Ambas as rotas, privada e pública, dos dois objetos recusaram visitante com HTTP 400. Nenhuma carteirinha real usada ou aprovada.
- Após a nova ACL, SQL autenticado executou ambas as RPCs internas em transação revertida. Consulta posterior comprovou rascunho anterior e ausência da nota transitória. O navegador também salvou novamente o mesmo rascunho e registrou a revisão no histórico, sem envio.

Uma única conta autorizada alternou de papel; isso **não equivale a duas contas autenticadas simultaneamente**. Convite e recuperação chegaram ao destinatário comercial autorizado na rodada anterior; o login após a senha manual foi concluído nesta rodada. SMTP operacional continua pendente.

## Estado preservado ao final

Conta de homologação restaurada `admin/active`, CRECI não preenchido. Os dois vínculos documentais fictícios voltaram a NULL, como antes do teste; os dois objetos permanecem privados, sem exclusão definitiva. Seis leads fictícios, dois registros/avisos de proprietário, ambos atendidos e com lembrete cancelado. Dois imóveis fictícios: #5 rascunho e #6 inativo, **zero ativos**. Uma foto pública compartilhada entre os dois, uma visita cancelada e uma comissão processando de 62,53. Inventário exato em `validacao-homologacao.local`, ignorado pelo Git. Não excluir foto compartilhada ou documentos sem conferir referências e autorização aplicável.

## Testes e limites

| Execução | Resultado / escopo |
| --- | --- |
| `test:unit` | **29 aprovados**, incluindo versão/conflito/resposta de gravação e regressões do verificador privado. |
| `test:security` | **49 aprovados**, PostgreSQL/PGlite isolado. Inclui histórico preservado, grants remotos reproduzidos, política legada de Storage, RPCs, status da guarda, preservação e reaplicação. Não simula entrega de e-mail. |
| `test:e2e` completo | **97 aprovados em 3,6 minutos**, incluindo o novo teste de duas abas e os cinco estados de erro. Contratos interceptados, demo e preview sem backend; não substitui homologação real nem deve ser somada às rodadas direcionadas. |
| API real de homologação | Rodada anterior: 25 verificações aprovadas com foto/frente e tentativas negativas; verso teve outras duas recusas reais. Última leitura após a migração de status: **15 aprovadas, zero falhas**. A guarda funcional passou no SQL real. Não somar rodadas. |
| Lint e build | Build aprovado; lint saída 0, com **71 avisos** na execução final. |
| `check:publish` | Bloqueado por 13 pendências na execução mais recente, após ampliar a checagem privada (11 na rodada anterior). Consulta de leitura não constitui aprovação operacional. Domínio/SEO, opções e novas estruturas, acesso à tabela inteira, confirmação de e-mail e conservação continuam pendentes. |
| Dependências | Sem alterações desde npm audit com zero vulnerabilidades conhecidas na árvore de 186 dependências. Não é prova de segurança absoluta. |

Logs `audit-*.log` são locais/ignorados. O script `scripts/check-staging-security.mjs` usa somente chave pública, recusa qualquer URL diferente da homologação e não imprime credenciais, sessões ou respostas privadas. Por padrão faz leitura; a opção de tentativas negativas pode deixar somente fixtures identificáveis se encontrar uma regressão inesperada. Não executá-lo contra produção.

## Alertas do provedor e bloqueios

O Advisor real apresentou duas views SECURITY DEFINER (`public_brokers`, `property_catalog`) e 16 avisos antes das correções desta rodada. As views são projeções públicas explícitas com filtros/colunas revisados e testes de ausência de dados privados; trocar para SECURITY INVOKER sem rever a arquitetura impediria o acesso público sob RLS privada. RPCs públicas de disponibilidade/captação são intencionais e validam entrada; as duas RPCs internas tiveram o EXECUTE anônimo removido. Listagem de fotos também foi corrigida. Não declarar o Advisor sem alertas apenas pelos testes da aplicação.

Reabertura do Advisor após as duas migrações confirmou **duas views sinalizadas e 13 avisos**: 12 sobre funções SECURITY DEFINER intencionalmente disponíveis aos papéis correspondentes e um sobre proteção contra senhas vazadas desligada. Os três avisos tratados desapareceram. No provedor Email, o painel informa que a proteção de senhas vazadas está disponível somente a partir do Pro; nenhum plano foi contratado. CAPTCHA do Auth, troca de senha com reautenticação e exigência de senha atual também estavam desligados; não foram alterados nesta inspeção. Reavaliar a política de Auth e seus fluxos antes do lançamento. CAPTCHA do Auth não protege automaticamente as RPCs dos formulários de contato.

Consulta de metadados da produção confirmou dez tabelas com RLS; `profiles` legado permite SELECT do próprio UID, contatos históricos têm leitura administrativa. Não foram lidos dados pessoais. A produção ainda apresenta permissões antigas do catálogo e INSERT público legado: aplicar a pilha revisada somente após autorização específica e backup utilizável.

O painel de backups confirmou: **Free Plan does not include project backups**. Não foi contratado plano, exportado banco de produção ou restaurado dados. CSV de comissão não é backup. O disco C: estava com cerca de 6 MB livres e impediu o npm; as execuções seguintes usaram cache/temporários locais ignorados em D:, sem apagar arquivos pessoais. Não contar a tentativa interrompida como teste aprovado.

Pendências materiais: aprovação específica das **oito migrações de produção** e deploy; backup protegido de banco/Storage e ensaio de restauração; SMTP/remetente operacional e confirmação de e-mail em produção; proteção/monitoramento contra abuso além de cota por telefone; política de conservação e limpeza de arquivos sem referência; consulta da marca ao CRECISP; domínio, hospedagem comercial, HTTPS, callbacks, SEO e headers no ambiente final. O convite e o teste de duas contas reais foram concluídos nesta continuação, sem alterar produção. A prévia permanece VivaBelle conforme decisão do usuário. Nada nesta auditoria prova segurança absoluta ou que só falta o domínio.
