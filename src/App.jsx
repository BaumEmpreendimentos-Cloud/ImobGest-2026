import { Toaster } from "@/components/ui/toaster"
import { QueryClientProvider } from '@tanstack/react-query'
import { queryClientInstance } from '@/lib/query-client'
import { BrowserRouter as Router, Route, Routes, Navigate } from 'react-router-dom';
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
import FluxoCaixa from './pages/FluxoCaixa';
import GestaoCapital from './pages/GestaoCapital';
import GestaoPatrimonial from './pages/GestaoPatrimonial';
import Indices from './pages/Indices';
import Agenda from './pages/Agenda';
import Diario from './pages/Diario';
import Canais from './pages/Canais';
import Relatorios from './pages/Relatorios';
import CustosMateriaisFornecedor from './pages/CustosMateriaisFornecedor';
import RelatorioCustos from './pages/RelatorioCustos';
import ImportarNotas from './pages/ImportarNotas';
import ImportarLancamentos from './pages/ImportarLancamentos';
import ImportarFornecedores from './pages/ImportarFornecedores';
import Importacoes from './pages/Importacoes';
import NotasFiscais from './pages/NotasFiscais';
import ImportarCapital from './pages/ImportarCapital';
import FasesObra from './pages/FasesObra';
import Materiais from './pages/Materiais';
import EstoqueMateriais from './pages/EstoqueMateriais';
import Empresas from './pages/Empresas';
import Usuarios from './pages/Usuarios';
import Assinatura from './pages/Assinatura';
import GestaoAssinaturas from './pages/GestaoAssinaturas';
import LimpezaDados from './pages/LimpezaDados';
import Comunicacao from './pages/Comunicacao';
import OrcamentoProjeto from './pages/OrcamentoProjeto';
import ControlesAuxiliares from './pages/ControlesAuxiliares';
import ArquivosProjeto from './pages/ArquivosProjeto';
import ProjetoAluguelDetail from './pages/ProjetoAluguelDetail';
import CadastroEmpresa from './pages/CadastroEmpresa';
import CompletarCadastroEmpresa from './pages/CompletarCadastroEmpresa';
import Landing from './pages/Landing';
import Login from './pages/Login';
import Register from './pages/Register';
import ForgotPassword from './pages/ForgotPassword';
import ResetPassword from './pages/ResetPassword';
import ProtectedRoute from './components/ProtectedRoute';
import ErrorBoundary from './components/ErrorBoundary';
import { WifiOff, RefreshCw } from 'lucide-react';
import { ThemeProvider } from 'next-themes';

const NetworkErrorScreen = ({ onRetry }) => (
  <div className="min-h-screen flex items-center justify-center bg-slate-50 p-6">
    <div className="max-w-md w-full bg-white rounded-xl border border-slate-200 shadow-sm p-6 text-center space-y-4">
      <div className="mx-auto w-12 h-12 rounded-full bg-red-100 flex items-center justify-center">
        <WifiOff className="w-6 h-6 text-red-500" />
      </div>
      <h2 className="text-lg font-semibold text-slate-800">Sem conexão</h2>
      <p className="text-sm text-slate-500">
        Não foi possível conectar ao servidor. Verifique sua internet e tente novamente.
      </p>
      <button onClick={onRetry} className="inline-flex items-center gap-2 bg-[#E07B39] hover:bg-[#c96a2e] text-white text-sm font-medium px-4 py-2 rounded-md">
        <RefreshCw className="w-4 h-4" /> Tentar novamente
      </button>
    </div>
  </div>
);

const AuthenticatedApp = () => {
  const { isLoadingAuth, isLoadingPublicSettings, authError, navigateToLogin, checkAppState } = useAuth();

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
      return <Navigate to="/login?expirado=1" replace />;
    } else if (authError.type === 'network') {
      return <NetworkErrorScreen onRetry={() => checkAppState()} />;
    }
  }

  // Render the main app
  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/forgot-password" element={<ForgotPassword />} />
      <Route path="/reset-password" element={<ResetPassword />} />
      <Route element={<ProtectedRoute unauthenticatedElement={<Navigate to="/login" replace />} />}>
        <Route element={<Layout />}>
          <Route path="/completar-cadastro" element={<CompletarCadastroEmpresa />} />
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
        <Route path="/fluxo-caixa" element={<FluxoCaixa />} />
        <Route path="/gestao-capital" element={<GestaoCapital />} />
        <Route path="/gestao-patrimonial" element={<GestaoPatrimonial />} />
        <Route path="/indices" element={<Indices />} />
        <Route path="/agenda" element={<Agenda />} />
        <Route path="/diario" element={<Diario />} />
        <Route path="/canais" element={<Canais />} />
        <Route path="/relatorios" element={<Navigate to="/dashboard" replace />} />
        <Route path="/custos-materiais/:empreendimentoId" element={<CustosMateriaisFornecedor />} />
        <Route path="/relatorio-custos" element={<RelatorioCustos />} />
        <Route path="/importar-notas" element={<ImportarNotas />} />
        <Route path="/importar-lancamentos" element={<ImportarLancamentos />} />
        <Route path="/importar-fornecedores" element={<ImportarFornecedores />} />
        <Route path="/importacoes" element={<Importacoes />} />
        <Route path="/notas-fiscais" element={<NotasFiscais />} />
        <Route path="/importar-capital" element={<ImportarCapital />} />
        <Route path="/fases-obra" element={<FasesObra />} />
        <Route path="/materiais" element={<Materiais />} />
        <Route path="/estoque-materiais" element={<EstoqueMateriais />} />
        <Route path="/empresas" element={<Empresas />} />
        <Route path="/usuarios" element={<Usuarios />} />
        <Route path="/assinatura" element={<Assinatura />} />
        <Route path="/gestao-assinaturas" element={<GestaoAssinaturas />} />
        <Route path="/limpeza-dados" element={<LimpezaDados />} />
        <Route path="/comunicacao" element={<Comunicacao />} />
        <Route path="/orcamento-projeto" element={<OrcamentoProjeto />} />
        <Route path="/controles-auxiliares/:empreendimentoId" element={<ControlesAuxiliares />} />
        <Route path="/arquivos-projeto" element={<ArquivosProjeto />} />
        <Route path="/empreendimentos/:id/aluguel" element={<ProjetoAluguelDetail />} />
        </Route>
      </Route>
      <Route path="/cadastro-empresa" element={<CadastroEmpresa />} />
      <Route path="*" element={<PageNotFound />} />
    </Routes>
  );
};


function App() {

  return (
    <ThemeProvider attribute="class" defaultTheme="system">
    <AuthProvider>
      <QueryClientProvider client={queryClientInstance}>
        <Router>
          <ScrollToTop />
          <ErrorBoundary>
            <AuthenticatedApp />
          </ErrorBoundary>
        </Router>
        <Toaster />
      </QueryClientProvider>
    </AuthProvider>
    </ThemeProvider>
  )
}

export default App