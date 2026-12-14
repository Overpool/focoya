import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import './index.css'
import App from './App'
import { IdiomaProvider } from './lib/i18n'
import { AuthProvider } from './lib/auth'
import { supabaseConfigurado } from './lib/supabase'
import ConfigFaltante from './pages/ConfigFaltante'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <IdiomaProvider>
      {supabaseConfigurado ? (
        <AuthProvider>
          <BrowserRouter>
            <App />
          </BrowserRouter>
        </AuthProvider>
      ) : (
        <ConfigFaltante />
      )}
    </IdiomaProvider>
  </StrictMode>,
)
