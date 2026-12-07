import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { wedding } from '../wedding.js';
import App from './App.jsx';
import '../styles.css';

document.title = `${wedding.groom} · ${wedding.bride}의 청첩장`;

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App wedding={wedding} />
  </StrictMode>,
);
