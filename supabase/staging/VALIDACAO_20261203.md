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

- Não confundir uma conta alternando papéis com duas contas autenticadas simultaneamente. Corretor não responsável, reatribuição entre pessoas e disputas concorrentes ainda exigem essa rodada multissessão.
- Uma tentativa de retirar o responsável via SQL foi recusada pelo servidor (“Escolha um responsável ativo para a solicitação”), sem alterar a atribuição. Não contá-la como teste de corretor não atribuído.
- Falha por serviço desativado foi real; rollback após falha de escrita intermediária e resposta perdida continuam comprovados nos testes isolados, sem injeção remota nesta rodada.
- Pausa automática de um anúncio ativo após revogação, concorrência publicação/revogação e upload/documentos no projeto novo ainda não foram exercitados pelo navegador. Os testes isolados e os testes de arquivos anteriores no projeto operacional têm seus próprios limites documentados.
- Convite entregue e aceito não substitui credenciamento público completo, recuperação por senha nesse ambiente ou SMTP de produção. O serviço padrão ainda não é configuração de envio para operar com clientes.
- Permanecem as decisões de divulgação/CRECISP, domínio, hospedagem comercial, revisão de privacidade/conservação e backup/restauração. Nada nesta rodada autoriza deploy ou migração de produção.

Não houve mudança de código da aplicação nesta rodada. As suítes anteriores não foram repetidas por ações de teste e documentação; os resultados reais acima foram conferidos na interface e em consultas SQL/API do ambiente separado.
