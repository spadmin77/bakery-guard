import {startBranding} from "./lib/branding";
import React from 'react';
import ReactDOM from 'react-dom/client';
import { App } from './App';
import './index.css';
import './design.css';
import { registerSW } from 'virtual:pwa-register';

// Automatically register and update the service worker
document.title=import.meta.env.VITE_BUSINESS_NAME
registerSW({ immediate: true });
startBranding();

ReactDOM.createRoot(document.getElementById('root') as HTMLElement).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
