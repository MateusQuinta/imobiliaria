# VivaBelle — concorrência e configuração

Revisão em `D:/Imobiliaria`, branch `master`, partindo de `fc0a496`. As correções de consultas administrativas e seu teste já em andamento foram preservados e verificados. Esta rodada não usou sessões do navegador do usuário, não alterou registros remotos, não aplicou migrações nem fez deploy.

## Achados confirmados e alterações

## Rascunhos do perfil — após `fdcc42d`

Duas regressões reproduziram nome/biografia em edição sendo apagados quando o cadastro recebia mudanças de CRECI/cidade na revalidação da mesma conta, com e sem foto pendente. `src/pages/Admin/ProfilePage.jsx:29` mantém uma base dos seis campos editáveis por identidade, somente em memória. Uma resposta nova atualiza campos intactos e preserva os alterados localmente. Outra identidade começa seu próprio formulário. A gravação explícita e a recarga confirmaram os valores e a foto corretos; CRECI não foi enviado no payload editável. Labels foram associados aos campos com IDs, sem mudar o visual.

A guarda da agenda captura agora um objeto estável de geração no cleanup, conservando o descarte de leituras antigas e retirando o aviso de ref no efeito. A rodada da agenda anterior teve lint0/73avisos (o registro72era inexato); após os ajustes atuais, **lint0/71avisos**. Build final aprovado.

Dez casos direcionados de perfil, arquivos e agenda passaram. A primeira tentativa de suíte139foi interrompida no caso109; o handle desapareceu, não havia runner nem portas de teste ativas, e foi repetida somente após essa conferência. **139 testes de navegador passaram na execução completa em4,8minutos**. Os109interrompidos não foram somados. Unitários45, SQL56 e recuperação nativa dez migrações anteriores conservam seus escopos; não repetidos porque não mudaram. Nenhuma sessão do usuário, mensagem, registro remoto, migração ou deploy.

Próxima etapa: quatro contratos de carregamento público em reprodução. O perfil do corretor ignora loading/erro do catálogo e a página Sobre não apresenta o erro do diretório. Corrigir sem transformar indisponibilidade em catálogo vazio, com nova tentativa e sem fallback para tabelas privadas. Não declarar validação real a partir das fixtures.

## Agenda e renovação — após `98da395`

Duas regressões mostraram conclusão/criação de visita sobrescritas na interface por consulta pendente durante renovação da mesma conta. O backend da fixture preservava o registro; a tela voltava a agendada ou escondia o novo atendimento. A primeira tentativa, usando somente dependências escalares, não resolveu: rodada137teve135aprovações e as duas regressões ainda falharam. A investigação confirmou também consultas do carregamento inicial sobrepostas pelo StrictMode.

`VisitsPage.jsx:48` agora mantém callback por identidade/escopo e versão de carregamento. Limpeza invalida a consulta anterior; respostas/erros/fim de loading antigos não alteram a tela e não iniciam a segunda consulta da sequência. Renovação da mesma conta não recarrega a agenda por trocar o objeto Auth. Papel/status continuam revalidados pelo limite privado; não houve mudança de Auth/RLS.

Depois da guarda completa, **quatro casos direcionados da agenda passaram**: duas renovações/conclusão/criação, duas gravações concorrentes/falha/recuperação, incluindo recarga. Build aprovado, lint0/73avisos naquela etapa. Última suíte inteira aprovada permanece135casos, antes deste ajuste; a rodada137intermediária não foi declarada como aprovada. Unit45/SQL56/recuperação nativa anteriores sem mudança; sem remoto.

Dois casos novos de perfil falharam na mesma execução direcionada, antes de sua correção: quando o servidor revalidava CRECI/cidade, nome/biografia em edição eram repostos, com e sem foto pendente. Próxima etapa: conservar campos editados e receber apenas alterações nos campos intactos da mesma conta. Testes em profile-draft-integration.spec.js.

## Confirmações dos formulários — após `45595e9`

Quatro regressões reproduziram respostas malformadas sendo tratadas como sucesso: contato com protocolo vazio/inválido, proprietário com aceite textual e protocolo como objeto. Este último causava erro React e desmontava a página. A API agora exige aceite booleano verdadeiro e protocolo UUID em `src/lib/submissionReceipt.js:3`, usado por `api.js` e `ownerIntakeApi.js`. Respostas inválidas mostram falha, conservam campos e não renderizam o protocolo. O formato não comprova sozinho a gravação do banco; o cliente continua dependendo do contrato autenticado por TLS e da validação real do backend.

Todos os quatro casos passaram após corrigir, incluindo reenvio com a mesma chave e um único registro na fixture, sem inserção genérica substituta. Treze casos direcionados e **135 testes de navegador na suíte completa em5,0minutos passaram**. **45 unitários passaram**; inclui recibos válidos/maiúsculas e recusa de coerções, campos ausentes, objetos, arrays e espaços/quebras de linha. Build aprovado, lint0/72avisos. SQL56/ensaio nativo dez migrações anteriores preservados. Nenhuma alteração remota; check:publish13 da execução anterior não repetido, configuração/banco permanecem iguais.

Próxima investigação: `VisitsPage.jsx` depende do objeto `user` no carregamento. Preparados dois cenários de renovação da mesma sessão com gravação pendente (conclusão/criação), em reprodução; ainda sem correção nesta etapa. Não afirmar falha real antes da evidência.

## Colunas do catálogo — após `46cd279`

`usePublicProperties.js:16` solicitava `SELECT *`, inclusive quando a configuração anterior consultava `properties`. Agora usa `publicPropertyColumns` de `src/lib/publicCatalog.js:8`, somente os campos de divulgação já definidos na view SQL. Não solicita número, complemento, CEP, vínculo do proprietário ou campos de aprovação/criação. Preço, características, galeria, vídeo, tour e corretor são preservados. Isto reduz dados recebidos pelo cliente; não substitui ACL/RLS nem torna a tabela privada segura para visitantes. Nenhuma permissão/migração remota mudou.

Dois contratos de navegador recusaram a consulta ampla antes da mudança. Uma fixture limita colunas e retorna somente a projeção pedida. O caso existente da view foi fortalecido e um caso do modo anterior acrescentado. A primeira execução posterior teve11casos aprovados e uma falha da própria instrumentação: o handler novo respondia antes do registrador antigo. Ajustado o registrador do contrato, **131 casos passaram na suíte completa em4,9minutos**, incluindo falha da view sem fallback privado. Build aprovado, lint0/72avisos. `check:publish` reexecutado: **13pendências**, sem gravações. Unit44 eSQL56 anteriores preservados, não repetidos por este ajuste de consulta pública.

Próxima verificação: respostas de confirmação dos formulários aceitam algumas combinações malformadas. Quatro regressões isoladas estão em reprodução; ainda sem correção ou validação final nesta etapa. Não tratar a hipótese como falha confirmada no serviço real.

## Autoria de notas — após `fb5acd8`

Achado confirmado em PostgreSQL isolado: um editor autorizado do próprio contato conseguia acrescentar nota com nome/data/actor_id de outra pessoa. O prefixo era protegido, mas a autoria nova dependia do cliente. Não foi demonstrado acesso alheio nem alteração de permissões.

`supabase/migrations/20261205_lead_history_authorship.sql:12` substitui somente a função da guarda existente: conserva o prefixo JSONB e preenche `by` com o nome do perfil atual, `actor_id` com `auth.uid()` e `date` com o relógio do banco em cada nova entrada autenticada. Compara a versão no servidor e rejeita tentativa de reescrever notas anteriores. Recusa aplicação sem a guarda anterior e não altera registros ao instalar/reaplicar. Nome de perfil não é verificação de identidade profissional; o ID vincula a conta. Operador administrativo confiável sem JWT conserva o caminho de manutenção/importação, testado com rollback.

**A migração está somente preparada no Git; não foi aplicada na homologação ou produção.** Requer validação real na homologação antes de cogitar aprovação específica em produção. O estado remoto anterior permanece; a checagem pública existente não atesta esta nova autoria. Não interpretar o sinal `history_guarded` como prova desta extensão.

Sete casos novos em `tests/security/history-authorship.test.js:50` passaram: dependência, reprodução anterior, metadados falsos/omitidos, preservação/CAS/formato, papéis/execução privada, RPC de proprietário/texto5000/carimbo de atendimento e reaplicação/manutenção. **56 testes SQL passaram na suíte completa**. Não somar a prova inicial separada (seis anteriores passaram e expectativa nova falhou). Lint saída0/72avisos. Frontend permanece no estado validado por130E2E/build/44unitários anteriores; não repetidos nesta alteração SQL.

O ensaio nativo Windows17.12 passou novamente com **dez migrações**, exportação criptografada, restauração, inventário lógico/ACL, idempotência, nove recusas privadas e dois grants indevidos detectados em rollback. Uma nova nota transitória após restaurar tentou falsificar metadados; ator/horário foram corrigidos e inventário permaneceu igual após rollback. Ambos os clusters pararam e não há PostgreSQL remanescente. Não é backup/restauração do Supabase real, nem valida Auth/Storage/SMTP gerenciados. Detalhes em RECUPERACAO_ISOLADA.md.

## Releituras do CRM — após `1332e19`

Dois testes reproduziram respostas de releitura posteriores à reatribuição substituindo uma anotação recém-salva na interface, ou mostrando uma falha antiga após essa gravação. `LeadsPage.jsx` agora identifica cada carregamento e o início/conclusão de gravações. Se houve gravação durante a consulta, busca novamente antes de aplicar a lista/prazos/equipe; carregamento superado não aplica dados, erro ou fim de loading. Limpeza invalida leituras ao desmontar. Timestamps não são truncados/comparados no cliente. Rascunhos, conflito de versões e permissões continuam preservados.

**130 testes de navegador passaram na suíte completa em4,8minutos**: quatro de teclado e quatro de releitura foram acrescentados aos122. Inclui duas consultas antigas recusadas, anotação/reatribuição mais recente, versão usada na anotação seguinte e fluxos de proprietário/local. Build aprovado, lint saída0/72avisos. Unitários44/SQL49 anteriores inalterados; nenhuma alteração remota. Check:publish mantém as13pendências anteriores, sem nova execução nesta mudança.

Próxima revisão de segurança: prova PostgreSQL isolada confirmou que a guarda atual preserva o histórico anterior, mas aceita nome/data/actor_id falsos em novas notas de contato por um usuário autorizado a editar aquele lead. Não demonstrou leitura ou edição alheia. Preparar migração aditiva para vincular novas autorias à identidade autenticada; não aplicar remotamente sem a aprovação aplicável. Prova local em audit-history-author-before.local (seis casos anteriores passaram, nova expectativa de autoria falhou).

## Teclado no CRM — após `72640f7`

Kanban e lista não ofereciam uma ação de teclado para abrir a ficha. Quatro testes falharam por ausência do botão antes da correção. O nome agora é um botão nativo com alvo de44px, foco Gold e Enter/Espaço; Escape devolve o foco. Ações rápidas continuam independentes. Quatro casos1280/390px passaram e capturas foram inspecionadas, sem alargamento do documento. Na primeira execução posterior a correção, as ações de teclado passaram, mas uma asserção de ausência de gravação classificava incorretamente a RPC pública de leitura como escrita; corrigida a asserção, quatro passaram. Sete casos de rascunho também passaram nessa revisão anterior. Build aprovado, lint0/73avisos. Não somar esta seleção aos122da última suíte completa.

Próxima falha já reproduzida: depois de reatribuir, uma releitura pendente apaga do cliente a anotação que foi salva mais tarde; se a resposta antiga falhar, apresenta erro mesmo após a gravação nova. Dois casos em `lead-refresh-integration.spec.js` falharam antes da correção, ainda pendente nesta etapa. Nenhum dado remoto foi alterado.

## Rascunhos do CRM — 05/12/2026, após `3cfa54e`

Sete regressões foram reproduzidas no navegador antes da correção: texto de A aparecia em B; resposta atrasada de A trocava B/reabria ficha fechada; nova anotação digitada durante envio era apagada; envio duplicado continuava disponível; conflito de A bloqueava B; e conclusão da perda de A fechava o motivo em edição de B. Todas falharam antes e passaram depois.

`src/pages/Admin/LeadsPage.jsx` mantém rascunhos e conflitos por ID, somente em memória. Gravações têm trava imediata por contato; outros contatos continuam operáveis. Respostas alteram somente a ficha ainda aberta daquele ID; o texto só é limpo se ainda corresponde ao enviado. Motivo de perda usa uma instância identificada e conserva edição posterior. Reatribuição incorpora a versão retornada antes da releitura. Recarregar remove rascunhos de contatos que deixaram de ser acessíveis. Histórico e comparação de versão do servidor foram preservados.

**122 testes de navegador passaram na suíte completa em4,6minutos**, incluindo os sete novos e o conflito entre duas abas. Build passou; lint saída0 com73avisos (um adicional de pureza React no timestamp do manipulador de anotação, acionado por clique/Enter). Os44unitários e49SQL anteriores não foram repetidos: módulos puros e banco não mudaram. Nenhuma migração, mensagem, sessão do usuário ou alteração remota. Os13gates de publicação permanecem; ensaio isolado não equivale a backend real.

### Leituras sem resposta — revisão após `bc1422d`

Reproduzido no navegador isolado: uma consulta de leads mantida sem resposta deixava o CRM carregando, sem erro persistente ou nova tentativa, mesmo após avançar o relógio de teste. A regressão falhou antes da correção. A revisão preservou branch `master`, dados e arquivos de configuração; não alterou migrações ou registros remotos.

`src/lib/readDeadline.js:12` limita consultas de leitura a15segundos por consulta e cancela seu transporte. O prazo cobre o thenable inteiro, incluindo espera pelo SDK e leitura do corpo. A corrida com o prazo também funciona se o transporte não concluir após cancelar. Resultado/erro original são preservados quando chegam antes; o timer é retirado ao terminar. Não foi aplicado a gravações, pois um timeout não permite afirmar se o servidor gravou.

Aplicado às consultas de painel, imóveis, CRM, visitas, comissões, aprovações, equipe, auditoria/exportações, edição de anúncio, responsáveis nas configurações e detalhes/prazos de proprietários. Configuração e status de captação conservam o prazo menor de10segundos (`src/lib/api.js:98`, `src/lib/ownerIntakeApi.js:14`). Login/renovação, uploads e chamadas de gravação não mudaram. O CRM só substitui lista/prazos depois de obter ambos (`src/pages/Admin/LeadsPage.jsx:105`); detalhes privados usam a proteção em `src/lib/ownerIntakeApi.js:45`.

Dez regressões novas passaram: oito telas administrativas recuperam consulta sem resposta; o CRM recupera resposta cujo corpo nunca termina; a ficha do proprietário apresenta erro e permite recarregar detalhes. Relógio controlado e HTTP interceptado, sem Supabase real. Testes verificam erro em vez de dados vazios/falso sucesso e ausência de gravações nessas tentativas. Três unitários novos cobrem conclusão, prazo com transporte que ignora cancelamento e falha original, incluindo limpeza de timers.

Consolidação atual: **44 unitários e115 testes de navegador aprovados**, suíte completa em4,4minutos. Build aprovado; lint saída0 com72avisos, sem avisos novos. `check:publish` foi reexecutado sem gravações e continua com13pendências. SQL49 e ensaio nativo anteriores não foram repetidos: contratos SQL, migrações e utilitário de recuperação não mudaram. Este ajuste não comprova disponibilidade do servidor nem remove gates de lançamento;15segundos é o prazo por consulta, não uma garantia do tempo total da página.

Atualização posterior de recuperação: criado e executado `npm run recovery:isolated`, partindo de `91c3cd0`, sem alterar aplicação ou migrações. Banco nativo17.12 com nove migrações, exportação/criptografia/restauração de fixtures, duas requisições observadas aguardando a mesma trava, um lead/aviso e recusas após recuperar passaram. Lint saída0/72 avisos, sem novos avisos do utilitário. Nenhum PostgreSQL ficou em execução. Não houve backup real; detalhes em [RECUPERACAO_ISOLADA.md](RECUPERACAO_ISOLADA.md). Suítes já aprovadas e build não foram repetidos, pois só o ensaio local/documentação/comando npm mudaram.

| Achado reproduzido antes da correção | Correção e referência |
| --- | --- |
| Resposta antiga de imóveis substituía o filtro atual; erro 403 antigo substituía uma consulta posterior bem-sucedida. | Carregamentos validam versão, filtro, identidade e escopo; limpeza invalida respostas anteriores. Ações concluídas recarregam o filtro atual. `src/pages/Admin/PropertiesPage.jsx:36` e `:99`. |
| Resposta iniciada como administrador reaparecia após mudar para corretor, em imóveis e comissões. | O limite de acesso remonta a árvore privada ao mudar identidade, origem local/remota ou papel. Renovar a mesma conta/papel preserva formulários. `src/components/Admin/AdminRoute.jsx:68`. |
| Concluir/cancelar visita permanecia disponível durante a gravação. Dois testes demonstraram os botões habilitados. | Trava imediata por ID e botões desabilitados até a resposta. Outras visitas permanecem operáveis. Falha conserva status e libera nova tentativa. `src/pages/Admin/VisitsPage.jsx:126`, `:231` e `:239`. |
| Configuração recusava chave privilegiada apenas em `VITE_SUPABASE_ANON_KEY`; credenciais em outros campos públicos eram aceitas. | Guarda também recusa nomes reservados a credenciais, chaves secretas reconhecíveis, JWT com papel privado, PEM privado e URLs com credenciais/conexões de servidor. Erro sem o valor recusado. `.env.example` esclarece que `VITE_*` é público. `src/lib/config.js:27`. |

A resposta administrativa atrasada era dado obtido sob acesso anterior e reapresentado pelo cliente. Não foi demonstrado novo acesso indevido no servidor. RLS e histórico foram preservados. A guarda de configuração cobre formatos conhecidos, sem promessa de detectar qualquer segredo arbitrário.

## Revisão de UI após `62504e3`

Aplicadas as skills `frontend-design` e `ui-design-references`, mantendo Navy/Gold/neutros, tipografia e estrutura. Revisão isolada de início, contato, login, visitas, imóveis e CRM em 1280px e 390px: doze capturas e medições, sem alargamento do documento. A tabela de imóveis em 1280px mantém as ações visíveis; o cadastro no login está legível. No celular, tabelas/funil mantêm rolagem interna. HTTP foi interceptado e recursos externos bloqueados; isso não comprova a aparência final da hospedagem/serviços reais. Capturas e roteiro local em `tmp.local`, sem dados de clientes.

Foram corrigidos dois pontos na agenda: ações de concluir/cancelar aumentadas de 28×28 para **44×44px**, com confirmação de medidas e inspeção da captura posterior; link de confirmação WhatsApp retirado de visitas realizadas/canceladas (`src/pages/Admin/VisitsPage.jsx:218`). Os dois testes de visita foram fortalecidos e falharam antes dessa correção; agora também verificam que falha mantém a confirmação da visita agendada e que registros encerrados não a oferecem após recarga. Nenhum link WhatsApp foi aberto nem mensagem enviada.

O modal compartilhado fechava ao clicar no padding interno e ao arrastar do conteúdo para o fundo, perdendo o rascunho da comissão. Dois testes reproduziram as falhas. `src/components/Modal.jsx:4` e `:30` agora conferem limites e início do gesto: somente um clique iniciado no fundo externo fecha por ponteiro. Padding/arraste mantêm o texto; Escape, clique externo e retorno do foco continuam funcionando. Não houve gravação de comissão nesses testes.

Como o modal é compartilhado, a suíte inteira foi repetida após a alteração: **105 casos aprovados em 4,2 minutos**, incluindo os dois novos casos e as verificações existentes de teclado/acessibilidade. Build final aprovado; lint saída0/72 avisos. Unitários41, SQL49, audit0 e pendências13 conservam seus escopos descritos abaixo, sem repetições desnecessárias.

A captura inicial com recursos externos bloqueados também mostrou a imagem decorativa da capa quebrada. `src/pages/HomePage/HeroSection.jsx:8` e `:26` agora retiram somente essa imagem após falha, conservando o fundo e a busca. Conferência isolada em1280/390px confirmou o fallback e, em seguida, uma imagem PNG fictícia válida continuou renderizada. Não se inferiu indisponibilidade do Unsplash real. Após esse último ajuste, quatro casos existentes de demonstração (proprietário, configuração de prazo/responsável, busca móvel/favoritos e galeria/Escape/foco) passaram em46segundos. Build/lint novamente aprovados; essa seleção não aumenta os105casos nem equivale a outra execução completa.

## Testes executados

| Verificação | Resultado e escopo |
| --- | --- |
| Consultas administrativas | Quatro regressões aprovadas: respostas fora de ordem, erro antigo e mudança de papel em imóveis/comissões. Falhas anteriores em logs locais ignorados. |
| Status de visitas | Duas regressões aprovadas: bloqueio por registro, outra visita operável, falha/nova tentativa e recarga. Ambas falhavam antes. |
| `npm run test:e2e` | **139 aprovados em 4,8 minutos** na rodada final, suíte completa em1280px, cenários móveis, modo local, produção sem backend, HTTP interceptado e acessibilidade. Inclui dois casos de agenda e dois de rascunho do perfil acrescentados aos135; não somar execuções de rodadas. |
| `npm run test:unit` | **45 aprovados**, sem falhas ou skips; inclui três casos de leitura, três novos de configuração e nove de backup/transporte/ACL. |
| Builds negativos com Vite real | Três configurações fictícias recusadas antes de gerar arquivos; nenhum valor fictício apareceu no stderr. |
| `npm run lint` | Saída0, **71 avisos** de manutenção, sem erros. Não declarar lint sem avisos. |
| `npm run build` | Aprovado após correções da aplicação e novamente após ampliar a guarda de configuração. Assets da aplicação iguais na segunda execução. |
| `npm audit --json` | Zero vulnerabilidades reportadas pelo registro consultado, incluindo desenvolvimento. Não comprova segurança absoluta. |
| `npm run check:publish` | Saída1, **13 pendências**, nenhuma gravação. |

A suíte PostgreSQL/PGlite atual passou56casos na extensão de autoria acima. O navegador intercepta o backend e recusa acessos não previstos ao Supabase real. Não é nova validação real de Auth, Storage, SMTP ou duas contas. Evidências reais anteriores: [AUDITORIA_HOMOLOGACAO_20261204.md](AUDITORIA_HOMOLOGACAO_20261204.md).

## Pendências e próximos passos

As 13 pendências automáticas são: domínio HTTPS; três opções de frontend desligadas em produção; confirmação de e-mail; conservação de dados; negação explícita em três tabelas privadas; projeção pública; RPC protegida de contatos; robots e sitemap. Esquemas novos testados em homologação continuam sem aprovação para produção. HTTP vazio não é prova de acesso privado negado.

Continuam necessários backup/restauração de banco e Storage, cópia externa e rotina operacional; SMTP/remetente; proteção contra abuso e monitoramento; conservação, consulta CRECISP e hospedagem comercial/HTTPS/callbacks. Backup foi preparado sem credenciais e sem exportar dados: [BACKUP_HOMOLOGACAO.md](BACKUP_HOMOLOGACAO.md). Não abrir janela de senha enquanto o usuário estiver ausente.

Seguir [PLANO_ATIVACAO_PRODUCAO.md](PLANO_ATIVACAO_PRODUCAO.md). Comissão, uso de fotos e publicação mantêm as revisões exigidas. Nenhuma mensagem a clientes, compra, migração de produção ou deploy nesta rodada. A prévia não está liberada para operação comercial.
