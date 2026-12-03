import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';

interface ErrorBoundaryState {
  error: Error | null;
}

class RootErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { error };
  }

  render() {
    if (this.state.error) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-[#F3F3F3] p-6 text-[#1A1A1A]">
          <div className="max-w-lg rounded-[8px] border border-[#E2E2E2] bg-white p-6 shadow-sm">
            <h1 className="text-base font-semibold text-red-700">
              Error al iniciar GrafiQuote Studio
            </h1>
            <p className="mt-2 text-xs text-[#5C5C5C]">
              Ocurrió un problema inesperado al cargar la aplicación:
            </p>
            <pre className="mt-3 overflow-x-auto rounded-[4px] bg-[#F9F9F9] p-3 font-mono text-xs text-red-600">
              {this.state.error.message}
            </pre>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-4 rounded-[4px] bg-[#0067C0] px-4 py-2 text-xs font-medium text-white"
            >
              Recargar aplicación
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

createRoot(document.getElementById('root')!).render(
  <RootErrorBoundary>
    <App />
  </RootErrorBoundary>
);
