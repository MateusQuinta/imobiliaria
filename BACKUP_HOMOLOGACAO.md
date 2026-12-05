# Backup de banco da homologação

Estado nesta rodada: ferramentas preparadas e verificações técnicas concluídas; **nenhum banco foi exportado ou restaurado por este utilitário**. Credenciais reais não foram inseridas pelo agente. Durante a ausência do usuário, executar apenas as verificações que dispensam credenciais.

Atualização: o comando separado `npm run recovery:isolated` exportou, criptografou e restaurou **fixtures locais**, com nove migrações e verificações de dados/permissões. As instâncias foram encerradas. Não houve backup do Supabase real; `backup:staging` e suas restrições permanecem iguais. Evidências, comando e limites em [RECUPERACAO_ISOLADA.md](RECUPERACAO_ISOLADA.md).

## Escopo e proteções

O programa aceita somente `gbdhtzofzycpfqbaokdy`, host de sessão e usuário conferidos no painel. Não oferece seleção de produção nem comando de restauração. Usa os clientes PostgreSQL 17.12, compatíveis com a versão observada no servidor.

Antes de exportar, confere hashes dos executáveis/DLLs e da CA, verifica TLS com hostname e cadeia e exige o inventário conhecido da homologação. A conexão usa `verify-full`; nenhuma validação foi desabilitada. A CA pública veio do endereço indicado pelo código oficial do dashboard, não da cadeia apresentada por uma conexão recusada.

A execução manual recebe a senha PostgreSQL e uma senha diferente para o arquivo em campos mascarados de uma janela local. Os valores são enviados ao processo por stdin, sem argumentos ou arquivos de credenciais. A senha de banco vai somente ao cliente PostgreSQL do projeto fixo. O programa não solicita senhas no chat nem cria credenciais de serviço.

O destino é `D:/VivaBelleBackups/homologacao/<execução única>/`, fora do Git. A pasta precisa ter DACL protegida, sem herança, permitindo somente o usuário atual e SYSTEM. O programa confere a DACL salva pelo Windows e recusa a exportação se essa proteção não for comprovada. Também recusa destinos que resolvam para dentro do projeto.

O arquivo lógico, os papéis sem senhas de papéis e o manifesto ficam temporariamente nessa pasta protegida. Depois são reunidos em 7z com conteúdo e nomes criptografados. Uma leitura de integridade com a chave correta precisa passar antes de registrar sucesso. A limpeza só alcança a subpasta temporária criada pela própria execução. Nenhum registro ou objeto remoto é excluído.

## Comandos

`npm run backup:staging:check` confere ferramentas e TLS sem pedir senha, autenticar no banco ou exportar dados.

`npm run backup:staging` compila a janela local a partir do C# revisado, testa o transporte com uma fixture e abre os campos para a operação manual. Não executar esse segundo comando enquanto o usuário estiver ausente.

O primeiro lançador `.ps1` foi descartado após a política local recusar arquivos PowerShell. A janela nativa não altera essa política. O teste de transporte compila e executa o modo de teste sem abrir interface e sem conexão ao banco. A aparência e o fluxo com credenciais reais ainda não foram validados manualmente.

## O que este resultado não comprova

- Verificar a integridade do 7z e ler o índice com `pg_restore` não comprova restauração de um serviço funcional.
- Os bytes de fotos/documentos do Storage não fazem parte do dump do banco. Precisam de cópia, integridade e validação de permissões separadas.
- Configurações Auth, callbacks, chaves, SMTP, funções implantadas e integrações exigem inventário/reconfiguração próprios.
- O arquivo local não é uma cópia externa. Frequência, retenção, custódia da chave e ensaio em destino separado continuam pendentes.

O `report.json` registra explicitamente `restoreValidated=false` e `storageFilesIncluded=false`. A produção permanece sem migração nova ou deploy.

## Origem das ferramentas

- [PostgreSQL para Windows](https://www.postgresql.org/download/windows/) indica os binários da EnterpriseDB. O ZIP 17.12 foi comparado com o SHA-256 publicado; `pg_dump.exe` apresentou assinatura válida da EnterpriseDB. Só os quatro clientes e suas DLLs foram extraídos para `tmp.local`, sem instalar um servidor.
- [7-Zip oficial](https://www.7-zip.org/download.html): versão portátil 26.06, artefatos conferidos pelos digests da release oficial. O console portátil não possui assinatura Authenticode; sua origem e integridade foram conferidas pelos artefatos e hashes, sem declará-lo assinado.
- [Configuração pública oficial do dashboard Supabase](https://github.com/supabase/supabase/blob/master/apps/studio/hooks/custom-content/custom-content.json) fornece a URL da CA `prod-ca-2021.crt`. A CA é pública, expira em 2031 e fica em `scripts/certs/`; não contém chave privada.

Versões, URLs e hashes estão em `scripts/backup-tools.lock.json`. Binários, arquivos de teste e possíveis cópias reais não entram no repositório. Instruções gerais de recuperação estão em [PLANO_ATIVACAO_PRODUCAO.md](PLANO_ATIVACAO_PRODUCAO.md).
