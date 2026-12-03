import { BrowserRouter, Routes, Route, useParams } from 'react-router-dom'
import { HelmetProvider } from 'react-helmet-async'
import { AuthProvider } from './hooks/useSupabaseAuth'
import AgencyProvider from './components/AgencyProvider'
import RouteEffects from './components/RouteEffects'

// Páginas Públicas
import HomePage from './pages/HomePage'
import ListingPage from './pages/ListingPage'
import PropertyDetailPage from './pages/PropertyDetailPage'
import SobrePage from './pages/SobrePage'
import ContatoPage from './pages/ContatoPage'
import StyleGuide from './pages/StyleGuide'
import SejaUmCorretorPage from './pages/SejaUmCorretorPage/index'
import BrokerPublicProfilePage from './pages/BrokerPublicProfilePage/index'
import FavoritosPage from './pages/FavoritosPage/index'
import LegalPage from './pages/LegalPage'
import NotFoundPage from './pages/NotFoundPage'
import WhatsAppFloat from './components/WhatsAppFloat'

// Autenticação e Status
import LoginPage from './pages/Admin/LoginPage'
import RegisterPage from './pages/Admin/RegisterPage'
import ForgotPasswordPage from './pages/Admin/ForgotPasswordPage'
import ResetPasswordPage from './pages/Admin/ResetPasswordPage'
import CadastroEmAnalisePage from './pages/Admin/CadastroEmAnalisePage'
import ContaSuspensaPage from './pages/Admin/ContaSuspensaPage'

// Painel do Corretor e Admin
import AdminRoute from './components/Admin/AdminRoute'
import AdminLayout from './pages/Admin/AdminLayout'
import DashboardPage from './pages/Admin/DashboardPage'
import PropertiesPage from './pages/Admin/PropertiesPage'
import PropertyFormPage from './pages/Admin/PropertyFormPage'
import LeadsPage from './pages/Admin/LeadsPage'
import VisitsPage from './pages/Admin/VisitsPage'
import CommissionsPage from './pages/Admin/CommissionsPage'
import ProfilePage from './pages/Admin/ProfilePage'

// Exclusivo Admin / Dono
import ApprovalsPage from './pages/Admin/ApprovalsPage'
import BrokersManagementPage from './pages/Admin/BrokersManagementPage'
import AgencySettingsPage from './pages/Admin/AgencySettingsPage'
import AuditLogsPage from './pages/Admin/AuditLogsPage'

function PropertyRoute() { const { id } = useParams(); return <PropertyDetailPage key={id} /> }

export default function App() {
  return (
    <HelmetProvider>
      <AuthProvider>
        <AgencyProvider>
        <BrowserRouter>
          <RouteEffects />
          <Routes>
            {/* Rotas Públicas */}
            <Route path="/" element={<HomePage />} />
            <Route path="/imoveis" element={<ListingPage />} />
            <Route path="/imoveis/:id" element={<PropertyRoute />} />
            <Route path="/sobre" element={<SobrePage />} />
            <Route path="/contato" element={<ContatoPage key="contact" />} />
            <Route path="/vender" element={<ContatoPage key="owner" ownerIntake />} />
            <Route path="/seja-um-corretor" element={<SejaUmCorretorPage />} />
            <Route path="/corretor/:id" element={<BrokerPublicProfilePage />} />
            <Route path="/favoritos" element={<FavoritosPage />} />
            <Route path="/privacidade" element={<LegalPage privacy />} />
            <Route path="/termos" element={<LegalPage />} />
            {import.meta.env.DEV && <Route path="/style-guide" element={<StyleGuide />} />}
            
            {/* Rotas de Autenticação & Status */}
            <Route path="/admin/login" element={<LoginPage />} />
            <Route path="/admin/register" element={<RegisterPage />} />
            <Route path="/admin/esqueci-senha" element={<ForgotPasswordPage />} />
            <Route path="/admin/redefinir-senha" element={<ResetPasswordPage />} />
            <Route path="/cadastro-em-analise" element={<CadastroEmAnalisePage />} />
            <Route path="/conta-suspensa" element={<ContaSuspensaPage />} />
            
            {/* Painel Administrativo e CRM do Corretor */}
            <Route path="/admin" element={
              <AdminRoute>
                <AdminLayout />
              </AdminRoute>
            }>
              <Route index element={<DashboardPage />} />
              <Route path="dashboard" element={<DashboardPage />} />
              <Route path="properties" element={<PropertiesPage />} />
              <Route path="properties/new" element={<PropertyFormPage />} />
              <Route path="properties/:id/edit" element={<PropertyFormPage />} />
              <Route path="leads" element={<LeadsPage />} />
              <Route path="visits" element={<VisitsPage />} />
              <Route path="commissions" element={<CommissionsPage />} />
              <Route path="profile" element={<ProfilePage />} />

              {/* Rotas de Gestão (Diretoria / Admin) */}
              <Route path="approvals" element={
                <AdminRoute adminOnly>
                  <ApprovalsPage />
                </AdminRoute>
              } />
              <Route path="brokers" element={
                <AdminRoute adminOnly>
                  <BrokersManagementPage />
                </AdminRoute>
              } />
              <Route path="admins" element={
                <AdminRoute adminOnly>
                  <BrokersManagementPage />
                </AdminRoute>
              } />
              <Route path="settings" element={
                <AdminRoute adminOnly>
                  <AgencySettingsPage />
                </AdminRoute>
              } />
              <Route path="audit" element={
                <AdminRoute adminOnly>
                  <AuditLogsPage />
                </AdminRoute>
              } />
            </Route>

            {/* Página 404 */}
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
          <WhatsAppFloat />
        </BrowserRouter>
        </AgencyProvider>
      </AuthProvider>
    </HelmetProvider>
  )
}
