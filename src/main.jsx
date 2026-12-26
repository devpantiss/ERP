import "./mock-db/demoWorkspace.js"
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import './theme/roleThemes.css'
import './theme/workspace.css'
import './theme/workspaceLayout.css'
import './theme/innerPages.css'
import './theme/workspaceRevamp.css'
import App from './App.jsx'
import './theme/brand.css'
import './theme/finish.css'
import './theme/workspaceFinish.css'
import './features/employee-performance/dashboardCards.css'
import "leaflet/dist/leaflet.css";


createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
