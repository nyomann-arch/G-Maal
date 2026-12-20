import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import React from 'react'
import './index.css'
import App from './App.jsx'

// Gunakan StrictMode hanya di development untuk menghindari double rendering di production
const AppWrapper = import.meta.env.DEV ? StrictMode : React.Fragment;

createRoot(document.getElementById('root')).render(
  <AppWrapper>
    <App />
  </AppWrapper>,
)
