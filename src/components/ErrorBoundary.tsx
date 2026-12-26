import { Component, ErrorInfo, ReactNode } from 'react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || 'Terjadi kesalahan tak terduga saat memuat arena.',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('KI CLASH ARENA UI error:', error, info.componentStack);
  }

  private handleReload = (): void => {
    window.location.reload();
  };

  render(): ReactNode {
    if (this.state.hasError) {
      return (
        <main className="flex h-screen w-screen flex-col items-center justify-center bg-[#090e14] p-6 text-center text-slate-100">
          <div className="max-w-sm rounded-2xl border border-rose-500/40 bg-[#111827] p-6 shadow-2xl">
            <h1 className="font-anime text-xl font-black tracking-wide text-amber-300">
              KI CLASH ARENA
            </h1>
            <p className="mt-2 text-sm font-semibold text-slate-200">
              Gagal menampilkan arena pertarungan.
            </p>
            <p className="mt-2 rounded-lg bg-slate-950/70 px-3 py-2 text-xs text-rose-300">
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={this.handleReload}
              className="mt-4 cursor-pointer rounded-xl bg-amber-400 px-5 py-2 text-xs font-black text-slate-950 transition hover:bg-amber-300 active:scale-95"
            >
              Muat Ulang Game
            </button>
          </div>
        </main>
      );
    }

    return this.props.children;
  }
}
