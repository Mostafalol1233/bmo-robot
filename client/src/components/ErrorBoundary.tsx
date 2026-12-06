import { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

/** Friendly BMO error screen instead of a blank client-side exception page. */
export default class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error?.message || '' };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('[BMO] client error:', error, info?.componentStack);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex flex-col items-center justify-center bg-[#0b1e22] p-6 text-center text-[#d7fae2]">
          <h1 className="text-2xl font-black pixel-text mb-4">BMO HAD A GLITCH</h1>
          <p className="mb-2 font-bold">Something went wrong in this screen, friend.</p>
          {this.state.message && (
            <p className="mb-4 text-xs opacity-70 max-w-md break-words">{this.state.message}</p>
          )}
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="px-6 py-3 min-h-[44px] rounded-lg border-2 border-[#2dd4bf] font-bold hover:bg-[#2dd4bf] hover:text-[#03211e]"
          >
            RESTART BMO
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}
