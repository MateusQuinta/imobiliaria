# Preparação para publicação

## Atualização local — 05/12/2026

Perfil/agenda: **139E2E completos passaram em4,8minutos**, buildpass, lint0/71avisos. Rascunhos do perfil sobrevivem a mudanças do cadastro na mesma conta; campos intactos recebem dados novos. Leituras superadas da agenda são descartadas. Unit45/SQL56/nativo anteriores, sem alteração remota. Check:publish13 da execução anterior e nova autoria SQL continuam pendentes para validação/autorização reais.

Confirmações malformadas dos formulários são recusadas sem perder campos ou quebrar a página. Reenvio idempotente preservado. **135E2E completos/45unitários passaram**, buildpass, lint0/72. SQL56/recuperação nativa anteriores, sem mudança remota. Check:publish13 da rodada anterior. Limites reais e nova migração pendente continuam.

Catálogo pede somente colunas públicas em ambos os modos; **131E2E completos passaram**, buildpass, lint0/72. Check:publish reexecutado13pendências, sem gravações. SQL56/unit44 anteriores. Segurança do servidor ainda depende da migração/configuração autorizadas; limitar SELECT no cliente não substitui isso.

Autoria de notas: nova migração preparada e56SQL aprovados, mais recuperação nativa com dez migrações/ator após restaurar. **Não aplicada em nenhum projeto remoto**, deve ser validada na homologação. Frontend130E2E/build anteriores, lint0/72atual, unit44anterior. `history_guarded` atual não certifica autoria; ver relatório.

Estado mais recente: **130 E2E completos aprovados**, buildpass, lint0/72avisos. CRM descarta releituras antigas após gravação, além do isolamento de rascunhos e teclado. Unit44/SQL49 anteriores preservados. Revisão de autoria das novas notas em preparação isolada; nenhuma migração remota. As13pendências de lançamento continuam.

CRM preserva rascunhos por contato e impede respostas atrasadas de trocar a ficha ou apagar texto posterior. Sete falhas reproduzidas/corrigidas; **122 testes de navegador passaram** na suíte completa, build aprovado, lint0/73avisos. Unitários44/SQL49 anteriores sem mudança. Sem alteração remota. Consulte a seção Rascunhos do relatório abaixo.

Leituras sem resposta agora apresentam falha/nova tentativa após prazo de15segundos por consulta, incluindo corpo da resposta e detalhes do proprietário. Configuração/status preservam10segundos. Gravações/login/uploads não mudaram. **44 unitários e115 testes de navegador passaram** na suíte completa após essa proteção; build aprovado, lint0/72 avisos, check:publish13 pendências. Escopo e referências em [AUDITORIA_20261205.md](AUDITORIA_20261205.md). Os números105/41 abaixo descrevem a rodada anterior.

Ensaio de recuperação nativo com fixtures concluído: [RECUPERACAO_ISOLADA.md](RECUPERACAO_ISOLADA.md). Nove migrações, exportação criptografada, restauração em segunda instância, esquema/dados/permissões e idempotência após recuperar passaram. Dois pedidos foram observados aguardando a mesma trava; somente um lead/aviso. Servidores encerrados. Não equivale a backup/restauração do Supabase real; pendências de publicação permanecem.

Leia [AUDITORIA_20261205.md](AUDITORIA_20261205.md). Corrigidas respostas atrasadas nos filtros de imóveis, retenção de telas após mudança de papel, operações concorrentes de visitas e fechamento acidental de modais com rascunho. Agenda com ações44px e confirmação somente para visita agendada; UI revisada em1280/390px preservando identidade. Configuração recusa credenciais reconhecíveis em qualquer variável pública `VITE_*`. **105 testes de navegador e 41 unitários passaram**, build aprovado, lint saída0 com **72 avisos**, npm audit sem vulnerabilidades reportadas. Os **49 testes SQL anteriores** não foram repetidos, pois o banco não mudou. Testes locais não são nova validação do serviço real.

`check:publish` mantém **13 pendências**. Backup preparado, mas exportação/restauração/Storage não executados. Sem migração, alteração remota, envio a clientes ou deploy nesta rodada; avançar partes independentes sem pedir intervenção durante a ausência do usuário.

Capa preserva fundo/busca após falha da imagem externa. Conferência visual isolada1280/390px e quatro testes existentes passaram após esse ajuste final; não somar às105execuções da suíte completa anterior. Build/lint finais aprovados.

## Estado atual — rodada após senha, 04/12/2026

Leia [AUDITORIA_HOMOLOGACAO_20261204.md](AUDITORIA_HOMOLOGACAO_20261204.md) para evidências, arquivos, testes e limites atuais. Login por senha, contato/interesse via RPC, proprietário idempotente até atendimento, upload, visita, comissão/CSV, papéis, documentos privados e saída foram exercitados na homologação real. Duas contas distintas concluíram login por senha e teste conjunto no navegador: administração6leads/corretor1, conflito/revisão e histórico preservados. Sessões encerradas, CRM exige novo login; sem handoff pendente. Nenhuma senha foi lida ou copiada pelo agente.

Homologação exclusiva gbdhtzofzycpfqbaokdy: seis leads fictícios, dois avisos/atendimentos, dois imóveis rascunho/inativo e zero ativos. Vínculos documentais fictícios NULL; dois arquivos privados preservados. Nova RPC pública e correções de identidade, catálogo, ACL interna e listagem de fotos aplicadas somente ali. Produção kgmbdsamqczrkcphopbd não recebeu migrações novas ou deploy.

Testes consolidados: 29 unitários, 49 de permissões e 97 de navegador aprovados; 25 verificações reais anteriores da API com tentativas negativas/arquivos e recusas do verso; a leitura atual passou nas 15 verificações após aplicar a RPC de status somente na homologação. Build aprovado; lint saída 0 com 71 avisos. Testes locais/interceptados e reais têm escopos distintos. Check:publish continua bloqueado por 13 pendências após exigir negação explícita nas nove tabelas privadas; não alegar 100% de segurança ou que falta só domínio.

Segunda conta: convite recebido/aceito e entrada registrada no Auth; ativada como corretor de teste mediante autorização. CRECI/documentos/data de aprovação ausentes. SQL real confirmou admin6leads/broker1 e bloqueios de acesso alheio, autopromoção e CPF; escrita própria e conflito entre identidades passaram com rollback. As duas sessões simultâneas também passaram no navegador, incluindo recarga, conflito e logout independente. Pendências: aprovação específica das migrações/deploy, backup/restore, SMTP/confirmar e-mail em produção, proteção contra abuso além da cota, conservação/arquivos, consulta CRECISP, hospedagem comercial e domínio/HTTPS/configuração final. VivaBelle permanece prévia. Plano: [PLANO_ATIVACAO_PRODUCAO.md](PLANO_ATIVACAO_PRODUCAO.md).

## Histórico das rodadas anteriores

As notas abaixo descrevem etapas anteriores; o estado acima e o relatório atual prevalecem, incluindo a devolução do controle, conclusão da senha e restauração do papel administrativo.

## Dados confirmados e decisão sobre a publicação

O usuário informou registro CRECI de pessoa física de São Paulo, ausência de CNPJ e de sede física e confirmou o WhatsApp da responsável. Nome de divulgação, CRECI informado, telefone, WhatsApp e e-mail comercial foram atualizados somente em `agency_settings`, pelo painel autenticado do Supabase. Consulta da RPC pública confirmou os cinco campos, mantendo CNPJ e endereço ausentes. A página `/contato` conectada mostrou os links corretos de telefone, WhatsApp e e-mail e o registro de pessoa física. Nenhum identificador fiscal pessoal foi copiado para o site, arquivos, logs de projeto ou Git.

## Acesso administrativo do e-mail comercial — 03/12/2026

Após confirmar a redefinição e a nova entrada, o usuário autorizou expressamente tornar o e-mail comercial uma conta administradora ativa. Pelo Table Editor autenticado, somente `role` e `status` desse perfil foram alterados, de `corretor/pending` para `admin/active`, conferindo previamente o ID exato da conta criada no teste. As contas anteriores, seus papéis, o anúncio e os demais registros foram preservados. Essa concessão administrativa não é validação de CRECI nem aprovação de documentos profissionais.

Na sessão real do e-mail comercial, “Atualizar situação” abriu `/admin/dashboard`. O CRM carregou suas seis etapas sem erro, com zero leads; `/admin/properties` mostrou somente o anúncio original ativo. Recarregar essa página preservou o acesso administrativo e o catálogo. O painel ficou disponível para o usuário. Não houve publicação, pagamento, migração ou envio a clientes.

A ausência de CRECI pessoal nesse perfil aparecia como “Em análise” na barra lateral, mesmo após ativar a administração. O texto de ausência foi corrigido para “Não informado”, distinguindo o campo não preenchido da situação de acesso; permissões e dados profissionais não foram alterados por essa correção.

O texto corrigido foi conferido no navegador real. `npm run lint` e `npm run build` passaram nesta alteração; os avisos de manutenção do lint permanecem. As suítes unitárias, SQL e de navegador anteriores não foram repetidas por uma mudança somente de texto; a concessão no serviço real foi verificada pelas telas e pelo recarregamento descritos acima.

Após confirmação específica do usuário, os dois PNGs fictícios de 68 bytes foram excluídos individualmente do bucket privado, conferindo os nomes exatos do inventário. O Supabase confirmou cada exclusão e a pasta ficou vazia. Somente `creci_card_front` e `creci_card_back` desse perfil foram definidos como NULL; reabrir o registro confirmou a persistência, preservando ID, e-mail e `admin/active`. A sessão real continuou administrativa e `/admin/properties` manteve somente o anúncio original ativo. Nenhum documento real foi enviado ou apagado. O inventário local registra a limpeza concluída.

A conferência do perfil também identificou um texto que chamava acesso ativo de “cadastro verificado”. Agora a interface informa “Acesso ao painel ativo”, mostra CRECI ausente como “Não informado” e identifica “Definitivo” como tipo de registro, sem sugerir consulta ao Conselho ou validação documental. São ajustes de texto, sem mudar regras de aprovação.

Nesta limpeza, a exclusão e a persistência das referências NULL foram verificadas no Supabase real; o acesso e o anúncio foram conferidos no navegador. O texto final do perfil também foi verificado no navegador. Lint e build passaram após o ajuste de texto; os avisos de manutenção continuam. Não foram repetidas as suítes isoladas porque não houve alteração de lógica ou SQL.

O e-mail comercial configurado foi autorizado pelo usuário como destinatário dos testes de cadastro e recuperação. Depois, com o Gmail aberto e pedido expresso para executar os testes, foram enviados e recebidos convite e recuperação, conforme a rodada real abaixo. Nos testes iniciais não houve configuração de SMTP próprio nem promoção de usuários; a concessão administrativa descrita acima ocorreu depois, com autorização específica. O usuário concluiu a redefinição de senha manualmente no navegador, sem compartilhá-la com o agente.

## Rodada real de e-mail e documentos — 03/12/2026

Foi conferido que o Gmail aberto corresponde ao destinatário autorizado, usando pesquisa restrita aos e-mails do serviço. O endereço ainda não tinha conta no Auth. Um convite de cadastro foi enviado pelo painel do Supabase, criando uma nova conta e perfil **pendente**; os usuários existentes foram preservados. A mensagem “You've been invited” chegou à caixa de entrada, e aceitar o convite voltou ao site local. Acessar `/admin/leads` redirecionou para `/cadastro-em-analise`, sem expor CRM.

A saída da conta redirecionou para login. O formulário real de recuperação de `127.0.0.1:5173` solicitou instruções para o mesmo destinatário. A mensagem “Reset your password” chegou à caixa de entrada; o link abriu `/admin/redefinir-senha`. Não foram copiados links de verificação, tokens, cookies, senhas ou chaves para o repositório. O usuário preencheu, confirmou e salvou a nova senha manualmente; depois de devolver o controle, a página estava em `/admin/login`. Os logs da conta no painel Supabase confirmaram HTTP 200 para `PUT /auth/v1/user` e `PUT /user` às 15:17:32 de 03/12/2026. Depois da saída, o usuário entrou novamente: o site mostrou o perfil comercial em `/cadastro-em-analise`, e o painel Auth confirmou novo login às 15:23. **Redefinição e nova entrada foram comprovadas no serviço real.** O convite não equivale a testar integralmente o formulário público de credenciamento com confirmação de e-mail.

Após a alteração de senha, a sessão existente continuou pendente: abrir `/admin/leads` redirecionou para `/cadastro-em-analise`, com os dois anexos fictícios ainda vinculados. A recuperação não aprovou o cadastro nem concedeu CRM. A saída explícita da conta voltou a `/admin/login`, preparando a validação de uma nova entrada.

A consulta posterior de `admin_users`, sem gravar alterações, confirmou que a conta administrativa principal anterior continua com `role=admin` e `status=active`. Naquele momento, o perfil comercial novo era separado e continuava em análise; sua ativação autorizada veio depois. Não inferir permissão pelo texto “Admin Principal” dos metadados do Auth: um perfil com esse nome de exibição foi conferido como corretor pendente. A autorização efetiva vem do papel e da situação no cadastro protegido.

No perfil pendente foram enviados dois PNGs técnicos de 68 bytes, sem foto de pessoa ou documento real. Frente e verso ficaram vinculados e persistiram após recarregar. O titular abriu ambos pelos links temporários e o navegador carregou as imagens de 1 × 1 pixel. Reabrir o primeiro link após expirar retornou HTTP 400, `InvalidJWT`, com falha da validação de expiração.

Um cliente separado com apenas a chave pública, sem a sessão do titular, tentou baixar cada objeto e acessar sua rota pública. As quatro tentativas foram negadas pelo serviço com HTTP 400; o download anônimo informou “Object not found”, embora a existência e leitura pelo titular tivessem sido comprovadas. Após os anexos, a conta continuou pendente e `/admin/approvals` também redirecionou para a análise. Não foi preenchido CRECI para aprovar imagens fictícias, nem houve aprovação ou concessão de acesso administrativo.

Ao concluir essa rodada, os dois objetos fictícios continuaram vinculados e não foram excluídos. Seu inventário está em `validacao-email-documentos.local`, ignorado pelo Git, para limpeza exata após confirmação específica de exclusão definitiva. A conta comercial ficou inicialmente pendente e, posteriormente, recebeu acesso administrativo com autorização específica, conforme a seção acima; não apagá-la nem mudar seu papel por suposição. Os anexos não têm validade cadastral e devem ser removidos/substituídos antes de qualquer análise documental real.

SMTP próprio continua desligado. A entrega destas duas mensagens foi comprovada no serviço padrão, mas não comprova envio para outros destinatários, capacidade de produção ou disponibilidade contínua. A [documentação do Supabase](https://supabase.com/docs/guides/auth/auth-smtp) limita o serviço padrão e recomenda SMTP próprio para produção. Também faltam sessões reais de corretor aprovado/suspenso e leitura de documentos pela administração do site. Não generalizar os resultados do titular pendente/anônimo para todos os papéis.

A interface foi esclarecida: anexar documentos não autentica o CRECI nem aprova automaticamente o cadastro; a administração deve conferir identidade, dados e situação no Conselho. Os bloqueios técnicos existentes continuam exigindo CRECI preenchido e dois caminhos privados válidos; eles não reconhecem autenticidade de uma carteirinha por imagem.

O usuário escolheu **manter VivaBelle na prévia e consultar o CRECISP antes da publicação e compra do domínio**. O [Manual de Divulgação do CRECISP](https://www.crecisp.gov.br/Media/Requerimentos/MANUAL%20DE%20DIVULGA%C3%87%C3%83O-REV00-20230721041255.pdf) diferencia divulgação do nome profissional e uso de nome fantasia por autônomos/empresários. Não presumir regularização da marca nem situação ativa do registro apenas por terem sido informados. Preservar a identidade visual na prévia enquanto o enquadramento é confirmado.

O verificador atual passou de 11 para **7 pendências técnicas** após salvar os dados. Duas ainda refletem o modelo anterior de empresa com CNPJ/sede; devem ser revistas conforme o enquadramento profissional confirmado, sem inventar dados nem interpretar a contagem como obrigação legal universal para pessoa física. Domínio/SEO, confirmação de e-mail e conservação de dados também continuam pendentes. Testes isolados anteriores seguem válidos; não foram repetidos porque não houve alteração de código nesta rodada.

Para custo inicial do domínio, a recomendação é considerar `.com.br` diretamente no [Registro.br](https://registro.br/dominio/), cuja página consultada em 03/12/2026 informa R$ 40 por ano. Não houve consulta conclusiva de disponibilidade, reserva, registro ou pagamento. A escolha do nome fica para depois da consulta ao Conselho. O preço do domínio não inclui hospedagem, banco ou serviço de e-mail.

A hospedagem prevista também exige decisão de plano: [Vercel Hobby](https://vercel.com/docs/plans/hobby) restringe uso a projetos pessoais não comerciais. Não publicar a operação comercial nesse plano nem assumir custo total zero. Avaliar alternativa/plano e limites com a titular antes de contratar.

## Captação de proprietários — implementação local concluída

A revisão seguinte partiu de `master` em `85fe1f2`, posterior à referência `3375aeb`, com árvore limpa. O formulário estruturado e o atendimento no CRM estão implementados e testados de forma isolada. A nova migração `supabase/migrations/20261202_owner_intake.sql` **não foi aplicada ao projeto real**. `VITE_OWNER_INTAKE_ENABLED` e a configuração remota começam desativados; o site conectado conserva o fluxo anterior até homologação e autorização específicas.

O fluxo novo grava cidade/bairro/tipo/objetivo, identifica proprietário, atribui responsável ativo e prazo, cria aviso único e rascunho revisável e cancela o lembrete ao registrar atendimento. Reenvios usam recibo idempotente; falha mantém campos sem confirmação falsa. Anúncio e fotos têm autorizações separadas, com evidência e auditoria; a origem do anúncio é preservada e publicação exige revisão administrativa. Não cria comissão ou envia mensagens.

Consolidação atual: **13 unitários e 32 de permissões passaram** nas suítes não alteradas; a suíte completa de **73 testes de navegador passou**, seguida de um novo teste direcionado da foto local, também aprovado. Os 74 casos atuais estão cobertos nessas execuções, incluindo sessão, captação, perfil e arquivos. Build aprovado; lint retorna 0 com 74 avisos de manutenção. `check:publish` aponta agora **7 pendências técnicas**, com as ressalvas de enquadramento profissional acima. O aviso e o lembrete são internos ao painel, sem entrega externa em segundo plano.

Revalidação direcionada em `5b7cd49`, em 03/12/2026: os **13 unitários, 32 de permissões e 8 casos de navegador selecionados passaram novamente**; navegador em 33 segundos. Essa rodada cobre captação, reenvio, atendimento/lembrete, autorizações, configuração e acessibilidade do perfil. Continua isolada (PGlite e contratos HTTP), sem migração remota ou homologação Supabase; detalhes em `CAPTACAO_PROPRIETARIOS.md`.

Revisão adicional: renovação de token da mesma conta preserva edições de anúncio/perfil, revalida status/papel e bloqueia acesso após suspensão, falha ou saída. `/vender` e a escolha de anúncio em `/contato` usam o formulário estruturado quando habilitado, aproveitando os dados de contato preenchidos. A versão desativada continua compatível com o esquema remoto anterior. Detalhes e reprodução estão no relatório de captação.

Não existe projeto separado de homologação. Na solicitação inicial do novo fluxo, o usuário escolheu testes isolados e uma lista de validações pendentes; depois autorizou o e-mail comercial para os testes reais descritos acima. PostgreSQL PGlite e contratos HTTP simulados não validam Auth, Storage, SMTP ou concorrência multissessão do serviço real. Veja [CAPTACAO_PROPRIETARIOS.md](./CAPTACAO_PROPRIETARIOS.md) para achados com arquivo/linha, testes, limites e roteiro de ativação. Demonstração manual adicional na porta 5174 confirmou o fluxo até o cancelamento do lembrete, sem gravar no Supabase real.

## Supabase existente

Projeto `kgmbdsamqczrkcphopbd`, organização Viva Belle. A cópia principal em `D:\Imobiliaria` usa `.env.local`, ignorado pelo Git, com URL e chave publicável existentes. Nenhuma chave secreta de servidor é necessária no frontend.

Auth e catálogo responderam HTTP 200 após restaurar o projeto pausado. Há um anúncio ativo, quatro contas Auth e três perfis administrativos ativos ligados ao Auth. Não alteramos esses usuários nem o anúncio nos testes. O provedor registrou o incidente [Auth Service Not Starting Correctly after Restore Operations](https://status.supabase.com/incidents/01M8SDGTEFNA0KGTD36RK1MDB7) durante a recuperação.

Inspeções somente de leitura confirmaram as tabelas `properties`, `admin_users`, `contact_forms`, `property_inquiries` e `profiles`. A migração criou `leads`, `visits`, `commissions`, `audit_logs`, `agency_settings` e os campos atuais do cadastro. O gatilho Auth legado `on_auth_user_created` insere em `profiles`; o novo gatilho foi testado em coexistência com ele, sem substituí-lo.

## Migração aplicada e conferida

Arquivo: `supabase/migrations/20261201_existing_project_crm.sql`. Aplicada no projeto real em 02/12/2026 após confirmação explícita do usuário, com resultado “Success. No rows returned”. A integridade do arquivo foi conferida antes da execução: SHA-256 `7F169F654E58BB2ED4B3C83C7845857BED7EF2E37EB927332DBEED75AD75ECB1` (versão com cabeçalho anterior à anotação de aplicação). Não executar os scripts SQL históricos como uma configuração de produção.

A proposta é transacional e foi exercitada duas vezes no mesmo banco isolado para conferir idempotência. Ela:

- Preserva contas, senhas do Auth, anúncios e contatos históricos. Copia contatos antigos para o CRM mantendo os originais e IDs, sem sobrescrever leads existentes. “Resolvido” vira “em contato”, sem presumir uma venda.
- Cria as cinco tabelas e os campos necessários. Administradores ativos gerenciam; corretores aprovados acessam seus registros; pendentes/suspensos não acessam o CRM. Papel e status não podem ser elevados pelo próprio titular.
- Gera perfis pendentes no servidor sem confiar em metadados de aprovação. Não cria nem promove administradores. Aprovação de corretor exige CRECI e os dois anexos privados vinculados.
- Retira CPF e hashes legados da leitura/alteração pelo frontend, preservando os dados no banco.
- Publica apenas campos empresariais seguros via RPC. Perfis públicos de corretores exigem opção explícita do titular e cadastro aprovado.
- Cria `property-photos` público para fotos e `broker-documents` privado para documentos, com limites de tipo/tamanho e caminhos por titular. Documentos usam links temporários de 60 segundos.
- Impede políticas globais antigas de exporem documentos privados ou liberarem mutações nos novos buckets. Mantém leitura das fotos históricas e bloqueia mutações pelo frontend em `property-images` e `new`. Não apaga, copia nem muda a visibilidade de arquivos antigos.
- Atribui contatos ao responsável do imóvel ou ao rodízio configurado. Valida histórico e calcula a comissão no servidor. O ator da auditoria vem da sessão autenticada.

Os testes de banco usam PostgreSQL isolado via PGlite, com interfaces SQL de Auth/Storage. No Supabase real, a validação transacional passou com papéis SQL anônimo, pendente e administrador: sem leitura privada anônima, pendente sem CRM, sem autoelevação/autobloqueio, aprovação sem documentos recusada e cálculo de comissão correto. Os registros temporários foram revertidos com `ROLLBACK`; imóvel e quatro contas Auth preservados. Isso ainda **não substitui login real pelo navegador, entrega de e-mail e upload/download real de arquivos**. Não há corretor aprovado existente para validar uma sessão desse papel pelo navegador.

## Interface, identidade e operação

Busca por características preserva a seleção ao abrir o catálogo e aceita combinação de características. Filtros de preço preservam centavos.

As skills `frontend-design` e `ui-design-references` orientaram os ajustes mantendo azul-marinho, dourado, neutros quentes, Playfair Display e Inter. Foram revisados contraste, foco, teclado, movimento reduzido e navegação móvel.

- Busca, filtros, favoritos, galeria acessível e páginas de imóveis usam o catálogo de anúncios ativos. A maquete 3D genérica permanece fora dos anúncios; vídeo e tour são opcionais por imóvel.
- Imóveis: cadastro com fotos, edição preservando centavos, pausa, reativação, conclusão e exclusão. Anúncio antigo sem categoria exige informação explícita. Cidade e bairro aceitam valores fora das sugestões.
- CRM: contato público, atribuição, status, anotações e motivo de perda. Erro remoto não produz recibo de sucesso nem descarta o formulário.
- Visitas: agendamento futuro com telefone válido e alteração de situação.
- Comissões: administrador registra/edita lançamentos e situação; corretor consulta os próprios valores. Exportação CSV protege contra fórmulas. Nenhuma transferência de dinheiro é executada pelo site.
- Equipe: cadastro, confirmação de e-mail solicitada ao Auth, correção de dados, documentos privados, aprovação/rejeição, suspensão/reativação e perfil público opcional.
- Configurações empresariais alimentam contatos do site. Falha de consulta não carrega dados fictícios nem permite sobrescrever valores existentes. Dados ainda ausentes ficam ausentes.
- Privacidade e termos têm páginas e links. O responsável pela operação ainda deve revisar o texto e informar identidade, canais e critérios de conservação de dados.
- Analytics opcional só carrega após escolha do visitante. Favoritos/atendimento funcionam sem aceitar estatísticas.
- Robots e sitemap são gerados pelo build com o domínio configurado. Localhost e configuração sem domínio não geram URLs de exemplo. Build rejeita chaves secretas de servidor em variáveis públicas.

Demonstração local existe **apenas em desenvolvimento sem backend configurado** e salva dados neste navegador, com aviso. Produção sem backend não exibe catálogo fictício, não concede login demo e não confirma envios inexistentes.

## Verificação de `/admin/properties` em 1280px

Playwright verifica a visibilidade da última ação da tabela na largura de 1280px, além de cadastro, edição, pausa, exclusão e navegação móvel.

## Verificação de `LeadsPage.jsx` no modo local

Playwright muda status, registra nota, atribui responsável, recarrega e confere persistência. Também verifica um contato criado pelo formulário público e a permanência do motivo de perda após erro de gravação.

## Testes e limites

Resultado consolidado de 02/12/2026, sobre o código do commit `32039e43bcec2836ea43d1396748d361230857af`: **7 testes unitários, 19 testes de segurança e os 54 testes de navegador passaram**. A execução completa do Playwright terminou em 2,2 minutos, com status `passed` e nenhuma falha em `test-results/.last-run.json`. `npm run build` passou. `npm run lint` retorna código 0, com 81 avisos de manutenção. `npm audit --audit-level=high` retornou zero vulnerabilidades. O site local respondeu HTTP 200. A checagem de publicação confirmou Auth, esquema e projeções públicas, mas manteve 11 pendências de confirmação de e-mail, domínio/SEO e dados empresariais. Nenhum deploy foi realizado.

No banco real: um imóvel, quatro contas Auth, três administradores ativos e um perfil pendente criado para a conta Auth anteriormente sem perfil. Não havia contatos antigos a copiar. As sete tabelas têm RLS ativo; CPF/hashes sem leitura pelo frontend; bucket de documentos privado. Duas políticas históricas restantes são somente INSERT nos formulários antigos, sem leitura de registros privados.

```sh
npm run test:unit
npm run test:security
npm run test:e2e
npm run lint
npm run build
npm audit
npm run check:publish
```

Unitários cobrem moeda, comissão, CSV, configuração pública e documentos. Testes de segurança exercitam RLS, perfis, Storage, atribuição, histórico, comissão e migração idempotente.

O Playwright inicia servidores próprios: desenvolvimento sem backend, preview de produção sem backend e desenvolvimento com Supabase simulado por interceptação HTTP. Dados e credenciais desses testes são fictícios. O preview usa a saída exclusiva `dist-e2e/`, para não ser sobrescrito por um build normal. A fixture bloqueia requisições Supabase não interceptadas e escritas externas inesperadas. As verificações axe cobrem páginas públicas, painel e modais; não constituem certificação de acessibilidade. Testes capturam exceções de JavaScript. No Windows, usam Chrome instalado; em outros ambientes, configure `PLAYWRIGHT_CHROME_PATH` ou instale Chromium do Playwright.

`check:publish` é uma verificação de leitura de domínio, Auth e confirmação de e-mail, estrutura pública, dados empresariais e arquivos de SEO. Ele ainda falha porque a confirmação de e-mail está desativada e a identidade empresarial/domínio não foram preenchidos. Um resultado positivo não dispensa testes autenticados e entrega real de e-mail.

## Configuração de Auth conferida em 02/12/2026

Com autorização específica do usuário, o Site URL passou de `http://localhost:3000` para `http://127.0.0.1:5173`. Foram salvos os quatro retornos exatos: `/cadastro-em-analise` e `/admin/redefinir-senha` em `127.0.0.1:5173` e `localhost:5173`, sem curingas.

O painel mostra Email habilitado, novos cadastros permitidos, confirmação de e-mail desativada e SMTP próprio desativado. A interface suporta tanto cadastro com confirmação quanto sessão imediata; isso não significa que a confirmação esteja configurada no provedor. Para publicação, configurar SMTP real, testar entrega e então exigir confirmação. O [SMTP padrão do Supabase](https://supabase.com/docs/guides/auth/auth-smtp) restringe os destinatários aos membros autorizados da equipe e não é indicado para produção.

O envio a `origin/master` foi concluído com a credencial existente de `MateusQuinta` no Git Credential Manager. Foi configurada a seleção dessa conta somente neste repositório. Não foi necessário criar token ou refazer o histórico. O conector GitHub recusou escrita com HTTP 403, mas isso não impede os envios pelo Git local autenticado.

## Validação com sessão administrativa real em 02/12/2026

O usuário entrou com uma conta existente no site local. A sessão administrativa persistiu em outra aba, e dashboard, imóveis, CRM, agenda, comissões e configurações carregaram do Supabase real. Em 1280px, a última ação da tabela ficou dentro da área visível.

Com autorização específica para enviar a imagem e limpar o teste, foi criado o imóvel #2, “TESTE TÉCNICO — não publicar”, como rascunho. O envio de PNG para `property-photos`, criação, recuperação na edição, alteração de R$ 1.234,56 para R$ 2.345,67 e exclusão funcionaram. Ao final, permaneceu somente o anúncio original ativo. A imagem de teste também foi excluída, pelo painel Storage, com confirmação visual. Os eventos de criação e edição permaneceram no histórico de auditoria.

A exclusão do anúncio atualmente não remove automaticamente os objetos do Storage; a limpeza dessa imagem foi manual e autorizada. Planejar limpeza de arquivos sem referência e de uploads abandonados, preservando imagens legadas ou compartilhadas. Fotos usam bucket público; documentos profissionais continuam em bucket privado.

O teste revelou ausência de eventos de pausa/exclusão no histórico: a interface agora registra pausa, reativação e exclusão somente após gravação confirmada. A chamada duplicada de seleção na exclusão foi removida. O botão de cadastro agora distingue “Salvar rascunho” de “Publicar Imóvel”. Essas alterações passaram em seis testes direcionados de navegador, incluindo gravações recusadas e auditoria local, além do build e lint (com avisos). A sessão real acima antecedeu esse ajuste de auditoria; os quatro casos de contrato novos usam Supabase simulado, sem repetir exclusões no serviço real.

O botão “Seja um Corretor Parceiro” teve o contraste corrigido; texto branco foi conferido nos estados normal, hover e foco. A verificação de acessibilidade da página de login e o build passaram.

## Envio de fotos e navegação por teclado

O formulário não permite salvar enquanto há envio de fotos ou outra gravação em andamento. Remoção, reordenação e novos envios também ficam bloqueados durante a operação, para evitar sobrescrever a galeria com uma lista desatualizada. Após falha de envio, as fotos anteriores permanecem e o formulário volta a permitir gravação. Os controles da galeria ficam visíveis ao receber foco e permanecem visíveis no celular; o marcador de capa teve o contraste ajustado.

Cinco testes direcionados passaram nesta revisão: teclado/celular com foto, ciclo local de cadastro/edição/pausa/exclusão, acessibilidade do formulário e dois casos de envio remoto simulado, com resposta atrasada de sucesso ou falha. O teste confere que Enter não grava durante o envio e que o anúncio salvo inclui a galeria correspondente ao resultado. Build aprovado. Não houve novos uploads ou registros no Supabase real nesta etapa. A execução consolidada posterior também passou nos 54 testes, já incluindo esses três casos novos.

## Perfil e documentos: concorrência e substituição

A revisão posterior partiu de `master` em `ccb00ae`, com árvore limpa. Dois problemas foram reproduzidos por quatro testes de navegador antes da correção:

- `src/pages/Admin/ProfilePage.jsx`: permitia salvar o perfil enquanto a foto estava sendo enviada. Agora upload e gravação têm bloqueio compartilhado, inclusive para Enter e operações repetidas. O salvamento aguarda o resultado da foto; falha preserva a imagem anterior e as edições. Durante a gravação, campos e seleção de nova foto ficam bloqueados. O modo local também aguarda a leitura do arquivo, sem anunciar envio ao servidor.
- `src/components/Admin/PrivateDocumentButton.jsx`: conservava o link assinado antigo quando o caminho do documento mudava. O acesso agora é reinicializado pela combinação titular/caminho. Substituição exige gerar novo link; uma resposta atrasada do arquivo anterior não reaparece como acesso ao novo documento. A validade do link e as permissões de Storage continuam iguais.

Os quatro testes que reproduziam os erros passaram após a correção. Dois casos adicionais verificam recusa de gravação do perfil com nova tentativa e falha ao vincular documento após upload, sem confirmação falsa ou perda da referência anterior. Os testes usam contratos HTTP simulados e arquivos fictícios, sem gravações no Supabase real. Não comprovam entrega ou acesso real do Storage. Um upload que não seja vinculado ainda pode deixar arquivo sem referência; sua limpeza automática continua fora desta correção.

A suíte completa passou nos 73 casos em 2,9 minutos, já incluindo esses seis testes e a acessibilidade das páginas afetadas. Depois, o novo caso local passou: FileReader prepara a foto, o perfil salva no navegador e a imagem continua carregando após recarregar, sem upload externo. Build aprovado; lint retorna 0 com 74 avisos após remover imports e parâmetros não usados no arquivo modificado. A revisão não mudou os módulos unitários nem SQL; suas suítes anteriores de 13 e 32 casos não foram repetidas.

## CRM, visita e comissão: sessão real em 02/12/2026

Após autorização explícita para criar e remover registros fictícios, o formulário de contato gravou “TESTE CRM — não atender”. No painel real, mudança para Em Contato, atribuição à conta administrativa e anotação persistiram após recarregar. A visita “TESTE VISITA — não realizar”, marcada para 03/12/2026 às 10h, foi criada e cancelada; o cancelamento persistiu após recarregar. A comissão “TESTE COMISSÃO — não pagar — QA-CRM-20261202”, sem vínculo com o catálogo, preservou o negócio de R$ 1.000,50 e calculou R$ 62,53 a 6,25%; edição para Processando e recuperação após recarregar passaram. Não houve pagamento ou mensagem a terceiros.

Também foi conferido o envio de contato sem login por `localhost:5173`: o acesso ao painel primeiro redirecionou para login; depois, o formulário público registrou “TESTE CRM ANÔNIMO — não atender”, visível no CRM administrativo de `127.0.0.1:5173`.

Os dois contatos, a visita e a comissão foram excluídos individualmente pelo Table Editor do Supabase, com seleção dos identificadores exatos e confirmação visual de zero registros nas três tabelas. O dashboard voltou a mostrar zero leads, visitas e comissões, preservando o único imóvel ativo original. Contas, papéis, configurações e anúncios não foram alterados. Por fim, sair da conta redirecionou para login e tentar reabrir o CRM permaneceu bloqueado.

Essa validação não cobre o novo fluxo estruturado de proprietários solicitado depois, documentos privados com sessão de corretor ou entrega real de e-mail. Não é homologação de uma migração nova.

## Etapas externas pendentes

1. Concluir a validação autenticada pelo navegador, principalmente corretor aprovado/suspenso e operações reais de arquivos. A migração e as verificações SQL reais já foram concluídas.
2. Login administrativo, saída e bloqueio posterior, leitura do painel, upload de foto, criação/edição/exclusão de rascunho, CRM, visita e comissão foram verificados com sessão real. Ainda verificar documentos privados e sessões de corretor no serviço real. Login no painel Supabase via GitHub não equivale ao login do site. Não criar senhas nem enviar documentos pessoais por suposição.
3. Configurar SMTP e confirmação de e-mail e validar recuperação de senha/entrega operacional. Os retornos locais já foram autorizados e salvos; o domínio final ainda precisará ser adicionado. Testar envio e recebimento de e-mail reais, não apenas aceitação do pedido pela API.
4. Receber e salvar nome, telefone/WhatsApp, e-mail, endereço, CRECI, CNPJ e critérios de conservação de dados reais. Revisar páginas legais, conteúdo do anúncio e fotos autorizadas.
5. Definir domínio HTTPS, `VITE_SITE_URL`, variáveis da Vercel e recuperação de rotas SPA. Fazer build final, rodar `check:publish` e validar no domínio definitivo.
6. Confirmar backup/restauração disponíveis no plano e fluxo de atendimento de um contato real.
7. Manter os commits verificados em `origin/master`. A autenticação Git desta cópia foi resolvida selecionando a credencial existente da conta correta; não há envio pendente desta revisão.

## Ferramentas citadas nos reels

As fontes, commits, arquivos de entrada e limites de compatibilidade dos dez itens estão registrados em [REVISAO_FERRAMENTAS.md](REVISAO_FERRAMENTAS.md). É uma triagem documental/estática, sem teste de instalação ou aprovação irrestrita de scripts, binários e dependências. Nenhum plugin foi instalado. Não tratar plugins exclusivos do Claude Code como plugins do Codex. Não inferir os cinco nomes ausentes do segundo reel.
