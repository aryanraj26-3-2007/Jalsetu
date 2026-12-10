import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error.message || 'An unexpected error occurred.',
    };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-[#f8fbff] p-6">
          <div className="max-w-md w-full bg-white border border-[#cfe0f2] rounded-2xl p-6 text-center shadow-sm">
            <h1 className="font-display text-2xl font-bold text-[#0b3a86]">
              Something went wrong
            </h1>
            <p className="mt-2 text-sm text-[#4a6f9c] break-words">
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-5 px-5 py-2.5 rounded-xl bg-[#0b3a86] text-white text-sm font-semibold hover:bg-[#082d69]"
            >
              Reload JalSetu
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
