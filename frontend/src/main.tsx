import React from 'react';
import ReactDOM from 'react-dom/client';
import { App } from './App';
import { I18nProvider } from './i18n';
import './styles/tokens.css';
import './styles/layout.css';
import './styles/modules.css';
import { NoirKeyboardProvider } from './ui/NoirKeyboard';
import { ThemeProvider } from './ui/ThemeProvider';

if ('serviceWorker' in navigator) {
  if (import.meta.env.PROD) {
    window.addEventListener('load', () => {
      navigator.serviceWorker
        .register(`${import.meta.env.BASE_URL}sw.js`)
        .catch(() => {});
    });
  } else {
    navigator.serviceWorker.getRegistrations().then((regs) => {
      regs.forEach((r) => r.unregister());
    });
  }
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <ThemeProvider>
      <I18nProvider>
        <NoirKeyboardProvider>
          <App />
        </NoirKeyboardProvider>
      </I18nProvider>
    </ThemeProvider>
  </React.StrictMode>
);
