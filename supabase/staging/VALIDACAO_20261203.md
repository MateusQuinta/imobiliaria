> Atualização após senha: veja [AUDITORIA_HOMOLOGACAO_20261204.md](../../AUDITORIA_HOMOLOGACAO_20261204.md). Login, RPC remota, papéis, arquivos e saída concluídos na homologação. Conta admin/active, seis leads, dois avisos, zero imóveis ativos; documentos fictícios desvinculados e preservados. As etapas e contagens anteriores abaixo são históricas. Produção e deploy continuam sem autorização específica.

# Validação real de homologação — 03/12/2026

Projeto exclusivo `gbdhtzofzycpfqbaokdy`, site em 127.0.0.1:5175 e entrada pública em localhost:5175. O usuário autorizou criar a conta comercial e alternar seus papéis, deixando-a administradora ao final. Não foi alterada a conta correspondente da produção.

## Resultados observados

| Verificação | Evidência real |
| --- | --- |
| Convite e sessão | Um convite chegou à caixa de entrada comercial às 17:30. Aceitá-lo abriu o site de homologação e criou uma sessão; nenhum token foi copiado e nenhuma senha foi definida pelo agente. Não é teste de login por senha. |
| Pendente | A sessão pendente tentou abrir `/admin/leads` e voltou a `/cadastro-em-analise`. |
| Administrador | A alteração autorizada para admin/active abriu o dashboard. Configurações salvaram responsável, prazo de uma hora e habilitação da captação, somente na homologação. |
| Visitante anônimo | Na origem localhost, `/admin/leads` exigiu login antes do teste do formulário público. Não foi reutilizada a sessão administrativa de 127.0.0.1. |
| Formulário → confirmação → CRM | Solicitação “TESTE HOMOLOGAÇÃO — não atender” gravada com cidade/bairro/tipo/objetivo, sem pedir endereço completo. O formulário confirmou recebimento e mostrou protocolo. O CRM exibiu a solicitação como proprietário. |
| Reenvio | Recarregar, preencher os mesmos dados e reenviar devolveu o mesmo protocolo. Consulta no banco confirmou exatamente um lead, um owner_request e um aviso. |
| Responsável e prazo | O lead ficou atribuído à conta selecionada. O prazo gerado pelo servidor foi de aproximadamente uma hora em relação à criação, com diferença de milissegundos entre timestamps. |
| Corretor responsável | Após alternar o papel autorizado e recarregar, a mesma sessão acessou seu lead. Tentar abrir configurações retornou ao dashboard com aviso de restrição e sem menu administrativo. |
| Rascunho | O corretor revisou e salvou uma resposta explicitamente fictícia. O histórico registrou a revisão. Nenhuma mensagem foi enviada. |
| Atendimento/lembrete | Registro fictício de atendimento cancelou o lembrete. Recarregar e reabrir a ficha preservou rascunho, histórico, atendimento e cancelamento. |
| Suspensão | A alteração autorizada para suspended seguida de recarga retirou o acesso ao CRM e abriu `/conta-suspensa`. |
| Falha real de gravação | Com formulário já preenchido, a captação foi temporariamente desativada no servidor de homologação. O envio não mostrou confirmação, conservou os campos e não criou o lead “TESTE FALHA — dados mantidos”. O serviço foi restaurado depois. A mensagem transitória de erro não foi capturada; não afirmar teste de erro permanente na página. |
| Publicação sem consentimentos | Em transação SQL real usando o papel authenticated e identidade da conta de teste, um rascunho transitório vinculado ao lead tentou ficar ativo. O servidor recusou exatamente pela ausência das autorizações de anúncio/fotos; a transação foi revertida. Resultado: blocked_without_consents. Isso não é publicação pelo navegador. |
| Autorizações separadas | No CRM administrativo, registrar apenas a evidência fictícia de anúncio não liberou “Preparar anúncio para revisão”. Registrar a evidência fictícia separada de fotos liberou o link. O formulário aberto selecionou rascunho e preencheu Taubaté. Não foi salvo ou publicado. |
| Revogação | As duas evidências fictícias foram revogadas separadamente; histórico preservado e link de preparação retirado. Estado final: advertising=false e photos=false. Não são autorizações reais de proprietário. |
| API anônima após criar dados | Sem sessão, as sete tabelas privadas continuaram respondendo HTTP 401/42501, agora com lead/perfil reais de teste existentes. A RPC pública retornou enabled=true, ready=true, version=1. |
| Separação da produção | Consulta somente de leitura confirmou configuração operacional no projeto anterior e somente o anúncio ativo original #1. Nenhuma migração nova foi aplicada ali. |

## Estado final preservado

- Conta de homologação admin/active, conforme autorizado. Mudanças de papel foram feitas como fixture controlada no banco de testes, sem representar aprovação de CRECI ou conferência documental.
- Um lead fictício, um registro estruturado e um aviso mantidos para revisão; lembrete cancelado, responsável preservado e autorizações fictícias revogadas.
- Zero imóveis e zero comissões na homologação. Nenhum pagamento, mensagem a clientes ou upload de documento real.
- Captação habilitada e pronta somente na homologação. Inventário exato dos identificadores em `validacao-homologacao.local`, ignorado pelo Git; nenhuma senha, token ou chave secreta nesse inventário.

## Limites e próximos testes

- Não confundir uma conta alternando papéis com duas pessoas autenticadas simultaneamente. Corretor não responsável e reatribuição entre pessoas ainda exigem essa rodada. A concorrência SQL real entre duas conexões foi verificada na auditoria posterior abaixo.
- Uma tentativa de retirar o responsável via SQL foi recusada pelo servidor (“Escolha um responsável ativo para a solicitação”), sem alterar a atribuição. Não contá-la como teste de corretor não atribuído.
- Falha por serviço desativado foi real; rollback após falha de escrita intermediária e resposta perdida continuam comprovados nos testes isolados, sem injeção remota nesta rodada.
- Pausa automática de um anúncio ativo após revogação e upload/documentos no projeto novo ainda não foram exercitados pelo navegador. A concorrência publicação/revogação foi exercitada em duas conexões SQL reais, conforme atualização abaixo. Os testes isolados e os testes de arquivos anteriores no projeto operacional têm seus próprios limites documentados.
- Convite entregue e aceito não substitui credenciamento público completo, recuperação por senha nesse ambiente ou SMTP de produção. O serviço padrão ainda não é configuração de envio para operar com clientes.
- Permanecem as decisões de divulgação/CRECISP, domínio, hospedagem comercial, revisão de privacidade/conservação e backup/restauração. Nada nesta rodada autoriza deploy ou migração de produção.

Não houve mudança de código da aplicação nesta rodada. As suítes anteriores não foram repetidas por ações de teste e documentação; os resultados reais acima foram conferidos na interface e em consultas SQL/API do ambiente separado.

## Auditoria posterior de segurança

- `20261203_property_identity_guard.sql` aplicada somente neste projeto. Inserção e alteração de nome/CRECI forjados em anúncio foram canonicalizadas a partir do perfil responsável, usando authenticated em transação revertida. Conta final admin/active; nenhum anúncio persistido.
- Duas conexões PostgreSQL reais (PIDs 12041 e 12043) disputaram revogação e publicação. A primeira revogou anúncio e manteve o bloqueio por 20 segundos; a segunda aguardou 19,811688 segundos, recebeu a recusa 23514 esperada e reverteu a inserção. Não é teste de duas contas no navegador. Depois, fotos também revogadas por RPC; ambas as autorizações terminaram falsas, com histórico.
- Recuperação enviada pelo formulário real: mensagem chegou ao Gmail comercial autorizado às 18:14, link abriu a tela Nova senha em 5175. A definição de nova senha deve ser feita manualmente pela titular; não contar como recuperação concluída ou login por senha na homologação.
- `20261203_public_catalog.sql` aplicada somente em homologação. Fixture publicada transitória com número/complemento/CEP: visitante leu a projeção sem essas colunas, tabela completa negou acesso e administrador manteve os campos privados. Transação revertida. API sem sessão: catálogo 200, tabela privada 401, coluna privada inexistente na projeção 400.
- Consulta final confirmou zero imóveis, um lead, um aviso e a conta admin/active. Produção recebeu somente consultas de leitura nesta auditoria; lá, owner_intake e as duas novas migrações de segurança ainda estão ausentes.

A auditoria consolidada e os testes automatizados atuais estão em [AUDITORIA_SEGURANCA_20261203.md](../../AUDITORIA_SEGURANCA_20261203.md). Nenhuma dessas validações autoriza publicação, aprovação de registro profissional ou migração de produção.
