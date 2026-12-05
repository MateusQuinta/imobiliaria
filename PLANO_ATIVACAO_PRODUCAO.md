# Plano de ativação e recuperação — VivaBelle

## Estado e limites

Roteiro preparado em 03/12/2026 e atualizado após a rodada de senha. **Não executado em produção.** Não constitui aprovação de migração, compra, contratação, acesso adicional ou deploy. Duas contas distintas, com acesso autorizado na homologação, concluíram login por senha, isolamento e conflito de edição no navegador real após definição manual da senha. Ambas as sessões foram encerradas. A etapa seguinte de backup aguarda retorno do acesso manual ao dashboard Supabase; não é novo login do site. Evidências em [AUDITORIA_HOMOLOGACAO_20261204.md](AUDITORIA_HOMOLOGACAO_20261204.md).

Origem de homologação: `gbdhtzofzycpfqbaokdy`, porta 5175. Produção existente: `kgmbdsamqczrkcphopbd`. Conferir nome e referência antes de cada operação. Nunca executar `empty-project-base.sql` no projeto existente.

## Antes de aprovar a mudança de produção

1. Acesso de duas contas distintas **concluído em homologação**: administração6leads/corretor1, recarga, conflito com texto preservado, revisão e histórico persistente; rotas privadas e logout conferidos. Isso complementa a rodada anterior com papéis alternados. Usar somente registros e destinatários fictícios autorizados nas verificações posteriores; não repetir sem mudança/falha/preocupação nova.
2. Revisar as evidências da pilha já aplicada em homologação: contato/interesse, reenvio/falha, CRM, captação de proprietários após fechar INSERT direto, ACL das RPCs internas e listagem de fotos. `20261203_public_lead_intake.sql`, `20261204_private_crm_rpc.sql` e `20261204_photo_listing.sql` passaram no serviço real. Não repetir sem alteração, falha ou preocupação nova.
3. Conferir identidade pública com a responsável, conservação de dados e uso da marca com CRECISP. O verificador agora aceita o cadastro F sem CNPJ/escritório, mas não aprova registro profissional, marca ou enquadramento. A consulta está pronta em `CONSULTA_CRECISP_RASCUNHO.md`, ainda não enviada. Não inventar dados.
4. Definir proteção contra abuso no gateway/servidor, monitoramento e limites operacionais. Cota por telefone e honeypot reduzem abuso, mas não impedem alguém de alternar telefones nem substituem proteção contra volume de tráfego.
5. Preparar SMTP de operação, confirmação obrigatória e remetente/destinatário autorizado. Revisar política de senhas/reautenticação, proteção contra senhas vazadas (painel indica Pro ou superior) e abuso de Auth, testando compatibilidade com recuperação. Não ativar CAPTCHA sem integração/chaves próprias nem confundir sua proteção com as RPCs públicas. Validar entrega e recuperação depois da mudança. Não enviar mensagens a clientes para testar.
6. Preparar backup e comprovar restauração, conforme a próxima seção. Só então apresentar os arquivos finais, efeitos e plano de ativação para **aprovação específica** da responsável.

## Backup e restauração a comprovar

Ensaio técnico local concluído em05/12: [RECUPERACAO_ISOLADA.md](RECUPERACAO_ISOLADA.md). PostgreSQL17.12 nativo, duas instâncias, fixtures exportadas/criptografadas/restauradas, esquema/dados/permissões comparados e recusas conferidas após recuperar. Não usa Auth/Storage reais, não recupera a base operacional e não libera este gate. Papéis/schemas gerenciados do destino real precisam de revisão; não copiar diretamente os papéis da fixture para Supabase.

Atualização de preparação: clientes PostgreSQL17.12 e 7-Zip26.06 portáteis foram verificados no diretório ignorado do discoD; continuam fora do PATH. CA/TLS, criptografia, DACL e transporte da janela nativa foram testados sem credenciais reais. Nenhum banco ou arquivo Storage foi exportado/restaurado. Procedimento e limites em [BACKUP_HOMOLOGACAO.md](BACKUP_HOMOLOGACAO.md); não abrir a janela manual durante a ausência do usuário.

O painel real da homologação confirmou que Free não inclui backups. Esse plano precisa de uma estratégia própria de exportação e cópia externa; o provedor oferece backups diários nos planos pagos indicados na sua [documentação de backups](https://supabase.com/docs/guides/platform/backups). O backup do banco não contém os arquivos de fotos/documentos: copiar e testar o Storage separadamente. Exportação CSV de contatos/comissões não é backup da operação.

Seguir o procedimento oficial de [backup e restauração](https://supabase.com/docs/guides/platform/migrating-within-supabase/backup-restore), incluindo dados, papéis e personalizações necessárias. Um `db dump` padrão isolado não comprova cópia dos dados, papéis, Auth ou Storage; conferir os limites da [referência da CLI](https://supabase.com/docs/reference/cli/introduction). Não executar comandos de restauração com destino presumido.

### Conferência documental de 04/12/2026 — ainda sem execução

O [guia oficial](https://supabase.com/docs/guides/platform/migrating-within-supabase/backup-restore) separa papéis, estrutura e dados; também exige reconstrução das configurações e transferência dos objetos Storage. O caminho via CLI documentado depende de Docker. Nesta máquina, `supabase`, `docker`, `psql` e `pg_dump` não foram encontrados no PATH; nenhuma ferramenta foi instalada nesta conferência.

A [referência atual da CLI](https://supabase.com/docs/reference/cli/supabase-db-dump) usa `--remote` para escolher o alvo; `--db-url` e outros seletores antigos estão depreciados na v3 e removidos na v4. Registrar a versão instalada e conferir sua ajuda antes de adaptar comandos. O dump padrão não contém dados nem papéis personalizados e exclui schemas gerenciados. Não declarar cobertura de Auth/Storage apenas porque o comando terminou.

Antes do ensaio, conferir:

- Estrutura de `public` e `app_private`, dados, papéis/grants, sequências e vínculos de contas, separadamente. Registrar o escopo efetivo de cada arquivo.
- Customizações em Auth/Storage: o guia pede tratamento separado de triggers e RLS. Comparar a restauração com `crm_provision_broker`, guardas do CRM e políticas privadas de documentos/fotos das migrações revisadas. O resultado do diff depende do motor da CLI; não substituir as migrações por um diff não revisado.
- Arquivos Storage e metadados, configurações Auth/retornos e permissões após restaurar. Testar acesso autorizado e recusas antes de tornar o ambiente acessível. Não executar restauração ou sobrescrita no banco operacional.

Evidências que ainda precisam existir:

- Cópia datada e protegida do banco, com versão da ferramenta e escopo de schemas/dados/papéis registrados. Guardar fora do repositório, com acesso restrito; nenhuma senha/token em arquivos de projeto, argumentos registrados ou relatórios.
- Inventário e cópia protegida dos objetos Storage, incluindo arquivos privados. Usar destino aprovado para dados pessoais; não copiar documentos de produção para a homologação aberta a testes sem autorização específica.
- Registro das configurações que precisam ser refeitas: Auth/retornos, integrações e outras configurações do projeto. Guardar segredos somente no cofre apropriado.
- Restauração em ambiente separado autorizado; comparação de contagens, referências entre tabelas e fotos/documentos realmente abertos com suas permissões. Conferir CRM, histórico, anúncios e logins permitidos. Não acionar cron, webhooks ou envios externos durante o ensaio.
- Responsável pela recuperação, frequência das cópias, retenção, perda máxima de dados aceitável e procedimento em caso de indisponibilidade definidos com a operação. Nenhum desses parâmetros foi confirmado nesta revisão.

## Ordem da mudança após aprovação específica

1. Confirmar backup utilizável e janela de manutenção. Registrar commit e contagens/invariantes anteriores sem exportar dados pessoais para logs públicos.
2. Manter os formulários fora de atendimento público durante a troca coordenada. As novas permissões fecham o acesso bruto que versões antigas usam: atualizar banco e frontend sem coordenação causaria erros temporários de catálogo/envio, mesmo preservando os dados.
3. No projeto de produção correto, aplicar, em ordem, cada migração revisada e sua própria transação:
   - `supabase/migrations/20261202_owner_intake.sql`
   - `supabase/migrations/20261203_property_identity_guard.sql`
   - `supabase/migrations/20261203_public_catalog.sql`
   - `supabase/migrations/20261203_public_lead_intake.sql`
   - `supabase/migrations/20261204_private_crm_rpc.sql`
   - `supabase/migrations/20261204_photo_listing.sql`
   - `supabase/migrations/20261204_lead_history_guard.sql`
   - `supabase/migrations/20261204_lead_history_status.sql`
   - `supabase/migrations/20261205_lead_history_authorship.sql` — preparada/testada somente de forma isolada; exige primeiro validação real na homologação. Não aplicada em nenhum remoto.
4. Não reaplicar CRM ou lead_history_guard antigos após a extensão de autoria: ela recria a guarda e permissões anteriores. Não concatenar arquivos com BEGIN/COMMIT supondo uma única transação externa.
5. Conferir RLS, documentos privados, view pública, bloqueio de INSERT direto e dados preservados. Configurar responsável/prazo/cota de proprietários; habilitar o serviço somente quando houver equipe ativa.
6. Configurar o frontend do mesmo projeto com `VITE_OWNER_INTAKE_ENABLED=true`, `VITE_PUBLIC_CATALOG_VIEW_ENABLED=true` e `VITE_PUBLIC_LEAD_RPC_ENABLED=true`, além de URL/chave **publicável** corretas. Nenhuma chave administrativa ou segredo SMTP pode entrar em VITE_*.
7. Somente após aprovação do deploy: implantar o commit revisado em hospedagem comercial apropriada, com HTTPS, domínio/SEO, callbacks exatos, rotas SPA e headers/CSP. Rever tudo no ambiente efetivamente publicado; o teste local não prova DNS ou configuração da hospedagem.
8. Executar `check:publish` e testes reais controlados de login/saída, captação/reenvio/CRM, interesse, arquivos, recuperação e entrega de e-mail. Conferir erros, registros e responsáveis. Nenhum anúncio, comissão ou mensagem automática a clientes.
9. Encerrar a manutenção apenas com evidências e aceite operacional da responsável. Limpeza definitiva de fixtures/arquivos exige os identificadores exatos e confirmação aplicável; não apagar dados preexistentes.

## Se algo falhar

Manter o atendimento público fechado, preservar os dados preenchidos quando possível, registrar o erro sem segredos e corrigir antes de reabrir. Não reabrir permissões amplas nem executar scripts antigos para esconder uma falha. Uma restauração real exige identificar o backup, o destino correto e o impacto nas gravações mais recentes, além da autorização correspondente. Não apagar ou substituir produção para testar a recuperação.

Este roteiro não comprova que backup, restauração, proteção no gateway, SMTP ou implantação já aconteceram. Os resultados executados e seus limites estão em [AUDITORIA_SEGURANCA_20261203.md](AUDITORIA_SEGURANCA_20261203.md).
