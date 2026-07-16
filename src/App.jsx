import { Toaster } from "@/components/ui/toaster"
import { QueryClientProvider } from '@tanstack/react-query'
import { queryClientInstance } from '@/lib/query-client'
import { BrowserRouter as Router, Route, Routes } from 'react-router-dom';
import PageNotFound from './lib/PageNotFound';
import { AuthProvider, useAuth } from '@/lib/AuthContext';
import UserNotRegisteredError from '@/components/UserNotRegisteredError';
import ScrollToTop from './components/ScrollToTop';
import Layout from './components/Layout';
import Dashboard from './pages/Dashboard';
import Empreendimentos from './pages/Empreendimentos';
import NovoEmpreendimento from './pages/NovoEmpreendimento';
import EmpreendimentoDetail from './pages/EmpreendimentoDetail';
import Estoque from './pages/Estoque';
import Compradores from './pages/Compradores';
import Fornecedores from './pages/Fornecedores';
import Propostas from './pages/Propostas';
import Contratos from './pages/Contratos';
import ExtratoContrato from './pages/ExtratoContrato';
import Parcelas from './pages/Parcelas';
import Financeiro from './pages/Financeiro';
import Indices from './pages/Indices';
import Agenda from './pages/Agenda';
import Relatorios from './pages/Relatorios';
import ImportarNotas from './pages/ImportarNotas';
import FasesObra from './pages/FasesObra';
import Empresas from './pages/Empresas';
import Usuarios from './pages/Usuarios';
import Assinatura from './pages/Assinatura';
import GestaoAssinaturas from './pages/GestaoAssinaturas';
import LimpezaDados from './pages/LimpezaDados';
import CadastroEmpresa from './pages/CadastroEmpresa';
import Landing from './pages/Landing';

const AuthenticatedApp = () => {
  const { isLoadingAuth, isLoadingPublicSettings, authError, navigateToLogin } = useAuth();

  // Show loading spinner while checking app public settings or auth
  if (isLoadingPublicSettings || isLoadingAuth) {
    return (
      <div className="fixed inset-0 flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-slate-200 border-t-slate-800 rounded-full animate-spin"></div>
      </div>
    );
  }

  // Handle authentication errors
  if (authError) {
    if (authError.type === 'user_not_registered') {
      return <UserNotRegisteredError />;
    } else if (authError.type === 'auth_required') {
      // Redirect to login automatically
      navigateToLogin();
      return null;
    }
  }

  // Render the main app
  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route element={<Layout />}>
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/empreendimentos" element={<Empreendimentos />} />
        <Route path="/novo-empreendimento" element={<NovoEmpreendimento />} />
        <Route path="/empreendimentos/:id" element={<EmpreendimentoDetail />} />
        <Route path="/estoque" element={<Estoque />} />
        <Route path="/compradores" element={<Compradores />} />
        <Route path="/fornecedores" element={<Fornecedores />} />
        <Route path="/propostas" element={<Propostas />} />
        <Route path="/contratos" element={<Contratos />} />
        <Route path="/contratos/:id/extrato" element={<ExtratoContrato />} />
        <Route path="/parcelas" element={<Parcelas />} />
        <Route path="/financeiro" element={<Financeiro />} />
        <Route path="/indices" element={<Indices />} />
        <Route path="/agenda" element={<Agenda />} />
        <Route path="/relatorios" element={<Relatorios />} />
        <Route path="/importar-notas" element={<ImportarNotas />} />
        <Route path="/fases-obra" element={<FasesObra />} />
        <Route path="/empresas" element={<Empresas />} />
        <Route path="/usuarios" element={<Usuarios />} />
        <Route path="/assinatura" element={<Assinatura />} />
        <Route path="/gestao-assinaturas" element={<GestaoAssinaturas />} />
        <Route path="/limpeza-dados" element={<LimpezaDados />} />
      </Route>
      <Route path="/cadastro-empresa" element={<CadastroEmpresa />} />
      <Route path="*" element={<PageNotFound />} />
    </Routes>
  );
};


function App() {

  return (
    <AuthProvider>
      <QueryClientProvider client={queryClientInstance}>
        <Router>
          <ScrollToTop />
          <AuthenticatedApp />
        </Router>
        <Toaster />
      </QueryClientProvider>
    </AuthProvider>
  )
}

export default App