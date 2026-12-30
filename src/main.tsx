import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/bricolage-grotesque';
import '@fontsource-variable/dm-sans';
import '@fontsource-variable/jetbrains-mono';
import 'bootstrap/dist/css/bootstrap.min.css';
import './styles/app.css';
import './styles/login.css';
import App from './App';
import { AuthProvider } from './store/AuthContext';
import { DataProvider } from './store/DataContext';
import { ToastProvider } from './store/ToastContext';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <DataProvider>
      <ToastProvider>
        <AuthProvider>
          <App />
        </AuthProvider>
      </ToastProvider>
    </DataProvider>
  </StrictMode>,
);
