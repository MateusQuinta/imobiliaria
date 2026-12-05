import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdir,writeFile,readFile,rm,access,rmdir} from 'node:fs/promises'
import {createHash,randomUUID} from 'node:crypto'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
import {SOURCE,assertSource,assertExternalDestination,assertPlaintextCleanup,verifyTool,encryptedArchive,invoke,main,parseCredentialInput,privateDirectory,assertPrivateAcl} from '../../scripts/backup-staging-database.mjs'

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..')
const tool=path.join(root,'tmp.local','sevenzip-26.06','extra','x64','7za.exe')

test('backup recusa projeto, host ou usuário diferentes da homologação fixa',()=>{
  assert.doesNotThrow(()=>assertSource(SOURCE))
  for(const changes of [{ref:'kgmbdsamqczrkcphopbd'},{user:'postgres.kgmbdsamqczrkcphopbd'},{host:'example.test'},{database:'outro'},{port:6543}])assert.throws(()=>assertSource({...SOURCE,...changes}),/Origem recusada/)
})

test('backup recusa destino no repositório e limpeza fora da pasta criada',()=>{
  assert.throws(()=>assertExternalDestination(root,root),/fora do repositório/)
  assert.throws(()=>assertExternalDestination(path.join(root,'private'),root),/fora do repositório/)
  if(process.platform==='win32')assert.throws(()=>assertExternalDestination(path.join(root.toUpperCase(),'private'),root),/fora do repositório/)
  const external=path.resolve(root,'..','VivaBelleBackups','test-run')
  assert.equal(assertExternalDestination(external,root),external)
  assert.doesNotThrow(()=>assertPlaintextCleanup(path.join(external,'plaintext'),external))
  assert.throws(()=>assertPlaintextCleanup(external,external),/Limpeza recusada/)
  assert.throws(()=>assertPlaintextCleanup(path.join(external,'..','plaintext'),external),/Limpeza recusada/)
})

test('backup recusa utilitário com hash divergente antes de executá-lo',async()=>{
  const folder=path.join(root,'tmp.local','backup-integrity-'+randomUUID())
  await mkdir(folder,{recursive:true})
  const file=path.join(folder,'tool-fixture.txt')
  try{
    await writeFile(file,'arquivo técnico que não é executável')
    const digest=createHash('sha256').update(await readFile(file)).digest('hex')
    await verifyTool(file,digest)
    await writeFile(file,'arquivo alterado')
    await assert.rejects(verifyTool(file,digest),/Integridade/)
  }finally{assert.ok(folder.startsWith(path.join(root,'tmp.local')+path.sep));await rm(folder,{recursive:true,force:true})}
})

test('arquivo criptografado protege nomes, aceita senha Unicode por stdin e recusa senha errada',async t=>{
  try{await access(tool)}catch{t.skip('Cliente portátil não provisionado neste ambiente.');return}
  const folder=path.join(root,'tmp.local','backup-archive-'+randomUUID())
  const work=path.join(folder,'plaintext'),archive=path.join(folder,'fixture.7z')
  const name='conteudo-tecnico-ficticio.txt',content='APENAS TESTE LOCAL. Nenhum dado pessoal ou credencial real.'
  const password='fixture-fictícia-ç-2026-chave'
  await mkdir(work,{recursive:true})
  try{
    await writeFile(path.join(work,name),content)
    await encryptedArchive(tool,archive,work,password)
    const extracted=await invoke(tool,['x','-so','-sccUTF-8',archive,name],{input:password+'\n',label:'Extração da fixture'})
    assert.equal(extracted.toString('utf8'),content)
    await assert.rejects(invoke(tool,['l','-slt','-sccUTF-8',archive],{input:'senha-de-teste-incorreta\n',label:'Chave incorreta'}),error=>/falhou/.test(error.message)&&!error.message.includes(password)&&!error.message.includes(content))
  }finally{assert.ok(folder.startsWith(path.join(root,'tmp.local')+path.sep));await rm(folder,{recursive:true,force:true})}
})

test('backup recusa segredos por argumentos e não expõe stderr externo em erros',async()=>{
  const fixture='segredo-ficticio-que-nao-deve-aparecer'
  await assert.rejects(main(['--password='+fixture]),error=>/nunca passe senhas/.test(error.message)&&!error.message.includes(fixture))
  await assert.rejects(invoke(process.execPath,['-e',`process.stderr.write(${JSON.stringify(fixture)});process.exit(2)`],{label:'Teste local'}),error=>/código 2/.test(error.message)&&!error.message.includes(fixture))
})

test('entrada privada valida estrutura, tamanho e quebras de linha sem ecoar valores',()=>{
  const value='fixture-fictícia-ç-nao-logar'
  assert.deepEqual(parseCredentialInput(JSON.stringify({dbPassword:value,archivePassword:value+'-arquivo'})),{dbPassword:value,archivePassword:value+'-arquivo'})
  for(const input of ['null','{"dbPassword":"'+value,'[]',JSON.stringify({dbPassword:value,archivePassword:'curta'}),JSON.stringify({dbPassword:value,archivePassword:value}),JSON.stringify({dbPassword:value+'\n',archivePassword:value+'-arquivo'}),JSON.stringify({dbPassword:value+'\0',archivePassword:value+'-arquivo'}),'x'.repeat(16385)]){
    assert.throws(()=>parseCredentialInput(input),error=>!error.message.includes(value))
  }
})

test('diretório de backup Windows remove herança e permite somente titular e SYSTEM',async t=>{
  if(process.platform!=='win32'){t.skip('Proteção NTFS específica do Windows.');return}
  const folder=path.resolve(root,'..','VivaBelleBackups','homologacao','acl-test-'+randomUUID())
  try{
    const acl=await privateDirectory(folder)
    assert.equal(acl.protected,true)
    assert.deepEqual(acl.identities.sort(),[acl.sid,'S-1-5-18'].sort())
    await assert.rejects(privateDirectory(folder),error=>error.code==='EEXIST')
  }finally{await rmdir(folder).catch(error=>{if(error.code!=='ENOENT')throw error})}
})

test('ACL sem proteção, com herança ou terceiros é recusada antes de exportar',()=>{
  const sid='S-1-5-21-111-222-333-1001'
  const good=`D:P(A;OICI;FA;;;${sid})(A;OICI;FA;;;SY)`
  assert.doesNotThrow(()=>assertPrivateAcl(good,sid))
  for(const bad of [good.replace('D:P','D:'),good.replace('OICI','OICIID'),good+'(A;;FA;;;BA)',good.replace(';;;SY',';;;BU'),good.replace(';FA;',';GR;'),''])assert.throws(()=>assertPrivateAcl(bad,sid),/ACL privada não confirmada/)
})

test('janela nativa transmite a fixture Unicode ao Node por stdin sem abrir interface',async t=>{
  if(process.platform!=='win32'){t.skip('Ponte nativa específica do Windows.');return}
  const compiler=path.join(process.env.SystemRoot,'Microsoft.NET','Framework64','v4.0.30319','csc.exe')
  try{await access(compiler)}catch{t.skip('Compilador .NET não disponível.');return}
  const folder=path.join(root,'tmp.local','backup bridge-'+randomUUID())
  const executable=path.join(folder,'Prompt.exe')
  await mkdir(folder,{recursive:true})
  try{
    await invoke(compiler,['/nologo','/codepage:65001','/target:winexe','/out:'+executable,'/reference:System.Windows.Forms.dll','/reference:System.Drawing.dll','/reference:System.Web.Extensions.dll',path.join(root,'scripts','StagingBackupPrompt.cs')],{label:'Compilação da fixture nativa'})
    await invoke(executable,['--test-transport',root,process.execPath],{label:'Transporte privado da fixture'})
  }finally{assert.ok(folder.startsWith(path.join(root,'tmp.local')+path.sep));await rm(folder,{recursive:true,force:true})}
})
