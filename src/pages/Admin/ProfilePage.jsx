import { useState, useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../../lib/supabase'
import { useAuth } from '../../hooks/useAuth'
import { 
  ShieldCheck, 
  ExternalLink, 
  Save, 
  Camera,
  FileCheck
} from 'lucide-react'
import toast from 'react-hot-toast'
import { updateManagedRecord } from '../../lib/api'

export default function ProfilePage() {
  const { user, profile, refreshProfile, isLocalMode } = useAuth()
  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    bio: '',
    city: '',
    avatar_url: '',
    public_profile_enabled: false
  })
  const [saving, setSaving] = useState(false)
  const [uploading, setUploading] = useState(false)
  const operation = useRef('')
  const profileBaseline=useRef(null)

  useEffect(() => {
    if (profile) {
      const fields={
        name: profile.name || '',
        phone: profile.phone || '',
        bio: profile.bio || '',
        city: profile.city || '',
        avatar_url: profile.avatar_url || '',
        public_profile_enabled: Boolean(profile.public_profile_enabled)
      }
      const previous=profileBaseline.current
      profileBaseline.current={id:profile.id,fields}
      // A revalidação recebe mudanças do cadastro sem substituir edições locais.
      // Outra identidade recebe seu próprio formulário; nada é guardado em disco.
      setFormData(current=>!previous||previous.id!==profile.id ? fields : Object.fromEntries(
        Object.entries(fields).map(([field,value])=>[field,Object.is(current[field],previous.fields[field])?value:current[field]])
      ))
    }
  }, [profile])

  const handleAvatarUpload = async (file) => {
    if (!file || operation.current) return
    if (!['image/jpeg','image/png','image/webp'].includes(file.type) || !file.size || file.size > 2 * 1024 * 1024) { toast.error('Selecione JPG, PNG ou WebP de até 2 MB.'); return }
    operation.current = 'upload'
    setUploading(true)
    try {
      if (isLocalMode) {
        const localImage = await new Promise((resolve,reject) => {
          const reader = new FileReader()
          reader.onload = () => resolve(reader.result)
          reader.onerror = () => reject(new Error('Não foi possível ler a foto.'))
          reader.readAsDataURL(file)
        })
        setFormData(prev => ({ ...prev, avatar_url:localImage }))
        toast.success('Foto preparada na demonstração. Salve o perfil neste navegador.')
        return
      }
      const ext = { 'image/jpeg':'jpg','image/png':'png','image/webp':'webp' }[file.type]
      const fileName = `avatar-${crypto.randomUUID()}.${ext}`
      const filePath = `avatars/${user.id}/${fileName}`

      const { error } = await supabase.storage
        .from('property-photos')
        .upload(filePath, file)

      if (error) throw error

      const { data: { publicUrl } } = supabase.storage
        .from('property-photos')
        .getPublicUrl(filePath)

      setFormData(prev => ({ ...prev, avatar_url: publicUrl }))
      toast.success('Foto enviada. Salve o perfil para publicá-la.')
    } catch {
      toast.error('Erro ao enviar foto.')
    } finally {
      operation.current = ''
      setUploading(false)
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (operation.current) return
    operation.current = 'save'
    setSaving(true)
    try {
      const { error } = await updateManagedRecord('admin_users', user.id, {
          name: formData.name,
          phone: formData.phone,
          bio: formData.bio,
          city: formData.city,
          avatar_url: formData.avatar_url,
          public_profile_enabled: formData.public_profile_enabled
        }, isLocalMode)

      if (error) throw error

      await refreshProfile()
      toast.success('Perfil atualizado com sucesso!')
    } catch {
      toast.error('Erro ao salvar alterações.')
    } finally {
      operation.current = ''
      setSaving(false)
    }
  }

  const brokerId = profile?.id || user?.id

  return (
    <div className="max-w-4xl space-y-8">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="font-serif text-3xl font-bold text-navy-900">Meu Perfil Profissional</h1>
          <p className="text-warm-500 text-sm mt-0.5">
            Gerencie suas informações públicas, biografia e foto de exibição no site.
          </p>
        </div>

        {brokerId && formData.public_profile_enabled && (
          <Link
            to={`/corretor/${brokerId}`}
            target="_blank"
            className="btn btn-secondary gap-2 text-xs py-2.5 px-4 bg-white text-navy-900 border-warm-300 hover:border-gold-500 shadow-sm"
          >
            <ExternalLink size={14} className="text-gold-600" />
            Ver Minha Página Pública
          </Link>
        )}
      </div>

      <form onSubmit={handleSubmit} className="bg-white rounded-3xl p-8 shadow-sm border border-warm-200 space-y-8">
        <fieldset disabled={saving} className="space-y-8 min-w-0">
        <legend className="sr-only">Dados do perfil profissional</legend>
        {/* Foto de perfil e resumo */}
        <div className="flex flex-col sm:flex-row items-center gap-6 pb-8 border-b border-warm-200">
          <div className="relative group">
            <img
              src={formData.avatar_url || '/avatar-placeholder.svg'}
              alt={formData.name || 'Corretor'}
              className="w-28 h-28 rounded-2xl object-cover border-2 border-gold-500/50 shadow-md"
            />
            <label className="absolute inset-0 bg-black/60 rounded-2xl flex flex-col items-center justify-center text-white opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 transition cursor-pointer">
              <Camera size={22} />
              <span className="text-[10px] font-semibold mt-1">{uploading ? 'Enviando...' : 'Alterar Foto'}</span>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                aria-label="Foto de perfil"
                disabled={uploading || saving}
                className="sr-only"
                onChange={event => { const file=event.target.files?.[0];event.target.value='';void handleAvatarUpload(file) }}
              />
            </label>
          </div>

          <div className="text-center sm:text-left space-y-1">
            <div className="flex items-center justify-center sm:justify-start gap-2">
              <h2 className="font-serif text-2xl font-bold text-navy-900">{formData.name || 'Nome do Corretor'}</h2>
              <span className="bg-gold-50 text-gold-700 text-xs font-bold px-2 py-0.5 rounded border border-gold-200">
                CRECI-{profile?.creci_uf || 'SP'} {profile?.creci || 'Não informado'}
              </span>
            </div>
            <p className="text-xs text-warm-500">{user?.email}</p>
            <p className="text-xs text-emerald-700 font-medium flex items-center justify-center sm:justify-start gap-1">
              <ShieldCheck size={14} /> Acesso ao painel ativo
            </p>
          </div>
        </div>

        <label className="flex gap-3 items-start text-sm text-navy-900 pb-6"><input type="checkbox" className="mt-1 accent-navy-900" checked={formData.public_profile_enabled} onChange={event => setFormData(previous => ({ ...previous, public_profile_enabled:event.target.checked }))} /><span>Exibir meu perfil profissional no site<p className="text-xs text-warm-600 mt-1">Com o cadastro aprovado, ficam públicos nome, telefone profissional, cidade, CRECI, biografia, foto e imóveis associados. Documentos e e-mail de acesso permanecem privados.</p></span></label>
        {/* Campos Editáveis */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
          <div>
            <label htmlFor="profile-name" className="block text-xs font-semibold text-navy-900 uppercase tracking-wider mb-1.5">
              Nome de Exibição *
            </label>
            <input
              id="profile-name"
              type="text"
              required
              value={formData.name}
              aria-label="Nome de exibição"
              onChange={e => setFormData({...formData, name: e.target.value})}
              className="input-field"
            />
          </div>

          <div>
            <label htmlFor="profile-phone" className="block text-xs font-semibold text-navy-900 uppercase tracking-wider mb-1.5">
              WhatsApp / Telefone *
            </label>
            <input
              id="profile-phone"
              type="tel"
              required
              value={formData.phone}
              onChange={e => setFormData({...formData, phone: e.target.value})}
              placeholder="(12) 99999-9999"
              className="input-field"
            />
          </div>

          <div>
            <label htmlFor="profile-city" className="block text-xs font-semibold text-navy-900 uppercase tracking-wider mb-1.5">
              Cidade Principal de Atuação
            </label>
            <input
              id="profile-city"
              type="text"
              value={formData.city}
              onChange={e => setFormData({...formData, city: e.target.value})}
              placeholder="Taubaté"
              className="input-field"
            />
          </div>

          <div>
            <label htmlFor="profile-avatar-url" className="block text-xs font-semibold text-navy-900 uppercase tracking-wider mb-1.5">
              URL da Foto de Perfil (ou use o botão acima)
            </label>
            <input
              id="profile-avatar-url"
              type="url"
              disabled={uploading || saving}
              value={formData.avatar_url}
              onChange={e => setFormData({...formData, avatar_url: e.target.value})}
              placeholder="https://..."
              className="input-field"
            />
          </div>
        </div>

        <div>
          <label htmlFor="profile-bio" className="block text-xs font-semibold text-navy-900 uppercase tracking-wider mb-1.5">
            Mini Biografia Profissional
          </label>
          <textarea
            id="profile-bio"
            rows={4}
            value={formData.bio}
            onChange={e => setFormData({...formData, bio: e.target.value})}
            placeholder="Conte sua trajetória, tempo de mercado no Vale do Paraíba, nicho de atuação e diferenciais..."
            className="input-field text-sm"
          />
        </div>

        {/* Dados Legais (Somente Leitura) */}
        <div className="bg-warm-50 p-6 rounded-2xl border border-warm-200">
          <h3 className="font-serif text-base font-bold text-navy-900 mb-4 flex items-center gap-2">
            <FileCheck size={18} className="text-gold-500" /> Registro Legal no CRECI
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
            <div>
              <span className="text-warm-500 block">Número do Registro:</span>
              <strong className="text-navy-900 text-sm">{profile?.creci || 'Não informado'}</strong>
            </div>
            <div>
              <span className="text-warm-500 block">Conselho Regional:</span>
              <strong className="text-navy-900 text-sm">CRECI-{profile?.creci_uf || 'SP'}</strong>
            </div>
            <div>
              <span className="text-warm-500 block">Tipo de registro:</span>
              <strong className="text-emerald-700 text-sm capitalize">{profile?.creci_type || 'Definitivo'}</strong>
            </div>
          </div>
          <p className="text-[11px] text-warm-400 mt-4">
            * Para alterações no número do CRECI ou UF, solicite autorização direta à diretoria por motivos de conformidade legal.
          </p>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving || uploading}
            className="btn btn-primary gap-2 py-3 px-8 text-sm font-semibold shadow-md"
          >
            <Save size={16} />
            {saving ? 'Salvando...' : uploading ? 'Aguarde o envio da foto...' : 'Salvar Alterações'}
          </button>
        </div>
        </fieldset>
      </form>
    </div>
  )
}
