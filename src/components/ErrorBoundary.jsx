import React from 'react';
import { AlertTriangle, RefreshCw, LogOut, Home } from 'lucide-react';
import { base44 } from '@/api/base44Client';

export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null, errorInfo: null, showDetails: false };
  }

  static getDerivedStateFromError(error) {
    // Ignora warning benigno do ResizeObserver (não é um erro real)
    if (error?.message?.includes('ResizeObserver loop')) {
      return {};
    }
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    if (error?.message?.includes('ResizeObserver loop')) return;
    console.error('ErrorBoundary:', error, errorInfo);
    this.setState({ errorInfo });
  }

  handleReload = () => {
    this.setState({ hasError: false, error: null });
    window.location.reload();
  };

  handleHome = () => {
    this.setState({ hasError: false, error: null });
    window.location.href = '/dashboard';
  };

  handleLogout = () => {
    try { base44.auth.logout(); } catch (e) { /* noop */ }
    this.setState({ hasError: false, error: null });
    window.location.href = '/login';
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-slate-50 p-6">
          <div className="max-w-md w-full bg-white rounded-xl border border-slate-200 shadow-sm p-6 text-center space-y-4">
            <div className="mx-auto w-12 h-12 rounded-full bg-amber-100 flex items-center justify-center">
              <AlertTriangle className="w-6 h-6 text-amber-600" />
            </div>
            <h2 className="text-lg font-semibold text-slate-800">Algo deu errado</h2>
            <p className="text-sm text-slate-500">
              Ocorreu um erro inesperado ao carregar esta página. Tente recarregar ou voltar para o início.
            </p>
            {this.state.error?.message && (
              <div className="w-full mt-2">
                <button
                  onClick={() => this.setState((s) => ({ showDetails: !s.showDetails }))}
                  className="text-xs text-[#E07B39] hover:underline"
                >
                  {this.state.showDetails ? 'Ocultar detalhes' : 'Ver detalhes do erro'}
                </button>
                {this.state.showDetails && (
                  <pre className="mt-2 w-full text-left text-[11px] text-red-600 bg-red-50 border border-red-100 rounded-md p-3 overflow-auto max-h-48 whitespace-pre-wrap break-all">
                    {this.state.error?.message}
                    {'\n\n'}
                    {this.state.error?.stack || this.state.errorInfo?.componentStack}
                  </pre>
                )}
              </div>
            )}
            <div className="flex flex-wrap gap-2 justify-center pt-2">
              <button onClick={this.handleReload} className="inline-flex items-center gap-2 bg-[#E07B39] hover:bg-[#c96a2e] text-white text-sm font-medium px-4 py-2 rounded-md">
                <RefreshCw className="w-4 h-4" /> Recarregar
              </button>
              <button onClick={this.handleHome} className="inline-flex items-center gap-2 border border-slate-300 text-slate-600 hover:bg-slate-100 text-sm font-medium px-4 py-2 rounded-md">
                <Home className="w-4 h-4" /> Início
              </button>
              <button onClick={this.handleLogout} className="inline-flex items-center gap-2 border border-slate-300 text-slate-500 hover:bg-slate-100 text-sm font-medium px-4 py-2 rounded-md">
                <LogOut className="w-4 h-4" /> Sair
              </button>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}