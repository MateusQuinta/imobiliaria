> Atualização após senha: veja [AUDITORIA_HOMOLOGACAO_20261204.md](AUDITORIA_HOMOLOGACAO_20261204.md). Login, RPC remota, papéis, arquivos e saída concluídos na homologação. Conta admin/active, seis leads, dois avisos, zero imóveis ativos; documentos fictícios desvinculados e preservados. As etapas e contagens anteriores abaixo são históricas. Produção e deploy continuam sem autorização específica.

# Auditoria de segurança e operação — 03/12/2026

## Conclusão atual

**Publicação ainda não liberada.** Foram corrigidos problemas confirmados e exercitados fluxos reais no projeto separado. Isso não é garantia de segurança absoluta, pentest exaustivo, aprovação profissional ou autorização para implantar. O catálogo, o CRM e os dados operacionais existentes foram preservados.

Revisão iniciada em `master`, commit `723ed5f`, com duas alterações de testes ainda locais. A base de implementação anterior desta mesma auditoria está nesse commit; a referência original `3375aeb` do pedido é histórica. Não houve reset de histórico ou troca para cópia alternativa.

## Continuação mais recente — cadastro de pessoa física

Revisão partiu de `master` em `a251a19`, sem alterações locais. O endpoint público confirmou o CRECI informado `339376-F/SP`, CNPJ vazio e endereço de atendimento vazio. Foram somente consultas de leitura; não foi utilizado identificador fiscal pessoal, alterada a produção ou retomado o navegador entregue à titular.

- `src/lib/agencyValidation.js:17` separa campos técnicos obrigatórios dos opcionais. Para a identificação F informada, não exige CNPJ nem escritório. Para J, mantém CNPJ obrigatório. Se CNPJ/endereço forem preenchidos, são conferidos; o formato do CNPJ aceita também letras nas primeiras 12 posições e números nas duas últimas.
- `src/pages/Admin/AgencySettingsPage.jsx:13` identifica CRECI do responsável/empresa e campos opcionais. O painel recusa identificador pessoal digitado por engano em CNPJ antes de enviar e mantém os campos. Essa é uma validação da interface, não uma restrição nova para gravações administrativas diretas na API.
- `scripts/check-publish.mjs:36` usa a checagem ajustada e apresenta revisão manual de divulgação/privacidade separadamente. Interpretar F/J ou conferir formato **não equivale a consultar o cadastro, conferir dígitos verificadores ou aprovar registro/marca**. Um resultado técnico positivo não libera divulgação ou deploy automaticamente.

Resultados: **22 unitários aprovados**, quatro testes de navegador direcionados aprovados (duas regressões existentes e dois novos casos de PF/CNPJ), build aprovado e lint saída 0 com 74 avisos. Os demais casos da última suíte completa de 86 não foram repetidos por esta alteração restrita a configurações/verificador. A suíte possui agora 88 casos cobertos: 86 anteriores e dois novos, com os casos afetados repetidos. SQL/permissões não mudou; os 45 testes anteriores permanecem como evidência da revisão de banco, sem nova execução nesta etapa.

`check:publish` continua **bloqueado por 11 alertas**, todos conferidos no resultado da execução de leitura atual. A redução de 13 para 11 corrige exigências técnicas indevidas de CNPJ/endereço para o cadastro informado; não representa conclusão da consulta profissional ou da privacidade.

O [manual do CRECISP](https://www.crecisp.gov.br/Media/Requerimentos/MANUAL%20DE%20DIVULGA%C3%87%C3%83O-REV00-20230721041255.pdf) diferencia F/J e restringe nome fantasia para autônomos, com condições próprias para empresário. A decisão já tomada pelo usuário permanece: VivaBelle somente na prévia enquanto consulta o Conselho. A [Receita Federal](https://www.gov.br/receitafederal/pt-br/acesso-a-informacao/acoes-e-programas/programas-e-atividades/cnpj-alfanumerico) passou a adotar o formato alfanumérico; o código confere somente sua estrutura, sem afirmar validade de inscrição. Consulta preparada em [CONSULTA_CRECISP_RASCUNHO.md](CONSULTA_CRECISP_RASCUNHO.md), **não enviada**.

A próxima validação real continua dependendo da titular concluir a definição da senha e devolver o controle do navegador. A nova RPC de contatos ainda não foi migrada remotamente; SMTP, contas distintas, backups/restore e aprovação específica de mudanças de produção permanecem pendentes. Nenhum teste local foi apresentado como prova dessas etapas externas.

## Continuação — proteção dos formulários públicos

Foi preparada `supabase/migrations/20261203_public_lead_intake.sql`, **ainda não aplicada em nenhum banco remoto**. A revisão desta continuação partiu de `master` em `e70cc4f`, árvore limpa. O navegador conectado permanece entregue à titular para definir a senha; nenhum acesso ao navegador ou alteração remota foi realizado durante esse handoff. Os navegadores automatizados abaixo são processos isolados de testes locais.

- `src/lib/api.js:25`: contato e interesse passam pela RPC somente com `VITE_PUBLIC_LEAD_RPC_ENABLED=true`; falha/recibo inválido não usa INSERT antigo como substituição. No modo anterior à migração, o payload continua compatível e não envia a coluna inexistente website.
- `src/lib/publicLead.js:23`: chave de reenvio normalizada, guardando apenas hash/chave/prazo na sessão, com fallback em memória se o navegador bloquear esse armazenamento. Validade de 24 horas; “Enviar outra mensagem” reinicia a chave para permitir nova solicitação igual intencionalmente.
- `supabase/migrations/20261203_public_lead_intake.sql:39`: RPC com validação de tipos/tamanho/formato no servidor, lista fechada de campos, honeypot, recibo sem ID privado do lead e trava transacional da chave. Campos de papel/responsável/status/histórico não são aceitos na entrada.
- Interesse só aceita imóvel publicado; título e responsável vêm do servidor, sem confiar na identificação enviada pelo cliente. Um recibo já existente continua recuperável se o anúncio sair do catálogo depois.
- Cota privada de seis novas solicitações por telefone normalizado por hora, configurável no banco entre 1 e 60. Reenvio idêntico não consome cota; chave reutilizada com outros dados é recusada. Falha intermediária reverte lead/recibo/cota juntos. Isso reduz gravações abusivas, **não impede rotação de telefones nem representa proteção completa contra DoS**.
- INSERT direto foi revogado para anon/authenticated em leads e nas duas tabelas históricas; políticas restritivas também impedem contorno por uma política permissiva legada. Registros antigos, leitura/edição do CRM e RPC de proprietários foram preservados nos testes da pilha atual.
- A opção permanece desligada nos ambientes remotos até migrar e validar o mesmo projeto. A migração fecha o caminho usado pelo frontend anterior: coordenar banco/frontend em manutenção, conforme [plano de ativação](PLANO_ATIVACAO_PRODUCAO.md). Produção segue sem qualquer migração nova desta auditoria.

Resultados desta continuação: **18 unitários e 45 testes de permissões aprovados**, build aprovado e lint saída 0 com 74 avisos. Sem mudança de dependências desde a auditoria com zero vulnerabilidades conhecidas. A suíte completa final de navegador passou nos **86 casos em 3,2 minutos** (`audit-public-lead-browser-final.log`), incluindo contrato RPC, resposta perdida, nova solicitação, quota/recibo inválido, interesse e compatibilidade anterior à migração.

A primeira rodada de navegador desta continuação teve 85 aprovados e uma falha no novo teste de compatibilidade: o helper esperava o botão de consentimento Analytics, mas esse servidor deliberadamente não configura Analytics. O teste passou a preencher o contato sem esperar um controle que não deve existir; nenhuma mudança da aplicação foi feita para contornar essa falha de fixture. A suíte completa foi repetida e aprovada com 86 casos.

`check:publish` agora bloqueia por **13 alertas**, em consulta de leitura: os dez anteriores, nova opção/RPC de contatos e exigência de habilitar a captação estruturada do pedido. Esses dois requisitos foram corrigidos na continuação mais recente acima; a contagem de 13 é histórica. O cenário novo de banco/HTTP é **isolado**, não validação remota desta migração. Permanece necessário homologá-la de verdade depois que a titular devolver o controle do navegador.

## Achados confirmados e tratamento

| Prioridade | Evidência e impacto | Mudança / situação |
| --- | --- | --- |
| P1: campos internos no catálogo | `src/hooks/usePublicProperties.js:16` consultava a tabela inteira; RLS anterior em `supabase/migrations/20261201_existing_project_crm.sql:266` abria todas as colunas dos imóveis ativos. Teste isolado reproduziu leitura de número/complemento/CEP. Na produção, consulta com limit=0 confirmou que essas colunas eram selecionáveis, sem ler seus valores. | `supabase/migrations/20261203_public_catalog.sql:7` cria projeção explícita e restringe a tabela completa a administrador/responsável. Política restritiva impede reabertura por política permissiva legada. `src/lib/publicCatalog.js:3` e o hook usam a projeção quando habilitada; falha não tenta a tabela privada. A agenda do corretor usa a projeção pública. Aplicada e validada **somente na homologação**. |
| P1: atribuição profissional forjada | A guarda antiga preservava o responsável, mas não impedia corretor de enviar outro nome/CRECI no anúncio. Reproduzido em `tests/security/crm.test.js:277`. | `supabase/migrations/20261203_property_identity_guard.sql:24` deriva os dois campos do perfil responsável para escritas de corretor; moderação/identidade do proprietário preservadas. Testes isolados e SQL real passaram. Não confere a validade do registro. Aplicada **somente na homologação**. |
| P2: URLs de mídia sem protocolo seguro | Links recebidos do banco não eram normalizados e o formulário aceitava URLs que não eram HTTPS; não foi demonstrada execução arbitrária de JavaScript. | `src/lib/agency.js:15`, `src/lib/propertiesStorage.js:46` e `src/pages/Admin/PropertyFormPage.jsx:225` descartam protocolos inseguros e URLs com usuário/senha. Erro preserva formulário; URLs HTTPS legítimas continuam funcionando. |
| Proteção XSS verificada | Título/descrição do anúncio e mensagem/histórico do CRM receberam payload HTML fictício com onerror. | Dois testes de navegador conferem texto literal, ausência de atributo executável e ausência de execução. Escopo limitado a esses pontos; não é prova de ausência universal de XSS. |

A projeção mantém **rua, bairro e cidade** públicos, conforme a interface atual. O campo de rua é texto livre: a projeção não remove um número que alguém escreva dentro dele. Fotos, descrição e anexos públicos precisam de revisão humana antes da publicação. Número, complemento e CEP separados, creator/updater e vínculo de captação não fazem parte da projeção.

## Verificações reais

Projeto de homologação: `gbdhtzofzycpfqbaokdy`. Produção: `kgmbdsamqczrkcphopbd`. Não foram copiados dados privados entre projetos.

- Formulário anônimo → recibo → CRM → responsável/prazo → rascunho → atendimento/lembrete cancelado; reenvio resultou exatamente em um lead, um registro estruturado e um aviso. Falha de gravação preservou campos e não mostrou confirmação. Evidências e limites em `supabase/staging/VALIDACAO_20261203.md`.
- Uma conta autorizada alternou entre pendente, admin, corretor responsável e suspenso; acesso e restrições reais conferidos, conta restaurada admin/active. Isso não equivale a duas pessoas autenticadas em paralelo.
- Publicação sem autorizações recusada em SQL real. Evidências fictícias de anúncio/fotos foram registradas separadamente e revogadas; nenhum anúncio/comissão foi gerado automaticamente.
- Concorrência real: duas conexões PostgreSQL distintas disputaram revogação e publicação. A publicação aguardou 19,811688 segundos e foi recusada por falta de autorização após a revogação. Não foi disputa entre duas contas de navegador.
- Nova guarda de identidade: inserção e alteração forjadas corrigidas pelo servidor; transação revertida.
- Catálogo: fixture transitória publicada não expôs campos privados; consulta da tabela foi recusada para anon e permitida para administrador. Transação revertida. API pública: catálogo HTTP 200; tabela completa HTTP 401; complemento inexistente na projeção HTTP 400.
- Após habilitar a projeção e recarregar a configuração local, o navegador real manteve o CRM funcional e o catálogo público carregou vazio, sem erro, coerente com os zero anúncios da homologação.
- Estado final da homologação conferido: zero imóveis/comissões, um lead fictício/aviso, autorizações falsas e conta admin/active. Fixture de atendimento preservada para revisão, sem mensagens ou pagamentos.
- Convite e recuperação chegaram ao Gmail comercial autorizado. O link de recuperação abriu Nova senha em 5175; definição de senha e login por senha da homologação ainda dependem da titular. Não foi digitada senha pelo agente.
- Rodadas anteriores de produção: login/saída, rascunho com foto, CRM, visita e comissão fictícios passaram e foram limpos com autorização. Documentos PNG fictícios privados foram lidos pelo titular; expiração e acesso público negado conferidos. Esses arquivos foram removidos com confirmação. Não representam aprovação de CRECI nem teste de arquivos na nova homologação.
- Auditoria de produção desta rodada foi somente leitura: sete tabelas centrais com RLS, bucket documental privado, um anúncio ativo original, owner_intake ausente e guarda nova de identidade ausente. Nenhuma migração ou deploy novo ali.

## Rodada anterior — testes automatizados de identidade e catálogo

Suíte consolidada final: **81 testes de navegador aprovados em 3,1 minutos** (`audit-browser-release.log`). A primeira execução desta mudança teve 80 aprovados e um teste novo com espera insuficiente para as tentativas automáticas de resposta 503 da SDK. A espera foi alinhada ao timeout de oito segundos do hook e a suíte inteira foi repetida e aprovada, sem alterar o comportamento da aplicação para esse caso. Logs locais são ignorados pelo Git.

- `npm run test:e2e`: 81 aprovados na execução final, sem backend real nessa suíte.
- `npm run test:unit`: 14 aprovados.
- `npm run test:security`: 37 aprovados em PostgreSQL isolado/PGlite, incluindo base vazia, RLS, Storage, perfis, idempotência/rollback, atribuição, autorizações, identidade e projeção pública. Auth/Storage de teste não são serviços reais.
- `npm run lint`: saída 0, com 74 avisos existentes. Não alegar lint sem avisos.
- `npm run build`: aprovado.
- `npm audit`: zero vulnerabilidades conhecidas reportadas para a árvore atual de 186 dependências. Isso não detecta falhas de lógica ou configurações do provedor.
- Varredura delimitada de padrões de chaves secretas/chaves privadas em código/saída: nenhuma correspondência de segredo real; somente `.env.example` versionado. Não equivale a auditoria completa de todos os segredos históricos.
- `npm run check:publish`: **falhou, 10 alertas**, sem alterar dados. Domínio/robots/sitemap, confirmação de e-mail, conservação, três verificações da nova projeção pública e dois requisitos legados de CNPJ/endereço. Os dois requisitos legados foram corrigidos na continuação mais recente; esta contagem é histórica. Não inventar dados para passar.

A suíte de navegador cobre demo, preview sem backend e contratos HTTP interceptados, com bloqueio a escrita em backends reais, exceções JS, acessibilidade automatizada, formulários, catálogo/favoritos, painel, uploads e falhas. O viewport padrão é 1280×800 e há casos de celular/teclado. Acessibilidade automática não substitui teste assistivo completo. Não afirmar homologação de hospedagem/CSP/rotas públicas definitivas com base no Vite local.

## Bloqueios e riscos restantes antes do lançamento

1. **Produção:** aprovação específica para as migrações de captação, identidade, catálogo e contatos públicos, seguidas de aplicação controlada e validação real. Reaplicar o CRM antigo depois delas recria políticas/guarda antigas: manter ordem e não executar scripts históricos avulsos. Habilitar `VITE_PUBLIC_CATALOG_VIEW_ENABLED=true` somente com a migração instalada; o modo de compatibilidade anterior continua até a aprovação, mas o verificador bloqueia seu lançamento. Não há fallback da projeção para a tabela após falha.
2. **Contas e nova RPC:** homologar a nova migração pública de contatos; titular concluir recuperação/login na homologação; conferir segregação com duas contas reais distintas e arquivos privados pelo corretor. Testes isolados cobrem outro responsável, mas não contar como sessão de outra pessoa no serviço.
3. **E-mail:** SMTP próprio, destinatários externos e confirmação obrigatória ainda não prontos. Serviço padrão entregou mensagens autorizadas, mas não é capacidade de envio operacional. Validar entrega com remetente/domínio definitivo e destinatário autorizado; nunca enviar testes a clientes.
4. **Abuso:** a continuação acima preparou validação/cota/idempotência também para contatos/interesses e fechamento de INSERT direto, mas essa migração ainda não foi aplicada remotamente. A produção continua no caminho antigo até aprovação. Alternar telefones contorna cotas por contato; definir proteção no servidor/gateway, monitoramento e quotas antes de expor amplamente. Honeypot sozinho não resolve. Não foi feito teste destrutivo de carga nos serviços.
5. **Arquivos:** privado/público e limites individuais existentes foram verificados; limpeza automática de uploads abandonados e arquivos sem referência, limites totais e restauração não estão resolvidos integralmente. Não excluir fotos legadas/compartilhadas por suposição.
6. **Recuperação operacional:** confirmar backups, armazenamento das cópias, acesso restrito e ensaio real de restauração em ambiente separado. Não contar existência de tabelas ou exportação CSV do painel como backup completo de Auth/Storage.
7. **Divulgação/privacidade:** VivaBelle permanece prévia enquanto o responsável consulta CRECISP sobre uso da marca por pessoa física. Nome profissional/CRECI e contatos foram informados; não há CNPJ nem escritório. Revisar textos legais, finalidade/conservação e tratamento de solicitações com a responsável. Não publicar identificador fiscal pessoal.
8. **Hospedagem/domínio:** escolher plano que permita uso comercial, domínio HTTPS, DNS, Auth callbacks exatos, VITE_SITE_URL, SEO, headers/CSP e rotas SPA no ambiente final. Nenhum serviço pago comprado ou deploy realizado. Domínio pode ser a última compra, mas há trabalho operacional além dele.

## Skills e fontes

As ferramentas dos reels foram verificadas em `REVISAO_FERRAMENTAS.md`, com origem/commits/limites de compatibilidade; nenhum nome ausente foi adivinhado. Skills instaladas anteriormente não equivalem a plugins de Claude Code ou garantia de segurança. Não foram executados binários desconhecidos para esta auditoria. Testes de navegador existentes foram executados localmente; inspeção do navegador conectado foi feita pela ferramenta de controle disponível.

Referência oficial do provedor: [limites do SMTP padrão](https://supabase.com/docs/guides/auth/auth-smtp). A entrega observada não elimina esses limites.
