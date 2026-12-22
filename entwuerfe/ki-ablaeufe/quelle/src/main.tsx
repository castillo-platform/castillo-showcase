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
import './fonts.css';
import './brand.css';
import './ki.css';

configureToasts({ undoLabel: 'Rückgängig' });
createRoot(document.getElementById('root')!).render(<React.StrictMode><App /></React.StrictMode>);
