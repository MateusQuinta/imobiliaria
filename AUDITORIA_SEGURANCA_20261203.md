# Auditoria de segurança e operação — 03/12/2026

## Conclusão atual

**Publicação ainda não liberada.** Foram corrigidos problemas confirmados e exercitados fluxos reais no projeto separado. Isso não é garantia de segurança absoluta, pentest exaustivo, aprovação profissional ou autorização para implantar. O catálogo, o CRM e os dados operacionais existentes foram preservados.

Revisão iniciada em `master`, commit `723ed5f`, com duas alterações de testes ainda locais. A base de implementação anterior desta mesma auditoria está nesse commit; a referência original `3375aeb` do pedido é histórica. Não houve reset de histórico ou troca para cópia alternativa.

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

## Testes automatizados desta revisão

Suíte consolidada final: **81 testes de navegador aprovados em 3,1 minutos** (`audit-browser-release.log`). A primeira execução desta mudança teve 80 aprovados e um teste novo com espera insuficiente para as tentativas automáticas de resposta 503 da SDK. A espera foi alinhada ao timeout de oito segundos do hook e a suíte inteira foi repetida e aprovada, sem alterar o comportamento da aplicação para esse caso. Logs locais são ignorados pelo Git.

- `npm run test:e2e`: 81 aprovados na execução final, sem backend real nessa suíte.
- `npm run test:unit`: 14 aprovados.
- `npm run test:security`: 37 aprovados em PostgreSQL isolado/PGlite, incluindo base vazia, RLS, Storage, perfis, idempotência/rollback, atribuição, autorizações, identidade e projeção pública. Auth/Storage de teste não são serviços reais.
- `npm run lint`: saída 0, com 74 avisos existentes. Não alegar lint sem avisos.
- `npm run build`: aprovado.
- `npm audit`: zero vulnerabilidades conhecidas reportadas para a árvore atual de 186 dependências. Isso não detecta falhas de lógica ou configurações do provedor.
- Varredura delimitada de padrões de chaves secretas/chaves privadas em código/saída: nenhuma correspondência de segredo real; somente `.env.example` versionado. Não equivale a auditoria completa de todos os segredos históricos.
- `npm run check:publish`: **falhou, 10 alertas**, sem alterar dados. Domínio/robots/sitemap, confirmação de e-mail, conservação, três verificações da nova projeção pública e dois requisitos legados de CNPJ/endereço. Estes dois últimos não são uma conclusão de obrigação jurídica para a pessoa física sem escritório; o verificador ainda precisa representar o enquadramento revisado. Não inventar dados para passar.

A suíte de navegador cobre demo, preview sem backend e contratos HTTP interceptados, com bloqueio a escrita em backends reais, exceções JS, acessibilidade automatizada, formulários, catálogo/favoritos, painel, uploads e falhas. O viewport padrão é 1280×800 e há casos de celular/teclado. Acessibilidade automática não substitui teste assistivo completo. Não afirmar homologação de hospedagem/CSP/rotas públicas definitivas com base no Vite local.

## Bloqueios e riscos restantes antes do lançamento

1. **Produção:** aprovação específica para as migrações de captação, identidade e catálogo, seguidas de aplicação controlada e validação real. Reaplicar o CRM antigo depois delas recria políticas/guarda antigas: manter ordem e não executar scripts históricos avulsos. Habilitar `VITE_PUBLIC_CATALOG_VIEW_ENABLED=true` somente com a migração instalada; o modo de compatibilidade anterior continua até a aprovação, mas o verificador bloqueia seu lançamento. Não há fallback da projeção para a tabela após falha.
2. **Contas:** titular concluir recuperação/login na homologação; conferir segregação com duas contas reais distintas e arquivos privados pelo corretor. Testes isolados cobrem outro responsável, mas não contar como sessão de outra pessoa no serviço.
3. **E-mail:** SMTP próprio, destinatários externos e confirmação obrigatória ainda não prontos. Serviço padrão entregou mensagens autorizadas, mas não é capacidade de envio operacional. Validar entrega com remetente/domínio definitivo e destinatário autorizado; nunca enviar testes a clientes.
4. **Abuso:** captação estruturada tem validação/cota por contato/reenvio, mas alternar telefones pode contornar a cota. O formulário genérico ainda insere diretamente em leads (`src/lib/api.js:26`), com limites de tamanho no banco, sem limite robusto por origem ou idempotência. Definir proteção no servidor/gateway, monitoramento e quotas antes de expor amplamente; honeypot sozinho não resolve. Não foi feito teste destrutivo de carga nos serviços.
5. **Arquivos:** privado/público e limites individuais existentes foram verificados; limpeza automática de uploads abandonados e arquivos sem referência, limites totais e restauração não estão resolvidos integralmente. Não excluir fotos legadas/compartilhadas por suposição.
6. **Recuperação operacional:** confirmar backups, armazenamento das cópias, acesso restrito e ensaio real de restauração em ambiente separado. Não contar existência de tabelas ou exportação CSV do painel como backup completo de Auth/Storage.
7. **Divulgação/privacidade:** VivaBelle permanece prévia enquanto o responsável consulta CRECISP sobre uso da marca por pessoa física. Nome profissional/CRECI e contatos foram informados; não há CNPJ nem escritório. Revisar textos legais, finalidade/conservação e tratamento de solicitações com a responsável. Não publicar identificador fiscal pessoal.
8. **Hospedagem/domínio:** escolher plano que permita uso comercial, domínio HTTPS, DNS, Auth callbacks exatos, VITE_SITE_URL, SEO, headers/CSP e rotas SPA no ambiente final. Nenhum serviço pago comprado ou deploy realizado. Domínio pode ser a última compra, mas há trabalho operacional além dele.

## Skills e fontes

As ferramentas dos reels foram verificadas em `REVISAO_FERRAMENTAS.md`, com origem/commits/limites de compatibilidade; nenhum nome ausente foi adivinhado. Skills instaladas anteriormente não equivalem a plugins de Claude Code ou garantia de segurança. Não foram executados binários desconhecidos para esta auditoria. Testes de navegador existentes foram executados localmente; inspeção do navegador conectado foi feita pela ferramenta de controle disponível.

Referência oficial do provedor: [limites do SMTP padrão](https://supabase.com/docs/guides/auth/auth-smtp). A entrega observada não elimina esses limites.
