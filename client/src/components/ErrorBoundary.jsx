import { Component } from 'react';

export class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#FAFAFA] dark:bg-[#09090B] flex flex-col items-center justify-center px-4 text-center">
          <h1 className="text-xl font-semibold text-zinc-900 dark:text-zinc-100">Something went wrong</h1>
          <p className="mt-2 text-sm text-zinc-500 dark:text-zinc-400">
            An unexpected error occurred in the interface.
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="pn-btn-primary mt-5"
          >
            Reload Application
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}
