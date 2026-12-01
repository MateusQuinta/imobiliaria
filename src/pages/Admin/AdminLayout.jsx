import { Outlet } from 'react-router-dom'
import Sidebar from '../../components/Admin/Sidebar'
import { useAuth } from '../../hooks/useAuth'

export default function AdminLayout() {
  const { logout, isLocalMode } = useAuth()

  return (
    <div className="flex flex-col md:flex-row min-h-screen bg-warm-50">
      <Sidebar onLogout={logout} />
      <main className="flex-1 min-w-0 p-4 sm:p-8 overflow-x-hidden">
        {isLocalMode && <p className="mb-5 rounded-xl border border-gold-200 bg-gold-50 px-4 py-3 text-xs text-navy-900">Demonstração local: alterações ficam neste navegador. Contatos, arquivos e usuários não são enviados a um servidor.</p>}
        <Outlet />
      </main>
    </div>
  )
}
