import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource/fraunces/600.css';
import '@fontsource/nunito/400.css';
import '@fontsource/nunito/700.css';
import '@fontsource/jetbrains-mono/400.css';
import '@fontsource/cinzel-decorative/latin-700.css';
import '@fontsource/im-fell-english-sc/latin-400.css';
import './styles/tokens.css';
import './styles/global.css';
import { App } from './App';
import './styles/phone.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
