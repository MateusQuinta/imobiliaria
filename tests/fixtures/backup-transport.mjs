// Fixture local: nunca se conecta ao banco e não imprime o conteúdo recebido.
import {parseCredentialInput} from '../../scripts/backup-staging-database.mjs'
process.stdin.setEncoding('utf8')
let text=''
for await(const chunk of process.stdin)text+=chunk
try{
  const result=parseCredentialInput(text)
  if(result.dbPassword!=='fictício-banco-ç'||result.archivePassword!=='fictício-arquivo-🔒')process.exitCode=1
}catch{process.exitCode=1}
