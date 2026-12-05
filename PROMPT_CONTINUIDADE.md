# Prompt de Continuidade — Viva Belle Imobiliária

## Rascunhos do perfil — após `fdcc42d`

Duas regressões reproduziram nome/biografia em edição sendo apagados quando o cadastro recebia mudanças de CRECI/cidade na revalidação da mesma conta, com e sem foto pendente. `src/pages/Admin/ProfilePage.jsx:29` mantém uma base dos seis campos editáveis por identidade, somente em memória. Uma resposta nova atualiza campos intactos e preserva os alterados localmente. Outra identidade começa seu próprio formulário. A gravação explícita e a recarga confirmaram os valores e a foto corretos; CRECI não foi enviado no payload editável. Labels foram associados aos campos com IDs, sem mudar o visual.

A guarda da agenda captura agora um objeto estável de geração no cleanup, conservando o descarte de leituras antigas e retirando o aviso de ref no efeito. A rodada da agenda anterior teve lint0/73avisos (o registro72era inexato); após os ajustes atuais, **lint0/71avisos**. Build final aprovado.

Dez casos direcionados de perfil, arquivos e agenda passaram. A primeira tentativa de suíte139foi interrompida no caso109; o handle desapareceu, não havia runner nem portas de teste ativas, e foi repetida somente após essa conferência. **139 testes de navegador passaram na execução completa em4,8minutos**. Os109interrompidos não foram somados. Unitários45, SQL56 e recuperação nativa dez migrações anteriores conservam seus escopos; não repetidos porque não mudaram. Nenhuma sessão do usuário, mensagem, registro remoto, migração ou deploy.

Próxima etapa: quatro contratos de carregamento público em reprodução. O perfil do corretor ignora loading/erro do catálogo e a página Sobre não apresenta o erro do diretório. Corrigir sem transformar indisponibilidade em catálogo vazio, com nova tentativa e sem fallback para tabelas privadas. Não declarar validação real a partir das fixtures.

## Agenda e renovação — após `98da395`

Duas regressões mostraram conclusão/criação de visita sobrescritas na interface por consulta pendente durante renovação da mesma conta. O backend da fixture preservava o registro; a tela voltava a agendada ou escondia o novo atendimento. A primeira tentativa, usando somente dependências escalares, não resolveu: rodada137teve135aprovações e as duas regressões ainda falharam. A investigação confirmou também consultas do carregamento inicial sobrepostas pelo StrictMode.

`VisitsPage.jsx:48` agora mantém callback por identidade/escopo e versão de carregamento. Limpeza invalida a consulta anterior; respostas/erros/fim de loading antigos não alteram a tela e não iniciam a segunda consulta da sequência. Renovação da mesma conta não recarrega a agenda por trocar o objeto Auth. Papel/status continuam revalidados pelo limite privado; não houve mudança de Auth/RLS.

Depois da guarda completa, **quatro casos direcionados da agenda passaram**: duas renovações/conclusão/criação, duas gravações concorrentes/falha/recuperação, incluindo recarga. Build aprovado, lint0/72avisos. Última suíte inteira aprovada permanece135casos, antes deste ajuste; a rodada137intermediária não foi declarada como aprovada. Unit45/SQL56/recuperação nativa anteriores sem mudança; sem remoto.

Dois casos novos de perfil falharam na mesma execução direcionada, antes de sua correção: quando o servidor revalidava CRECI/cidade, nome/biografia em edição eram repostos, com e sem foto pendente. Resolvido na etapa de rascunhos do perfil acima. Testes em profile-draft-integration.spec.js.

## Confirmações dos formulários — após `45595e9`

Quatro regressões reproduziram respostas malformadas sendo tratadas como sucesso: contato com protocolo vazio/inválido, proprietário com aceite textual e protocolo como objeto. Este último causava erro React e desmontava a página. A API agora exige aceite booleano verdadeiro e protocolo UUID em `src/lib/submissionReceipt.js:3`, usado por `api.js` e `ownerIntakeApi.js`. Respostas inválidas mostram falha, conservam campos e não renderizam o protocolo. O formato não comprova sozinho a gravação do banco; o cliente continua dependendo do contrato autenticado por TLS e da validação real do backend.

Todos os quatro casos passaram após corrigir, incluindo reenvio com a mesma chave e um único registro na fixture, sem inserção genérica substituta. Treze casos direcionados e **135 testes de navegador na suíte completa em5,0minutos passaram**. **45 unitários passaram**; inclui recibos válidos/maiúsculas e recusa de coerções, campos ausentes, objetos, arrays e espaços/quebras de linha. Build aprovado, lint0/72avisos. SQL56/ensaio nativo dez migrações anteriores preservados. Nenhuma alteração remota; check:publish13 da execução anterior não repetido, configuração/banco permanecem iguais.

Contexto anterior da agenda resolvido acima: `VisitsPage.jsx` depende do objeto `user` no carregamento. Preparados dois cenários de renovação da mesma sessão com gravação pendente (conclusão/criação), em reprodução; ainda sem correção nesta etapa. Não afirmar falha real antes da evidência.

## Colunas do catálogo — após `46cd279`

`usePublicProperties.js:16` solicitava `SELECT *`, inclusive quando a configuração anterior consultava `properties`. Agora usa `publicPropertyColumns` de `src/lib/publicCatalog.js:8`, somente os campos de divulgação já definidos na view SQL. Não solicita número, complemento, CEP, vínculo do proprietário ou campos de aprovação/criação. Preço, características, galeria, vídeo, tour e corretor são preservados. Isto reduz dados recebidos pelo cliente; não substitui ACL/RLS nem torna a tabela privada segura para visitantes. Nenhuma permissão/migração remota mudou.

Dois contratos de navegador recusaram a consulta ampla antes da mudança. Uma fixture limita colunas e retorna somente a projeção pedida. O caso existente da view foi fortalecido e um caso do modo anterior acrescentado. A primeira execução posterior teve11casos aprovados e uma falha da própria instrumentação: o handler novo respondia antes do registrador antigo. Ajustado o registrador do contrato, **131 casos passaram na suíte completa em4,9minutos**, incluindo falha da view sem fallback privado. Build aprovado, lint0/72avisos. `check:publish` reexecutado: **13pendências**, sem gravações. Unit44 eSQL56 anteriores preservados, não repetidos por este ajuste de consulta pública.

Resolvido na etapa posterior acima; contexto anterior: respostas de confirmação dos formulários aceitam algumas combinações malformadas. Quatro regressões isoladas estão em reprodução; ainda sem correção ou validação final nesta etapa. Não tratar a hipótese como falha confirmada no serviço real.

## Autoria de notas — após `fb5acd8`

Achado confirmado em PostgreSQL isolado: um editor autorizado do próprio contato conseguia acrescentar nota com nome/data/actor_id de outra pessoa. O prefixo era protegido, mas a autoria nova dependia do cliente. Não foi demonstrado acesso alheio nem alteração de permissões.

`supabase/migrations/20261205_lead_history_authorship.sql:12` substitui somente a função da guarda existente: conserva o prefixo JSONB e preenche `by` com o nome do perfil atual, `actor_id` com `auth.uid()` e `date` com o relógio do banco em cada nova entrada autenticada. Compara a versão no servidor e rejeita tentativa de reescrever notas anteriores. Recusa aplicação sem a guarda anterior e não altera registros ao instalar/reaplicar. Nome de perfil não é verificação de identidade profissional; o ID vincula a conta. Operador administrativo confiável sem JWT conserva o caminho de manutenção/importação, testado com rollback.

**A migração está somente preparada no Git; não foi aplicada na homologação ou produção.** Requer validação real na homologação antes de cogitar aprovação específica em produção. O estado remoto anterior permanece; a checagem pública existente não atesta esta nova autoria. Não interpretar o sinal `history_guarded` como prova desta extensão.

Sete casos novos em `tests/security/history-authorship.test.js:50` passaram: dependência, reprodução anterior, metadados falsos/omitidos, preservação/CAS/formato, papéis/execução privada, RPC de proprietário/texto5000/carimbo de atendimento e reaplicação/manutenção. **56 testes SQL passaram na suíte completa**. Não somar a prova inicial separada (seis anteriores passaram e expectativa nova falhou). Lint saída0/72avisos. Frontend permanece no estado validado por130E2E/build/44unitários anteriores; não repetidos nesta alteração SQL.

O ensaio nativo Windows17.12 passou novamente com **dez migrações**, exportação criptografada, restauração, inventário lógico/ACL, idempotência, nove recusas privadas e dois grants indevidos detectados em rollback. Uma nova nota transitória após restaurar tentou falsificar metadados; ator/horário foram corrigidos e inventário permaneceu igual após rollback. Ambos os clusters pararam e não há PostgreSQL remanescente. Não é backup/restauração do Supabase real, nem valida Auth/Storage/SMTP gerenciados. Detalhes em RECUPERACAO_ISOLADA.md.

## Releituras do CRM — após `1332e19`

Dois testes reproduziram respostas de releitura posteriores à reatribuição substituindo uma anotação recém-salva na interface, ou mostrando uma falha antiga após essa gravação. `LeadsPage.jsx` agora identifica cada carregamento e o início/conclusão de gravações. Se houve gravação durante a consulta, busca novamente antes de aplicar a lista/prazos/equipe; carregamento superado não aplica dados, erro ou fim de loading. Limpeza invalida leituras ao desmontar. Timestamps não são truncados/comparados no cliente. Rascunhos, conflito de versões e permissões continuam preservados.

**130 testes de navegador passaram na suíte completa em4,8minutos**: quatro de teclado e quatro de releitura foram acrescentados aos122. Inclui duas consultas antigas recusadas, anotação/reatribuição mais recente, versão usada na anotação seguinte e fluxos de proprietário/local. Build aprovado, lint saída0/72avisos. Unitários44/SQL49 anteriores inalterados; nenhuma alteração remota. Check:publish mantém as13pendências anteriores, sem nova execução nesta mudança.

Contexto da revisão de segurança concluída isoladamente acima: prova PostgreSQL isolada confirmou que a guarda atual preserva o histórico anterior, mas aceita nome/data/actor_id falsos em novas notas de contato por um usuário autorizado a editar aquele lead. Não demonstrou leitura ou edição alheia. Preparar migração aditiva para vincular novas autorias à identidade autenticada; não aplicar remotamente sem a aprovação aplicável. Prova local em audit-history-author-before.local (seis casos anteriores passaram, nova expectativa de autoria falhou).

## Teclado no CRM — após `72640f7`

Kanban e lista não ofereciam uma ação de teclado para abrir a ficha. Quatro testes falharam por ausência do botão antes da correção. O nome agora é um botão nativo com alvo de44px, foco Gold e Enter/Espaço; Escape devolve o foco. Ações rápidas continuam independentes. Quatro casos1280/390px passaram e capturas foram inspecionadas, sem alargamento do documento. Na primeira execução posterior a correção, as ações de teclado passaram, mas uma asserção de ausência de gravação classificava incorretamente a RPC pública de leitura como escrita; corrigida a asserção, quatro passaram. Sete casos de rascunho também passaram nessa revisão anterior. Build aprovado, lint0/73avisos. Não somar esta seleção aos122da última suíte completa.

Resolvida na etapa de releituras acima; contexto da reprodução anterior: depois de reatribuir, uma releitura pendente apaga do cliente a anotação que foi salva mais tarde; se a resposta antiga falhar, apresenta erro mesmo após a gravação nova. Dois casos em `lead-refresh-integration.spec.js` falharam antes da correção, pendente naquela etapa. Nenhum dado remoto foi alterado.

## Rascunhos do CRM — 05/12/2026, após `3cfa54e`

Sete regressões foram reproduzidas no navegador antes da correção: texto de A aparecia em B; resposta atrasada de A trocava B/reabria ficha fechada; nova anotação digitada durante envio era apagada; envio duplicado continuava disponível; conflito de A bloqueava B; e conclusão da perda de A fechava o motivo em edição de B. Todas falharam antes e passaram depois.

`src/pages/Admin/LeadsPage.jsx` mantém rascunhos e conflitos por ID, somente em memória. Gravações têm trava imediata por contato; outros contatos continuam operáveis. Respostas alteram somente a ficha ainda aberta daquele ID; o texto só é limpo se ainda corresponde ao enviado. Motivo de perda usa uma instância identificada e conserva edição posterior. Reatribuição incorpora a versão retornada antes da releitura. Recarregar remove rascunhos de contatos que deixaram de ser acessíveis. Histórico e comparação de versão do servidor foram preservados.

**122 testes de navegador passaram na suíte completa em4,6minutos**, incluindo os sete novos e o conflito entre duas abas. Build passou; lint saída0 com73avisos (um adicional de pureza React no timestamp do manipulador de anotação, acionado por clique/Enter). Os44unitários e49SQL anteriores não foram repetidos: módulos puros e banco não mudaram. Nenhuma migração, mensagem, sessão do usuário ou alteração remota. Os13gates de publicação permanecem; ensaio isolado não equivale a backend real.

## Atualização de leituras — 05/12/2026

Partindo de `bc1422d`, leituras administrativas recebem prazo15s por consulta em src/lib/readDeadline.js; cobre o thenable inteiro/corpo e aborta transporte, preserva resultado/erro e limpa timer. Aplicado a páginas ativas do painel, detalhes/prazos de proprietários, exportações e edição; config/status10s preservados. Gravações, Auth/login e uploads não mudaram. CRM só aplica lista/prazos após obter ambos. Regressão antes falhou; dez casos novos (oito telas, corpo pendente e detalhe de proprietário) passaram. **44unitários/115navegador na suíte completa passaram**, buildpass, lint0/72avisos, check:publish13. SQL49 e ensaio nativo anteriores não repetidos pois não mudaram. Ver AUDITORIA_20261205.md; não somar rodadas nem chamar simulação de backend real.

## Rodadas anteriores de 05/12/2026

Último trabalho: `npm run recovery:isolated` passou, partindo de `91c3cd0`. Ver [RECUPERACAO_ISOLADA.md](RECUPERACAO_ISOLADA.md). Só fixtures Windows/PostgreSQL17.12 em duas instâncias privadas de loopback, nove migrações, pg_dump/papéis sem senhas, 7z, pg_restore, inventário lógico/ACL efetiva e recusas após recuperar. Duas requisições observadas esperando a mesma trava criaram um lead/aviso. Nove tabelas privadas negaram visitante; corretor só seu lead, CPF/autopromoção/histórico recusados. Dois grants indevidos detectados em transações revertidas. Clusters parados e nenhum processo PostgreSQL remanescente. Não é backup/restauração do Supabase real; Auth/Storage/SMTP continuam não validados por esse ensaio. Lint0/72; não repetir suítes de aplicação/banco sem mudança. Não abrir janela de senha nem usar sessões do navegador por meios alternativos.

Leia primeiro [AUDITORIA_20261205.md](AUDITORIA_20261205.md). Partindo de `fc0a496`, corrigidos filtros de imóveis com respostas atrasadas, descarte de telas após mudança de papel e trava por visita durante gravação. Após `62504e3`, modais preservam rascunho ao clicar no padding/arrastar; visitas têm ações44px e confirmação somente quando agendadas. Skills frontend-design/ui-design-references aplicadas, revisão isolada1280/390px. Guarda impede credenciais reconhecíveis em outros campos `VITE_*`. **41 unitários e 105 navegador passaram**; build aprovado; lint saída0/72 avisos; npm audit0; check:publish13 pendências. SQL49 anterior preservado, sem mudança de banco.

Usuário quer trabalho autônomo sem novas perguntas/handoffs; pular dependências manuais e avançar outras verificações. Não usar sessões/tokens por alternativas ao controle autorizado. Backup real ainda não executado: ferramentas portáteis e janela testada com fixture, detalhes em [BACKUP_HOMOLOGACAO.md](BACKUP_HOMOLOGACAO.md). Não abrir a janela de senha durante a ausência. Produção continua sem migração nova ou deploy; autorização específica continua obrigatória. As etapas abaixo são históricas quando divergirem deste estado.

Último ajuste de UI: capa esconde a imagem decorativa se falhar, preservando busca/fundo; verificação isolada em1280/390px com imagem bloqueada e PNGfictício válido passou. Quatro casos de demo passaram depois, dentro dos105existentes; build/lint finais aprovados. Não repetir suítes sem nova alteração/falha/preocupação.

## Estado atual — rodada após senha, 04/12/2026

Leia [AUDITORIA_HOMOLOGACAO_20261204.md](AUDITORIA_HOMOLOGACAO_20261204.md) para evidências, arquivos, testes e limites atuais. Login por senha, contato/interesse via RPC, proprietário idempotente até atendimento, upload, visita, comissão/CSV, papéis, documentos privados e saída foram exercitados na homologação real. Duas contas distintas concluíram login por senha e teste conjunto no navegador: administração6leads/corretor1, conflito/revisão e histórico preservados. Sessões encerradas, CRM exige novo login; sem handoff pendente. Nenhuma senha foi lida ou copiada pelo agente.

Homologação exclusiva gbdhtzofzycpfqbaokdy: seis leads fictícios, dois avisos/atendimentos, dois imóveis rascunho/inativo e zero ativos. Vínculos documentais fictícios NULL; dois arquivos privados preservados. Nova RPC pública e correções de identidade, catálogo, ACL interna e listagem de fotos aplicadas somente ali. Produção kgmbdsamqczrkcphopbd não recebeu migrações novas ou deploy.

Testes consolidados: 29 unitários, 49 de permissões e 97 de navegador aprovados; 25 verificações reais anteriores da API com tentativas negativas/arquivos e recusas do verso; a leitura atual passou nas 15 verificações após aplicar a RPC de status somente na homologação. Build aprovado; lint saída 0 com 71 avisos. Testes locais/interceptados e reais têm escopos distintos. Check:publish continua bloqueado por 13 pendências após exigir negação explícita nas nove tabelas privadas; não alegar 100% de segurança ou que falta só domínio.

Segunda conta: convite recebido/aceito e entrada registrada no Auth; ativada como corretor de teste mediante autorização. CRECI/documentos/data de aprovação ausentes. SQL real confirmou admin6leads/broker1 e bloqueios de acesso alheio, autopromoção e CPF; escrita própria e conflito entre identidades passaram com rollback. As duas sessões simultâneas também passaram no navegador, incluindo recarga, conflito e logout independente. Pendências: aprovação específica das migrações/deploy, backup/restore, SMTP/confirmar e-mail em produção, proteção contra abuso além da cota, conservação/arquivos, consulta CRECISP, hospedagem comercial e domínio/HTTPS/configuração final. VivaBelle permanece prévia. Plano: [PLANO_ATIVACAO_PRODUCAO.md](PLANO_ATIVACAO_PRODUCAO.md).

## Histórico das rodadas anteriores

As notas abaixo descrevem etapas anteriores; o estado acima e o relatório atual prevalecem, incluindo a devolução do controle, conclusão da senha e restauração do papel administrativo.

## Rodada real mais recente — e-mail e documentos

Em 03/12/2026, o usuário abriu o Gmail comercial autorizado e pediu todos os testes necessários. Foi enviado um convite pelo Supabase ao endereço comercial ainda sem conta; criou uma quinta conta Auth com perfil pendente, sem promover ninguém. Convite chegou à caixa de entrada; o link voltou ao site; CRM ficou bloqueado na análise. Saída real funcionou. O formulário de recuperação enviou a segunda mensagem, recebida na caixa de entrada, cujo link abriu `/admin/redefinir-senha`. Definição de senha é manual da titular no navegador; não preencher senha, pedir em chat ou concluir essa etapa automaticamente. Seguir o handoff atual quando houver.

Dois PNGs fictícios de 68 bytes foram enviados como frente/verso apenas para testar Storage. Vínculo persistiu; titular abriu ambos, e o primeiro link expirado foi recusado com `InvalidJWT`. Download anônimo e rota pública dos dois objetos foram negados (quatro HTTP 400). A conta continuou pendente e não acessou aprovações. Nenhuma carteirinha real foi usada. Os arquivos ainda estão vinculados, não têm validade e não devem servir para aprovar o cadastro. Inventário exato para limpeza em `validacao-email-documentos.local`, ignorado pelo Git; excluir definitivamente somente após confirmação específica. Não apagar/promover a conta comercial por suposição.

SMTP próprio e confirmação obrigatória continuam desativados. As duas mensagens recebidas pelo serviço padrão não provam capacidade de produção nem validam o credenciamento público completo. Sessões reais de corretor aprovado/suspenso e leitura por administrador do site ainda faltam. UI foi esclarecida sobre conferência manual e ausência de autenticação automática do CRECI pela foto. Detalhes em `PREPARACAO_PUBLICACAO.md`.

## Atualização de dados — 03/12/2026

O usuário voltou e informou dados reais. Registro profissional é de pessoa física/SP, sem CNPJ nem sede física. Marca, registro informado, telefone, WhatsApp confirmado da responsável e e-mail comercial foram salvos no Supabase real, somente em `agency_settings`; RPC pública e página de contato confirmaram os valores. Não copiar identificador fiscal pessoal para arquivos, logs, site ou Git. O e-mail comercial foi autorizado para testes de cadastro/recuperação, posteriormente executados na rodada real acima. Não criar/promover contas ou alterar senhas por suposição.

Decisão expressa mais recente: **manter VivaBelle somente na prévia e consultar o CRECISP antes de publicar e comprar domínio**. A responsável profissional foi identificada pelo usuário no chat. O manual oficial restringe uso de nome fantasia por autônomos; não presumir que a marca já esteja regularizada. Não trocar a identidade visual nem comprar domínio automaticamente. Recomendação de custo inicial: `.com.br` no Registro.br, R$ 40/ano na consulta oficial; disponibilidade não confirmada. Hospedagem é custo/decisão separada; Vercel Hobby não permite operação comercial.

`check:publish` passou de 11 para 7 pendências após os dados reais. CNPJ/sede ainda são pressupostos do verificador antigo e precisam ser revistos conforme o enquadramento confirmado, sem preencher valores fictícios nem declarar adequação legal automática. Veja os detalhes e fontes no início de `PREPARACAO_PUBLICACAO.md`. Nenhuma migração nova, deploy, registro de domínio ou mensagem externa foi executado nesta etapa. As referências anteriores à ausência de todos os dados e de destinatário autorizado são históricas.

## Atualização prioritária — captação implementada, aguardando homologação

O usuário está dormindo e pediu trabalho autônomo, sem perguntas; decidir rotinas e avançar em outras partes quando houver dependências. Isso não autoriza novas migrações de produção, mensagens a clientes ou deploy, expressamente restritos no pedido atual.

A rodada real de contato, visita e comissão descrita abaixo foi concluída e limpa. Depois dela, o novo fluxo de proprietários foi implementado na pasta principal, partindo de master `85fe1f2`, sem reverter a referência anterior `3375aeb`. Leia [CAPTACAO_PROPRIETARIOS.md](./CAPTACAO_PROPRIETARIOS.md) e [PREPARACAO_PUBLICACAO.md](./PREPARACAO_PUBLICACAO.md).

Entregue no código: formulário estruturado sem endereço completo inicial; RPC transacional validada, chave de reenvio, recibo, cota por contato, atribuição ativa/prazo/aviso único; CRM com resposta em rascunho revisável, primeiro atendimento e cancelamento de lembrete; autorizações separadas de anúncio/fotos com evidências e histórico; anúncio vinculado começa em rascunho e exige revisão humana. Sem mensagens, comissões ou publicação automática. Avisos/lembretes são internos ao painel, sem e-mail/push/cron.

**Não aplicado remotamente:** `supabase/migrations/20261202_owner_intake.sql`. Fluxo remoto desativado por padrão, via `VITE_OWNER_INTAKE_ENABLED=false` e `owner_intake_enabled=false`; esquema antigo continua compatível. O usuário informou não ter homologação nem destinatário autorizado e escolheu preparar testes isolados com pendências explícitas. Não criar contas reais ou preencher identidade empresarial por suposição.

Testes atuais: as suítes não alteradas de 13 unitários e 32 de segurança em PostgreSQL isolado passaram anteriormente. A suíte completa de navegador passou com 73 casos, seguida de um caso novo de foto local aprovado separadamente: os 74 casos atuais estão cobertos. Build aprovado; lint retorna 0 com 74 avisos. Correções recentes: token renovado preserva formulários e revalida papel/status; `/vender` e assunto de anúncio em `/contato` usam captação estruturada quando habilitada; upload de avatar e gravação do perfil não concorrem; substituir documento privado retira o link anterior, inclusive com resposta atrasada. A foto local persiste após recarregar. Check:publish bloqueia por 11 pendências de domínio/SEO, dados empresariais e confirmação de e-mail. Testes isolados não comprovam Auth/Storage/SMTP nem concorrência multissessão do serviço real. Não repetir suítes aprovadas sem alteração, falha ou preocupação nova.

Prévia principal: `http://127.0.0.1:5173`, conectada ao Supabase existente. Demonstração separada: `http://127.0.0.1:5174`, sem backend, com um proprietário fictício salvo apenas no navegador para revisão visual. Caso os processos tenham encerrado, reiniciar em primeiro plano; para demo, sobrescrever as variáveis Supabase apenas no processo, nunca apagar `.env.local`. A conta do site real foi encerrada após os testes anteriores.

Próximas dependências: Supabase separado com contas de teste por papel; validação real do novo fluxo e concorrência/revogação; documentos privados com corretor; recuperação e entrega de e-mail para destinatário autorizado; domínio, SMTP e dados empresariais. Só então solicitar aprovação específica para a migração e publicação de produção. A lista anterior de tarefas “a executar” abaixo é histórica e foi superada por esta atualização.

## Continuação mais recente — foco em operação e publicação

O usuário priorizou a imobiliária para lançamento e deixou o investimento no modelo 3D para o futuro. Corrigiu a informação anterior: **já existe Supabase**, projeto `kgmbdsamqczrkcphopbd`, organização Viva Belle. O projeto estava pausado e foi restaurado pelo painel. Auth e catálogo responderam HTTP 200, e o site local exibiu o imóvel ativo existente. Nesta cópia, a configuração fica em `.env.local`, ignorado pelo Git. Os dados empresariais reais serão enviados depois. O roteiro histórico de integração do tour abaixo foi superado por essa decisão.

O banco remoto já recebeu as tabelas e campos do CRM. A migração `supabase/migrations/20261201_existing_project_crm.sql` foi **aplicada em 02/12/2026 com confirmação explícita do usuário**. As verificações de estrutura e acessos SQL passaram no Supabase real, com registros temporários revertidos. A sessão administrativa e o cadastro de rascunho com foto já foram verificados; ainda faltam sessões de corretor, outras gravações operacionais e envio/recebimento de e-mail. Há três perfis administrativos ativos e um perfil pendente para a conta Auth anteriormente sem perfil; não criar nem promover outros por suposição.

Atualização de 02/12/2026:
- Dados empresariais centralizados no painel; contatos fictícios não aparecem na conexão real. Perfil público depende de opção do titular. Documentos CRECI agora usam bucket privado e links temporários.
- Cadastro não envia CPF, documento ou papel de administrador antes de autenticar. Migração preserva os registros antigos, copia contatos para o CRM sem sobrescrever, bloqueia leitura de CPF/hashes, aplica RLS e protege fotos legadas contra mutações do frontend.
- Painel: comissões agora podem ser registradas/editadas pela administração e exportadas, com centavos e cálculo confirmado no banco. Visitas e CRM validam erros sem confirmar gravação inexistente.
- Modais usam diálogo nativo com Escape/foco. Contraste revisado em páginas públicas e administrativas. Privacidade/termos e consentimento opcional para Analytics implementados.
- Validação consolidada atual: 7 unitários, 19 de segurança e os 54 testes de navegador passaram no código `32039e43bcec2836ea43d1396748d361230857af`; build aprovado e zero vulnerabilidades no npm audit. Lint retorna 0 com 81 avisos de manutenção. A prévia principal respondeu HTTP 200 em `http://127.0.0.1:5173`, com Supabase real. Testes usam saída `dist-e2e/` e bloqueiam requisições não simuladas ao backend. A checagem de publicação continua com 11 pendências reais. O usuário depois autorizou os testes fictícios de contato/visita/comissão e sua remoção: rodada concluída, conforme atualização abaixo.
- Auth: retornos locais e Site URL 127.0.0.1:5173 salvos com autorização. SMTP próprio e confirmação de e-mail continuam desativados; configurar e validar antes do lançamento. Push a `origin/master` concluído pelo Git Credential Manager, selecionando a conta existente `MateusQuinta`. A seleção foi salva somente na configuração deste repositório; o conector recusou escrita com 403 e não foi usado para publicar.
- Scripts: `test:unit`, `test:security`, `test:e2e`, `check:publish`. Navegador testa demo, produção sem backend e contrato HTTP com Supabase simulado. Não confundir simulação com validação no serviço real.
- Veja `PREPARACAO_PUBLICACAO.md` para o estado detalhado, limites e requisitos externos. Domínio, dados empresariais e e-mail real continuam pendentes. O site não está publicado.
- A maquete 3D genérica não aparece nos anúncios. Vídeo/tour são opcionais por imóvel; investimento em modelos específicos ficou para o futuro.
- Os dez itens têm triagem de origem, arquivos e compatibilidade em `REVISAO_FERRAMENTAS.md`, com commits fixados e limites explícitos. Não é certificação nem teste de instalação. Nenhum plugin foi instalado e nenhum nome ausente foi adivinhado.

## Validação administrativa real mais recente

O usuário conseguiu entrar com conta administrativa existente. Na sessão real, dashboard, imóveis, CRM, agenda, comissões e configurações carregaram; login persistiu em outra aba. A tabela foi conferida em 1280px.

Com autorização de upload e limpeza, o rascunho #2 “TESTE TÉCNICO — não publicar” foi criado com PNG de teste, recuperado para edição, alterado com centavos e excluído. A imagem também foi removida pelo painel Storage; o anúncio original permanece ativo. Criação e edição constam na auditoria real. Exclusão não limpa fotos automaticamente: planejar limpeza segura de objetos sem referência, sem apagar arquivos legados/compartilhados.

Correções posteriores: botão de parceiro legível, botão específico para salvar rascunho, auditoria de pausa/reativação/exclusão após gravação confirmada e remoção de chamada duplicada na exclusão. Login passou na verificação de acessibilidade; seis testes direcionados passaram para cadastro, acessibilidade e auditoria com sucesso/recusa. Build passou; lint retorna 0 com avisos. A suíte completa anterior tinha 47 testes; foram adicionados quatro casos de contrato, sem repetir toda a suíte nesta revisão.

Ainda pendentes: gravações reais de CRM/visita/comissão, documentos privados, sessões de corretor, recuperação/entrega de e-mail, dados empresariais e domínio. Não tratar consultas administrativas nem testes simulados como cobertura dessas etapas.

Revisão posterior: salvamento e alterações da galeria ficam bloqueados durante o envio de fotos; falha libera o formulário preservando a galeria anterior. Controles das fotos agora aparecem no foco por teclado e no celular. Cinco testes direcionados e build passaram, sem gravar dados no Supabase real. Três testes foram adicionados para resposta de upload atrasada (sucesso/falha) e teclado/celular. A autorização pedida para criar e limpar contato, visita e comissão fictícios ainda aguarda resposta; não presumir consentimento pela continuação automática da meta.

A consolidação posterior executou e aprovou toda a suíte de 54 testes de navegador, mais 7 unitários, 19 de segurança, build e auditoria de dependências. Os números menores citados nas revisões anteriores são históricos. Não repetir esses testes sem mudança, falha ou preocupação nova; concluir as verificações reais pendentes quando houver autorização e os dados externos necessários.

## Rodada real autorizada de CRM, visita e comissão — concluída

Contato público gravado e localizado no CRM; status, responsável e anotação persistiram ao recarregar. Visita fictícia criada e cancelada com persistência. Comissão fictícia de R$ 1.000,50 a 6,25% retornou R$ 62,53 no banco; edição para Processando persistiu. Também foi testado o formulário sem login por `localhost:5173`, cuja rota administrativa antes redirecionou ao login. Os dois contatos, a visita e a comissão foram removidos individualmente pelo Supabase Table Editor. Tabelas vazias e dashboard com zero leads/visitas/comissões, mantendo o imóvel original ativo. Saída da conta e bloqueio do CRM após sair passaram. Nenhuma mensagem enviada e nenhum pagamento realizado. A sessão do site ficou encerrada ao concluir o teste.

## Próxima etapa solicitada pelo usuário

Depois de concluir essa rodada, executar o novo prompt de captação de proprietários (P0/P1), sem reconstruir o site. A referência do usuário era master em `3375aeb`; a cópia atual avançou por commits verificados até `efa15bf` antes desta documentação. Conferir branch, commit e alterações antes de editar código; ler `PREPARACAO_PUBLICACAO.md`, `ListingCTA.jsx`, `src/lib/api.js`, `LeadsPage.jsx`, migração e testes.

P0: preparar e validar em homologação proprietário → confirmação → CRM → atribuição → resposta em rascunho; separar validação simulada/isolada de serviço real, e dependências de acesso, domínio, SMTP e identidade. P1: dados estruturados de proprietário (bairro/cidade/tipo/objetivo), endereço completo só quando necessário, validação no servidor, redução de abuso e deduplicação de reenvios sem impedir novas solicitações legítimas, responsável/prazo/aviso interno/lembrete configurável cancelado após atendimento, resposta em rascunho e autorizações separadas para anúncio e fotos. Publicação e comissão sempre exigem revisão humana. Preservar catálogo, histórico, permissões, visitas, comissões e dados antigos.

Não enviar mensagens a clientes. Não aplicar novas migrações no projeto de produção `kgmbdsamqczrkcphopbd` nem fazer deploy sem aprovação específica. Não há homologação separada ou destinatário externo de teste informado até agora. Deixar paginação e integrações externas para depois salvo bloqueio comprovado. Entregar achados com arquivo/linha, alterações, testes, resultados, bloqueios e próximos passos.

## Histórico anterior

O material abaixo registra etapas anteriores e inclui dados fictícios e instruções superadas. As instruções atuais acima e `PREPARACAO_PUBLICACAO.md` prevalecem. Não reintroduzir o modelo 3D genérico, fallback de produção nem os contatos demonstrativos.

`
