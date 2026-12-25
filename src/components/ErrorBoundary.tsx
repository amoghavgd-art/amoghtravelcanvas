import React from 'react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    let display = error.message || 'An unexpected error occurred.';
    try {
      const parsed = JSON.parse(error.message) as { error?: string; operationType?: string };
      if (parsed.error && parsed.operationType) {
        display = `Storage action (${parsed.operationType}) failed: ${parsed.error}`;
      }
    } catch {
      // Plain error message
    }
    return { hasError: true, message: display };
  }

  componentDidCatch(error: Error) {
    console.error('DriftCanvas ErrorBoundary caught:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-[#FAF9F6] text-[#1A1A1A] p-8">
          <div className="max-w-md w-full border border-[#E5DFD5] bg-white rounded-2xl p-8 space-y-4">
            <h1 className="font-serif text-3xl font-medium">A brief detour.</h1>
            <p className="text-sm text-[#665F56] leading-relaxed">{this.state.message}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-5 py-2.5 text-sm font-medium bg-[#E05A47] text-white rounded-full hover:bg-[#C84836] transition-colors cursor-pointer"
            >
              Reload DriftCanvas
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
