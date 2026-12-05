// Operação manual de homologação. Nunca seleciona a produção ou restaura dados.
import {spawn} from 'node:child_process'
import {createHash,randomUUID} from 'node:crypto'
import {mkdir,readFile,writeFile,rm,stat,realpath,unlink} from 'node:fs/promises'
import net from 'node:net'
import tls from 'node:tls'
import path from 'node:path'
import {fileURLToPath} from 'node:url'

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..')
export const SOURCE=Object.freeze({ref:'gbdhtzofzycpfqbaokdy',host:'aws-2-us-east-1.pooler.supabase.com',port:5432,user:'postgres.gbdhtzofzycpfqbaokdy',database:'postgres'})
const pgRoot=path.join(root,'tmp.local','postgresql-17.12-client')
const archiveTool=path.join(root,'tmp.local','sevenzip-26.06','extra','x64','7za.exe')
const backupBase=path.resolve(root,'..','VivaBelleBackups','homologacao')
const hash=bytes=>createHash('sha256').update(bytes).digest('hex')

export function assertSource(source){
  if(Object.keys(SOURCE).some(key=>source[key]!==SOURCE[key]))throw new Error('Origem recusada: este utilitário aceita somente a homologação fixa.')
}
export function assertExternalDestination(destination,projectRoot=root){
  const normalize=value=>process.platform==='win32'?path.resolve(value).toLowerCase():path.resolve(value)
  const target=normalize(destination),project=normalize(projectRoot)
  if(target===project||target.startsWith(project+path.sep))throw new Error('Backups privados devem ficar fora do repositório.')
  return path.resolve(destination)
}
export function assertPlaintextCleanup(work,runRoot){
  if(path.resolve(work)!==path.join(path.resolve(runRoot),'plaintext'))throw new Error('Limpeza recusada fora do diretório temporário criado para esta execução.')
}
export function assertPrivateAcl(sddl,sid){
  const flags=/^D:([A-Z]*)\(/.exec(sddl)?.[1]||''
  const entries=Array.from(sddl.matchAll(/\(([^()]*)\)/g),match=>match[1].split(';'))
  const identities=entries.map(entry=>entry[5]==='SY'?'S-1-5-18':entry[5])
  if(!flags.includes('P')||entries.length!==2||entries.some(entry=>entry.length!==6||entry[0]!=='A'||entry[1].includes('ID')||!['FA','0x1f01ff'].includes(entry[2]))||identities.filter(value=>value===sid).length!==1||identities.filter(value=>value==='S-1-5-18').length!==1)throw new Error('ACL privada não confirmada; exportação recusada.')
  return {sid,identities,protected:true}
}
export function invoke(executable,args,{env=process.env,input='',timeout=1200000,label='Utilitário'}={}){
  return new Promise((resolve,reject)=>{
    const child=spawn(executable,args,{env,windowsHide:true,stdio:['pipe','pipe','pipe']})
    const output=[];let size=0,finished=false
    const finish=(error,result)=>{if(finished)return;finished=true;clearTimeout(timer);if(error)reject(error);else resolve(result)}
    const timer=setTimeout(()=>{child.kill();finish(new Error(`${label}: tempo excedido.`))},timeout)
    child.stdout.on('data',bytes=>{size+=bytes.length;if(size<=16*1024*1024)output.push(bytes);else{child.kill();finish(new Error(`${label}: saída excedeu o limite.`))}})
    // Nunca encaminhar mensagens externas que possam conter dados ou credenciais.
    child.stderr.resume()
    child.on('error',()=>finish(new Error(`${label}: não foi possível iniciar.`)))
    child.on('close',code=>code===0?finish(null,Buffer.concat(output)):finish(new Error(`${label}: falhou (código ${code}).`)))
    child.stdin.on('error',()=>{})
    child.stdin.end(input,'utf8')
  })
}
export async function verifyTool(file,expectedHash){
  if(!/^[a-f0-9]{64}$/.test(expectedHash)||hash(await readFile(file))!==expectedHash)throw new Error('Integridade do utilitário divergente; execução recusada.')
}
export async function trustedCertificateBundle(source=SOURCE,certificateAuthority){
  assertSource(source)
  const ca=certificateAuthority??await readFile(path.join(root,'scripts','certs','supabase-prod-ca-2021.crt'),'utf8')
  return new Promise((resolve,reject)=>{
    const socket=net.createConnection({host:source.host,port:source.port})
    let secure,finished=false
    const finish=(error,result)=>{if(finished)return;finished=true;clearTimeout(timer);secure?.destroy();socket.destroy();if(error)reject(error);else resolve(result)}
    const timer=setTimeout(()=>finish(new Error('TLS: conexão excedeu o prazo.')),15000)
    socket.on('error',()=>finish(new Error('TLS: falha de conexão.')))
    socket.once('connect',()=>socket.write(Buffer.from([0,0,0,8,4,210,22,47])))
    socket.once('data',reply=>{
      if(reply.length!==1||reply[0]!==83)return finish(new Error('TLS: servidor não confirmou conexão criptografada.'))
      secure=tls.connect({socket,servername:source.host,rejectUnauthorized:true,minVersion:'TLSv1.2',ca})
      secure.on('error',error=>{const code=/^[A-Z0-9_]+$/.test(error.code||'')?error.code:'RECUSADO';finish(new Error(`TLS: ${code}; não houve autenticação.`))})
      secure.once('secureConnect',()=>{
        if(!secure.authorized)return finish(new Error('TLS: cadeia não autorizada.'))
        // A CA vem da distribuição oficial, nunca de uma cadeia não verificada.
        finish(null,ca)
      })
    })
  })
}
export async function encryptedArchive(tool,archive,work,password){
  await invoke(tool,['a','-t7z','-mx=3','-mhe=on','-sccUTF-8','-p',archive,path.join(work,'*')],{input:password+'\n',label:'Criptografia'})
  // Na leitura, omitir -p força o prompt seguro; -p vazio testa uma chave vazia.
  await invoke(tool,['t','-sccUTF-8',archive],{input:password+'\n',label:'Integridade do arquivo criptografado'})
}
async function checkTools(){
  const lock=JSON.parse(await readFile(path.join(root,'scripts','backup-tools.lock.json'),'utf8'))
  for(const entry of lock.files)await verifyTool(path.join(root,entry.path),entry.sha256)
  const versions={}
  for(const name of ['pg_dump','pg_dumpall','pg_restore','psql']){
    const output=(await invoke(path.join(pgRoot,name+'.exe'),['--version'],{label:name})).toString('utf8').trim()
    if(!output.endsWith('17.12'))throw new Error('Versão do cliente PostgreSQL não corresponde ao pacote revisado.')
    versions[name]=output
  }
  return versions
}
export async function privateDirectory(directory){
  await mkdir(path.dirname(directory),{recursive:true})
  assertExternalDestination(path.join(await realpath(path.dirname(directory)),path.basename(directory)),await realpath(root))
  await mkdir(directory)
  const system=path.join(process.env.SystemRoot,'System32')
  const sid=(await invoke(path.join(system,'WindowsPowerShell','v1.0','powershell.exe'),['-NoProfile','-NonInteractive','-Command','[Security.Principal.WindowsIdentity]::GetCurrent().User.Value'],{label:'Identidade local'})).toString('utf8').trim()
  if(!/^S-1-5-[0-9-]+$/.test(sid))throw new Error('Identidade local não confirmada.')
  await invoke(path.join(system,'icacls.exe'),[directory,'/inheritance:r','/grant:r',`*${sid}:(OI)(CI)F`,'*S-1-5-18:(OI)(CI)F'],{label:'Permissões do backup'})
  const aclPath=path.join(directory,'acl-verification.txt')
  try{
    await invoke(path.join(system,'icacls.exe'),[directory,'/save',aclPath,'/q'],{label:'Verificação das permissões'})
    const sddl=(await readFile(aclPath)).toString('utf16le').replace(/^\uFEFF/,'').split(/\r?\n/).find(line=>line.startsWith('D:'))||''
    return assertPrivateAcl(sddl,sid)
  }finally{await unlink(aclPath).catch(error=>{if(error.code!=='ENOENT')throw error})}
}
export function parseCredentialInput(input){
  if(typeof input!=='string'||input.length>16384)throw new Error('Entrada segura excedeu o limite.')
  let credentials
  try{credentials=JSON.parse(input)}catch{throw new Error('Entrada segura inválida. Use a janela local de operação.')}
  if(!credentials||typeof credentials.dbPassword!=='string'||!credentials.dbPassword||typeof credentials.archivePassword!=='string'||credentials.archivePassword.length<14||/[\0\r\n]/.test(credentials.dbPassword+credentials.archivePassword))throw new Error('Informe a senha do banco e uma senha de arquivo com pelo menos 14 caracteres, sem caracteres nulos ou quebras de linha.')
  if(credentials.dbPassword===credentials.archivePassword)throw new Error('Use uma senha de arquivo diferente da senha do banco.')
  return credentials
}
async function secretInput(){
  let input=''
  process.stdin.setEncoding('utf8')
  for await(const chunk of process.stdin){input+=chunk;if(input.length>16384)throw new Error('Entrada segura excedeu o limite.')}
  const credentials=parseCredentialInput(input)
  input=''
  return credentials
}
export async function main(args=process.argv.slice(2)){
  if(args.some(arg=>arg!=='--check')||args.length>1)throw new Error('Execute sem argumentos ou com --check; nunca passe senhas como argumentos.')
  if(process.platform!=='win32')throw new Error('Este lançador foi preparado somente para Windows.')
  assertSource(SOURCE)
  const versions=await checkTools()
  const ca=await trustedCertificateBundle()
  if(args[0]==='--check'){console.log('PASS utilitários conferidos e TLS validado com a homologação; nenhuma senha ou dado exportado.');return}
  const credentials=await secretInput()
  const runRoot=assertExternalDestination(path.join(backupBase,new Date().toISOString().replace(/[:.]/g,'-')+'-'+randomUUID()))
  const work=path.join(runRoot,'plaintext')
  await privateDirectory(runRoot)
  await mkdir(work)
  const caPath=path.join(runRoot,'verified-ca.pem')
  await writeFile(caPath,ca,{flag:'wx'})
  const env={...process.env}
  for(const name of ['PGSERVICE','PGSERVICEFILE','PGPASSFILE','PGHOSTADDR','PGSSLCERT','PGSSLKEY'])delete env[name]
  Object.assign(env,{PGHOST:SOURCE.host,PGPORT:String(SOURCE.port),PGUSER:SOURCE.user,PGDATABASE:SOURCE.database,PGPASSWORD:credentials.dbPassword,PGSSLMODE:'verify-full',PGSSLROOTCERT:caPath,PGCONNECT_TIMEOUT:'15',PGOPTIONS:'-c default_transaction_read_only=on -c lock_timeout=5000',TEMP:path.join(root,'tmp.local'),TMP:path.join(root,'tmp.local')})
  const inventorySql="select json_build_object('postgres_version',current_setting('server_version'),'leads',(select count(*) from public.leads),'owner_notices',(select count(*) from public.owner_notices),'active_properties',(select count(*) from public.properties where status='ativo'),'auth_users',(select count(*) from auth.users),'storage_objects',(select count(*) from storage.objects));"
  try{
    console.log('Conferindo conexão somente de leitura com a homologação...')
    const raw=await invoke(path.join(pgRoot,'psql.exe'),['-X','-w','-t','-A','-v','ON_ERROR_STOP=1','-c',inventorySql],{env,label:'Inventário remoto'})
    let inventory
    try{inventory=JSON.parse(raw.toString('utf8'))}catch{throw new Error('Inventário remoto não confirmado.')}
    if(!String(inventory.postgres_version).startsWith('17.12')||inventory.leads!==6||inventory.owner_notices!==2||inventory.active_properties!==0)throw new Error('Estado da homologação mudou; revise o inventário antes de exportar.')
    console.log('Exportando arquivo lógico completo do banco e definições de papéis...')
    await invoke(path.join(pgRoot,'pg_dump.exe'),['-w','--format=custom','--compress=0','--lock-wait-timeout=5s','--file='+path.join(work,'database.dump')],{env,label:'Exportação do banco'})
    await invoke(path.join(pgRoot,'pg_dumpall.exe'),['-w','--roles-only','--no-role-passwords','--file='+path.join(work,'roles.sql')],{env,label:'Exportação de papéis sem senhas de papéis'})
    await invoke(path.join(pgRoot,'pg_restore.exe'),['--list',path.join(work,'database.dump')],{label:'Leitura do índice lógico'})
    const files=[]
    for(const name of ['database.dump','roles.sql']){const bytes=await readFile(path.join(work,name));if(!bytes.length)throw new Error('Exportação vazia.');files.push({name,bytes:bytes.length,sha256:hash(bytes)})}
    const manifest={version:1,createdAt:new Date().toISOString(),source:SOURCE,inventory,tools:versions,files,scope:'Banco lógico e papéis sem senhas de papéis; não inclui bytes do Storage, configurações/segredos do serviço, cópia externa ou ensaio de restauração.'}
    await writeFile(path.join(work,'manifest.json'),JSON.stringify(manifest,null,2),{flag:'wx'})
    const archive=path.join(runRoot,'homologacao-database.7z')
    console.log('Criptografando dados e nomes de arquivos; conferindo integridade...')
    await encryptedArchive(archiveTool,archive,work,credentials.archivePassword)
    const report={...manifest,files:undefined,scope:manifest.scope,archive:{name:path.basename(archive),bytes:(await stat(archive)).size,sha256:hash(await readFile(archive))},archiveIntegrity:true,restoreValidated:false,storageFilesIncluded:false}
    await writeFile(path.join(runRoot,'report.json'),JSON.stringify(report,null,2),{flag:'wx'})
    console.log('PASS arquivo de banco criptografado e integridade conferida. Restauração, Storage e cópia externa continuam pendentes.')
    console.log('Pasta protegida: '+runRoot)
  }finally{
    delete env.PGPASSWORD
    credentials.dbPassword='';credentials.archivePassword=''
    assertPlaintextCleanup(work,runRoot)
    await rm(work,{recursive:true,force:true})
  }
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url))main().catch(error=>{console.error(error.message);process.exitCode=1})
