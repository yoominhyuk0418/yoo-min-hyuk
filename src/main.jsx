import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { wedding } from '../wedding.js';
import App from './App.jsx';
import '../styles.css';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App wedding={wedding} />
  </StrictMode>,
);
