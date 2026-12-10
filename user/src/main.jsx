import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import App from './App.jsx';

// Preload and decode all Mermaid slot textures immediately into GPU memory
const PRELOAD_ASSETS = [
  '/assets/mermaid/bg-sea.webp',
  '/assets/mermaid/table-frame.webp',
  '/assets/mermaid/crest-shell-pearl.webp',
  '/assets/mermaid/sym-wild.webp',
  '/assets/mermaid/sym-coin.webp',
  '/assets/mermaid/sym-mermaid.webp',
  '/assets/mermaid/sym-poseidon.webp',
  '/assets/mermaid/sym-chest.webp',
  '/assets/mermaid/sym-ring.webp',
  '/assets/mermaid/sym-chalice.webp',
  '/assets/mermaid/sym-club.webp',
  '/assets/mermaid/sym-heart.webp',
  '/assets/mermaid/sym-diamond.webp',
  '/assets/mermaid/sym-spade.webp',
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
