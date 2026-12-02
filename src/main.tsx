import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import App from './App'
import { ThemeProvider } from './context/ThemeContext'
import { ToastProvider } from './context/ToastContext'
import { AuthProvider } from './context/AuthContext'
import { CatalogProvider } from './context/CatalogContext'
import { SettingsProvider } from './context/SettingsContext'
import { NotifProvider } from './context/NotifContext'
import './index.css'

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <BrowserRouter>
      <ThemeProvider><ToastProvider><AuthProvider><NotifProvider><SettingsProvider><CatalogProvider><App /></CatalogProvider></SettingsProvider></NotifProvider></AuthProvider></ToastProvider></ThemeProvider>
    </BrowserRouter>
  </React.StrictMode>
)
