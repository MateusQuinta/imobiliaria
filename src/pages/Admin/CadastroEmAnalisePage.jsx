import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Clock, CheckCircle2, RefreshCw, LogOut, Upload } from 'lucide-react'
import toast from 'react-hot-toast'
import { useAuth } from '../../hooks/useAuth'
import { supabase } from '../../lib/supabase'
import { uploadBrokerDocument } from '../../lib/brokerDocuments'
import PrivateDocumentButton from '../../components/Admin/PrivateDocumentButton'
import BrokerPendingDetails from '../../components/Admin/BrokerPendingDetails'
import { LogoWordmark } from '../../components/Logo'

export default function CadastroEmAnalisePage() {
  const { user, profile, loading, isApproved, isSuspended, isLocalMode, logout, refreshProfile } = useAuth()
  const navigate = useNavigate()
  const [checking, setChecking] = useState(false)
  const [uploading, setUploading] = useState('')
  useEffect(() => {
    if (isApproved) navigate('/admin/dashboard')
    else if (isSuspended) navigate('/conta-suspensa')
  }, [isApproved, isSuspended, navigate])
  async function refresh() {
    setChecking(true)
    try { await refreshProfile(); toast('Situação do cadastro atualizada.') }
    catch { toast.error('Não foi possível atualizar o cadastro.') }
    finally { setChecking(false) }
  }
  async function upload(file, side) {
    if (!file || uploading) return
    if (isLocalMode) { toast.error('Documentos reais não são enviados no modo de demonstração.'); return }
    setUploading(side)
    try {
      const path = await uploadBrokerDocument(file, user.id, side)
      const field = side === 'front' ? 'creci_card_front' : 'creci_card_back'
      const { data, error } = await supabase.from('admin_users').update({ [field]:path }).eq('id',user.id).select('id').single()
      if (error || !data) throw new Error('O arquivo foi enviado, mas não foi possível vinculá-lo ao cadastro. Tente novamente.')
      await refreshProfile()
      toast.success('Documento privado recebido.')
    } catch (error) { toast.error(error.message || 'Não foi possível enviar o documento.') }
    finally { setUploading('') }
  }
  async function exit() {
    try { await logout(); navigate('/admin/login') }
    catch { toast.error('Não foi possível sair. Tente novamente.') }
  }
  return <main className="min-h-screen bg-navy-950 px-6 py-12">
    <div className="max-w-2xl mx-auto"><Link to="/" className="inline-block mb-8"><LogoWordmark size="md" dark /></Link>
      <section className="bg-white rounded-2xl p-6 sm:p-10 border border-warm-200">
        {loading ? <p role="status">Carregando seu cadastro...</p>
        : !user ? <div className="space-y-5"><h1 className="font-serif text-3xl text-navy-900">Continue seu credenciamento</h1><p className="text-warm-600">Confirme seu e-mail e entre na conta para enviar os documentos e acompanhar a análise.</p><Link className="btn btn-primary" to="/admin/login">Entrar na conta</Link></div>
        : !profile ? <div className="space-y-5"><h1 className="font-serif text-3xl text-navy-900">Cadastro em preparação</h1><p className="text-warm-600">Seu acesso foi confirmado, mas o perfil profissional ainda não está disponível. Atualize a situação ou contate a administração pelo formulário do site.</p><button type="button" onClick={refresh} disabled={checking} className="btn btn-primary">Atualizar situação</button><Link to="/contato" className="btn btn-secondary">Falar com a equipe</Link></div>
        : <>
          <Clock size={36} className="text-gold-600 mb-5" />
          <h1 className="font-serif text-3xl text-navy-900">Cadastro em análise</h1>
          <p className="text-warm-600 leading-relaxed mt-4">Olá, {profile.name}. Para concluir sua solicitação, envie a frente e o verso do CRECI. A administração poderá consultar esses arquivos para analisar seu credenciamento.</p>
          {profile.correction_request && <div role="status" className="bg-amber-50 border border-amber-200 rounded-xl p-4 mt-6"><h2 className="font-semibold text-navy-900">Ajuste solicitado pela administração</h2><p className="text-sm text-warm-700 whitespace-pre-wrap mt-2">{profile.correction_request}</p></div>}
          {!isLocalMode && <BrokerPendingDetails key={[profile.id,profile.name,profile.phone,profile.city,profile.creci,profile.creci_uf,profile.creci_type].join('|')} profile={profile} onSaved={refreshProfile} />}
          <div className="grid sm:grid-cols-2 gap-5 mt-8">
            {[['front','Frente do CRECI','creci_card_front'],['back','Verso do CRECI','creci_card_back']].map(([side,label,field]) => <div key={side} className="border border-warm-200 bg-warm-50 rounded-xl p-5 space-y-4">
              <h2 className="font-semibold text-navy-900">{label}</h2>
              {profile[field] && <p className="text-sm text-emerald-800 flex items-center gap-2"><CheckCircle2 size={17} />Documento vinculado</p>}
              {profile[field] && <PrivateDocumentButton path={profile[field]} userId={user.id} />}
              <label className="block text-sm text-navy-900"><span className="flex items-center gap-2 mb-2"><Upload size={16} />{uploading === side ? 'Enviando...' : profile[field] ? 'Enviar substituição' : 'Selecionar documento'}</span><input aria-label={label} type="file" accept="image/jpeg,image/png,image/webp,application/pdf" className="block w-full text-xs text-warm-700" disabled={Boolean(uploading)} onChange={event => { const file=event.target.files?.[0]; event.target.value=''; void upload(file,side) }} /></label>
            </div>)}
          </div>
          <p className="text-xs text-warm-600 mt-4">JPG, PNG, WebP ou PDF, até 5 MB por arquivo. O acesso é privado; links de visualização expiram em até um minuto.</p>
          <p className="text-sm text-warm-600 mt-6">Enviar os documentos não aprova o cadastro automaticamente. A administração precisa conferir os dados e a situação do registro no CRECI antes de liberar o acesso. Nenhum prazo automático de aprovação é prometido.</p>
          <button type="button" onClick={refresh} disabled={checking || Boolean(uploading)} className="btn btn-primary mt-6"><RefreshCw size={16} />{checking ? 'Verificando...' : 'Atualizar situação'}</button>
        </>}
        {user && <button type="button" onClick={exit} className="mt-6 flex gap-2 items-center text-sm text-warm-600"><LogOut size={16} />Sair da conta</button>}
      </section>
    </div>
  </main>
}
