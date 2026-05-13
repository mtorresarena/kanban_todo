import React from 'react'
import ReactDOM from 'react-dom/client'
import { waitForDb } from './db/dal'
import App from './App'
import './styles/index.css'

// Wait for SQLite Worker to be ready before rendering
waitForDb().then(() => {
    ReactDOM.createRoot(document.getElementById('root')!).render(
        <React.StrictMode>
            <App />
        </React.StrictMode>
    )
})
