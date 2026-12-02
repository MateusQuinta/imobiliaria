# Prompt de Continuidade — Viva Belle Imobiliária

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
