import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import BookingPage from './BookingPage.jsx'

// /#book is the guest booking page; everything else is the host stand
const Page = window.location.hash === '#book' ? BookingPage : App
window.addEventListener('hashchange', () => window.location.reload())

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <Page />
  </StrictMode>,
)
