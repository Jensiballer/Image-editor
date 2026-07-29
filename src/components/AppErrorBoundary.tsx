"use client";

import { Component, type ErrorInfo, type ReactNode } from "react";

interface Props {
  children: ReactNode;
  title?: string;
  fallbackMessage?: string;
}

interface State {
  hasError: boolean;
  message: string | null;
}

export class AppErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false, message: null };

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error.message || "An unexpected error occurred.",
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error("[AppErrorBoundary]", error, info.componentStack);
  }

  private handleReset = () => {
    this.setState({ hasError: false, message: null });
  };

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <div
        role="alert"
        className="mx-auto my-16 max-w-lg rounded-3xl bg-white/90 p-8 text-center shadow-lg ring-1 ring-rose-200"
      >
        <h2 className="font-[family-name:var(--font-display)] text-2xl text-slate-900">
          {this.props.title ?? "Something went wrong"}
        </h2>
        <p className="mt-3 text-sm leading-relaxed text-slate-600">
          {this.props.fallbackMessage ??
            "The interface hit an unexpected error. You can try again without losing your place."}
        </p>
        {this.state.message ? (
          <p className="mt-3 rounded-xl bg-rose-50 px-3 py-2 font-mono text-xs text-rose-700">
            {this.state.message}
          </p>
        ) : null}
        <button
          type="button"
          onClick={this.handleReset}
          className="mt-6 inline-flex items-center justify-center rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-500"
        >
          Try again
        </button>
      </div>
    );
  }
}
