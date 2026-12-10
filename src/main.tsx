import React, { Component, type ReactNode } from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './style.css';
import './travel.css';
class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    if (this.state.failed)
      return (
        <main className="crash-screen">
          <h1>Let’s get you back on track.</h1>
          <p>Awaywell hit an unexpected problem. Your saved browser data has not been cleared.</p>
          <button onClick={() => location.reload()}>Reload Awaywell</button>
          <button
            onClick={() => {
              const blob = new Blob([localStorage.getItem('awaywell.v1') || '{}'], {
                type: 'application/json',
              });
              const a = document.createElement('a');
              a.href = URL.createObjectURL(blob);
              a.download = 'awaywell-recovery.json';
              a.click();
            }}
          >
            Download saved data
          </button>
        </main>
      );
    return this.props.children;
  }
}
ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </React.StrictMode>,
);

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`).catch(() => {
      /* Offline cache is optional; the online application still works. */
    });
  });
}
