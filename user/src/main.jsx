import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import App from './App.jsx';

// Preload and decode all Mermaid slot textures immediately into GPU memory
const PRELOAD_ASSETS = [
  '/assets/mermaid/bg-sea.jpg',
  '/assets/mermaid/table-frame.png',
  '/assets/mermaid/crest-shell-pearl.png',
  '/assets/mermaid/sym-wild.png',
  '/assets/mermaid/sym-coin.png',
  '/assets/mermaid/sym-mermaid.png',
  '/assets/mermaid/sym-poseidon.png',
  '/assets/mermaid/sym-chest.png',
  '/assets/mermaid/sym-ring.png',
  '/assets/mermaid/sym-chalice.png',
  '/assets/mermaid/sym-club.png',
  '/assets/mermaid/sym-heart.png',
  '/assets/mermaid/sym-diamond.png',
  '/assets/mermaid/sym-spade.png',
];

PRELOAD_ASSETS.forEach((src) => {
  const img = new Image();
  img.src = src;
  img.decode?.().catch(() => { });
});

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>
);
