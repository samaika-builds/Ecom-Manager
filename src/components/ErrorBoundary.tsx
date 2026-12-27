import React from 'react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  State
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error?.message || 'An unexpected error occurred.',
    };
  }

  componentDidCatch(error: Error) {
    console.error('UI ErrorBoundary caught:', error);
  }

  render() {
    if (this.state.hasError) {
      let readable = this.state.message;
      try {
        const parsed = JSON.parse(this.state.message) as {
          error?: string;
          operationType?: string;
          path?: string;
        };
        if (parsed.error) {
          readable = `${parsed.error}${parsed.path ? ` (${parsed.operationType} on ${parsed.path})` : ''}`;
        }
      } catch {
        // Not a JSON error payload
      }
      return (
        <div className="min-h-screen bg-[#F4EFE7] flex items-center justify-center p-6">
          <div className="max-w-lg w-full bg-[#FFFDF9] border border-[#E2D8C7] rounded-xl p-8">
            <h1 className="text-xl font-semibold text-[#2B231D] mb-2">
              Unable to load workspace
            </h1>
            <p className="text-sm text-[#5C4E41] mb-6 break-words">{readable}</p>
            <button
              onClick={() => window.location.reload()}
              className="px-4 py-2 text-sm font-medium bg-[#2F4F42] text-[#FFFDF9] rounded-lg hover:bg-[#233C32] transition-colors cursor-pointer"
            >
              Reload Ecom Manager
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
