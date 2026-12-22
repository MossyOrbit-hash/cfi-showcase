import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'

const redirectedRoute = new URLSearchParams(window.location.search).get('route')
if (redirectedRoute) {
  const basePath = new URL(document.querySelector('base').href).pathname.replace(/\/$/, '')
  const target = `${basePath}${redirectedRoute.startsWith('/') ? redirectedRoute : `/${redirectedRoute}`}`
  window.history.replaceState(null, '', target)
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
