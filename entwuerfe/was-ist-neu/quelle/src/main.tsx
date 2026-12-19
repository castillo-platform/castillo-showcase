import React from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App.js';
import { configureToasts } from './foundation/toast.js';
import './foundation/shell.css';
import './foundation/touch.css';
import './foundation/motion.css';
import './foundation/sheet.css';
import './foundation/toast.css';
import './foundation/scroll-edges.css';
import './foundation/design-tokens.css';
import './foundation/design.css';
import './foundation/profile.css';
import './fonts.css';
import './brand.css';
import './app.css';

configureToasts({ undoLabel: 'Rückgängig' });
document.documentElement.dataset.brand = localStorage.getItem('wn.app') ?? 'touren';

const root = document.getElementById('root');
if (!root) throw new Error('Missing #root element');
createRoot(root).render(<React.StrictMode><App /></React.StrictMode>);
