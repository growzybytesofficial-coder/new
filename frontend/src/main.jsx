import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.jsx'
import './index.css'

// Keep old/shared account links such as /#account working with HashRouter,
// which expects /#/account.
if (window.location.hash && !window.location.hash.startsWith('#/')) {
  const legacyRoute = window.location.hash.slice(1).replace(/^\/+/, '')
  if (legacyRoute) {
    window.history.replaceState(
      null,
      '',
      `${window.location.pathname}${window.location.search}#/${legacyRoute}`
    )
  }
}

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
)
