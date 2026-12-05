# Ensaio de recuperação com dados fictícios

Em 05/12/2026, `npm run recovery:isolated` passou em PostgreSQL **17.12 nativo para Windows**, com duas instâncias novas e separadas. Não houve conexão ao Supabase, leitura de senhas do usuário, exportação de dados operacionais, migração de produção ou deploy. O comando está em `scripts/rehearse-isolated-recovery.mjs`.

## O que foi executado

O programa verifica o SHA-256 do ZIP PostgreSQL e do 7-Zip contra `scripts/backup-tools.lock.json`. Extrai os utilitários para uma pasta nova e privada fora do Git. Cada instância aceita apenas a sua conta técnica, com SCRAM e senha aleatória transitória; escuta somente em `127.0.0.1`. A senha é definida por stdin no modo single-user, antes de abrir a rede, sem arquivo de senha ou argumento de processo. Não instala serviço nem altera PATH/firewall.

A origem recebe a base vazia e as dez migrações atuais, sem modificar seus arquivos. Auth e Storage são interfaces SQL de teste: não são os serviços Supabase. Os papéis técnicos, três perfis, contatos e anúncios são fictícios. O usuário PostgreSQL de restauração difere do da origem, permitindo conferir a recriação dos papéis sem confundi-la com papéis já existentes no destino.

São disparadas duas solicitações idênticas de proprietário em conexões distintas. Uma terceira conexão segura temporariamente a trava usada pela RPC; consultas a `pg_locks` comprovam que as duas requisições aguardam a mesma trava. Após liberar, ambas recebem o mesmo recibo e há exatamente um lead e um aviso. Esse atendimento recebe rascunho e é marcado atendido, cancelando o lembrete.

O conjunto final inclui três leads (atribuído, alheio e sem responsável), um atendimento/aviso de proprietário, um imóvel em rascunho, uma visita cancelada, uma comissão fictícia processando de **62,53** e os metadados de um PNG técnico. O PNG não é um documento profissional real e não foi enviado ao Storage remoto.

O ensaio exporta o banco em formato custom e os papéis sem senhas de papéis. Usa a mesma função de criptografia do utilitário de homologação, verifica o 7z, extrai a cópia e executa `pg_restore` na segunda instância. O arquivo PNG fictício também é recuperado e comparado por SHA-256.

## Conferências após restaurar

- Contagens e fingerprints dos dados das tabelas em `public`, `app_private`, `auth` e `storage`.
- Colunas, tipos, padrões, constraints, views, triggers, funções e seus proprietários.
- RLS e políticas; direitos de schemas, tabelas, sequências, funções e colunas; atributos dos papéis técnicos.
- Posição lógica (`last_value`/`is_called`) e configuração das sequências. OIDs e contadores internos de WAL não são identidade lógica a preservar por `pg_dump`.
- Reenvio do proprietário mantém o recibo e não modifica o inventário.
- As nove tabelas privadas recusam o visitante com `insufficient_privilege`; catálogo continua sem anúncios públicos.
- Administração vê os três leads. Corretor vê exatamente o seu, sem alheios/não atribuídos; UPDATE alheio afeta zero linhas, leitura de CPF e autopromoção recebem recusa.
- Substituir histórico recebe `serialization_failure`; lembrete cancelado e comissão com centavos são preservados.
- Dois testes negativos concedem, em transações revertidas, acesso à coluna privada e EXECUTE anônimo de RPC interna. O comparador precisa detectar ambos; depois, o inventário original deve continuar igual.

ACL nula não significa sempre ausência de privilégios: o PostgreSQL usa os defaults do tipo de objeto/proprietário. O inventário usa `acldefault` e `aclexplode` para comparar destinatário, concedente, privilégio e opção de repasse, incluindo grants de coluna. Os testes negativos impedem que essa normalização esconda uma concessão indevida. Referência: [funções de ACL do PostgreSQL 17](https://www.postgresql.org/docs/17/functions-info.html#FUNCTIONS-ACLITEM).

O primeiro controlador esperava EOF de pipes herdados pelo servidor no Windows. Foi substituído por controle de saída do `pg_ctl` sem pipes. Diferenças de representação de ACL e o inventário de sequências também foram corrigidos no ensaio; as migrações da aplicação não mudaram. Tentativas anteriores encerraram suas instâncias, inclusive após falha. A execução final confirmou parada das duas por `pg_ctl status`, e a conferência posterior não encontrou processos PostgreSQL remanescentes.

## Extensão posterior — autoria de novas notas

Após `fb5acd8`, o ensaio recebeu a décima migração de autoria, ainda sem aplicação remota. Nova execução passou. Após restaurar, uma transação criou contato fictício e tentou acrescentar nota com nome/ID/data falsos como corretor; o trigger conservou o ID autenticado e o relógio do servidor. A transação foi revertida e o inventário completo continuou igual. O relatório inclui `postRestoreHistoryAuthorshipPassed=true`, `migrations=10` e `clustersStopped=true`; a conferência posterior encontrou zero processos PostgreSQL. Os demais limites e recusas continuam. SQL56, E2E130 e unit44 são evidências separadas.

## Repetir quando necessário

Pré-requisitos: Windows, Node, ZIP PostgreSQL e 7-Zip nos caminhos ignorados fixados pelo manifesto. Os artefatos já foram conferidos nesta máquina; não fazem parte do clone Git. O comando não baixa/instala utilitários automaticamente e recusa hashes diferentes. Executar na pasta principal:

```text
npm run recovery:isolated
```

Não aceita URL, projeto, host ou destino por argumento. Essa recusa também foi verificada. Cria somente `D:/VivaBelleBackups/isolated-drill/<UUID>/`, com DACL restrita ao usuário atual/SYSTEM, conferida pela função de backup já testada. Mantém os artefatos fictícios nessa pasta privada para inspeção e encerra os servidores no sucesso ou na falha; não apaga diretórios pessoais ou arquivos remotos. Cada execução usa uma pasta nova e consome espaço local.

O `report.json` final registra `scope=isolated-fixtures-only`, dez migrações, restauração/PNG fictícios, concorrência comprovada, nove recusas privadas, dois testes negativos e `clustersStopped=true`. Mantém explicitamente **`realStagingBackup=false`**, **`realStagingRestoreValidated=false`** e **`managedAuthStorageSmtpValidated=false`**. O relatório só é emitido como sucesso depois de todas as verificações e do encerramento.

## Limites para lançamento

Este resultado valida um ensaio lógico nativo com fixtures e melhora o procedimento de recuperação. Não é backup da imobiliária nem restauração de um projeto Supabase funcional. Não prova recuperação de senhas/logins Auth, bytes do Storage remoto, URLs assinadas, SMTP, chaves, callbacks, funções implantadas ou integrações. Papéis/schemas gerenciados já existentes exigem reconciliação; não aplicar o arquivo de papéis deste ensaio a um projeto real.

Continuam necessários exportação real autorizada, inventário/cópia de arquivos, custódia externa, retenção e ensaio em destino aprovado com as verificações da operação. O utilitário real de homologação continua separado e restrito, conforme [BACKUP_HOMOLOGACAO.md](BACKUP_HOMOLOGACAO.md), sem janela de senha durante a ausência do usuário. Produção depende de aprovação específica. Não somar este ensaio aos **49 casos PGlite**, **105 navegador** ou **41 unitários** anteriores; são evidências de escopos diferentes.
