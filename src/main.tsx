import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';

// ConvoMag Architectural Blueprint: Impenetrable UI Encapsulation
// Mounting the app inside a Shadow DOM prevents CSS leaks and conflicts with publisher sites.
const rootElement = document.getElementById('root')!;
const shadow = rootElement.attachShadow({ mode: 'open' });

// Create a container inside shadow root
const container = document.createElement('div');
container.id = 'convomag-shadow-container';
shadow.appendChild(container);

// In a real production environment, we would inject the styles into the shadow root.
// For this environment, we'll ensure styles are handled.
const styleSheet = document.createElement('style');
styleSheet.textContent = `
  :host { all: initial; display: block; }
  #convomag-shadow-container { width: 100%; height: 100%; }
`;
shadow.appendChild(styleSheet);

// Re-inject main stylesheets into shadow root (approximate for dev)
// In production, Vite would handle this via a custom plugin or automated injection.
const syncStyles = () => {
  // Remove previously cloned styles to prevent build-up
  shadow.querySelectorAll('.cloned-style').forEach(el => el.remove());

  document.querySelectorAll('style, link[rel="stylesheet"]').forEach(s => {
    try {
      if (s.tagName === 'STYLE') {
        const styleElement = s as HTMLStyleElement;
        const clone = document.createElement('style');
        clone.classList.add('cloned-style');
        
        // Prefer textContent but fall back to cssRules if textContent is empty
        // This is crucial for dynamically added rules in some environments
        if (styleElement.textContent && styleElement.textContent.trim()) {
          clone.textContent = styleElement.textContent;
        } else if (styleElement.sheet) {
          try {
            clone.textContent = Array.from(styleElement.sheet.cssRules)
              .map(rule => rule.cssText)
              .join('\n');
          } catch (e) {
            // If cross-origin or other restriction, just copy textContent
            clone.textContent = styleElement.textContent || '';
          }
        }
        shadow.appendChild(clone);
      } else {
        const clone = s.cloneNode(true) as HTMLElement;
        clone.classList.add('cloned-style');
        shadow.appendChild(clone);
      }
    } catch (e) {
      console.error("Style sync error: ", e);
    }
  });
};

// Initial sync
syncStyles();

// Dynamically monitor head mutations to ensure dynamic Tailwind / Vite styles are copied to the Shadow DOM
const observer = new MutationObserver((mutations) => {
  let hasNewStyle = false;
  for (const mutation of mutations) {
    for (const addedNode of Array.from(mutation.addedNodes)) {
      if (
        addedNode.nodeName === "STYLE" ||
        (addedNode.nodeName === "LINK" && (addedNode as HTMLElement).getAttribute("rel") === "stylesheet")
      ) {
        hasNewStyle = true;
        break;
      }
    }
    if (hasNewStyle) break;
  }
  if (hasNewStyle) {
    syncStyles();
  }
});

observer.observe(document.head, { childList: true, subtree: true });

createRoot(container).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
