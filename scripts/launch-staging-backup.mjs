import {spawn} from 'node:child_process'
import {mkdir} from 'node:fs/promises'
import {randomUUID} from 'node:crypto'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
import {main as preflight,invoke} from './backup-staging-database.mjs'

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..')
if(process.platform!=='win32')throw new Error('A janela de operação foi preparada para Windows.')
if(process.argv.length!==2)throw new Error('Não passe senhas por argumentos.')
await preflight(['--check'])
const folder=path.join(root,'tmp.local','backup-ui')
await mkdir(folder,{recursive:true})
const compiler=path.join(process.env.SystemRoot,'Microsoft.NET','Framework64','v4.0.30319','csc.exe')
const executable=path.join(folder,'StagingBackupPrompt.exe')
await invoke(compiler,['/nologo','/codepage:65001','/target:winexe','/out:'+executable,'/reference:System.Windows.Forms.dll','/reference:System.Drawing.dll','/reference:System.Web.Extensions.dll',path.join(root,'scripts','StagingBackupPrompt.cs')],{label:'Compilação da janela local'})
await invoke(executable,['--test-transport',root,process.execPath],{label:'Verificação local do transporte privado'})
const stateFile=path.join(root,'tmp.local','backup-ui-'+randomUUID()+'.local')
const child=spawn(executable,[root,process.execPath,stateFile],{detached:true,stdio:'ignore',windowsHide:false})
child.on('error',()=>{console.error('Não foi possível abrir a janela de operação.');process.exitCode=1})
child.unref()
console.log(JSON.stringify({guiPid:child.pid,stateFile}))
