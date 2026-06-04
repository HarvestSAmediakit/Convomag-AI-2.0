/**
 * ConvoMag AI Shadow DOM Embed Script
 * This script allows publishers to embed the ConvoMag AI reader into any website
 * with complete CSS isolation and secure bidirectional synchronization.
 */

(function() {
  class ConvoMagEmbed extends HTMLElement {
    constructor() {
      super();
      this.attachShadow({ mode: 'open' });
    }

    connectedCallback() {
      const magazineId = this.getAttribute('magazine-id');
      const baseUrl = this.getAttribute('base-url') || window.location.origin;
      
      if (!magazineId) {
        console.error('ConvoMag Error: magazine-id attribute is required.');
        return;
      }

      this.render(magazineId, baseUrl);
    }

    render(magazineId, baseUrl) {
      const container = document.createElement('div');
      container.id = 'convomag-root';
      container.style.width = '100%';
      container.style.height = this.getAttribute('height') || '800px';
      container.style.position = 'relative';
      container.style.overflow = 'hidden';
      container.style.borderRadius = '12px';
      container.style.boxShadow = '0 20px 25px -5px rgb(0 0 0 / 0.1), 0 8px 10px -6px rgb(0 0 0 / 0.1)';

      const iframe = document.createElement('iframe');
      iframe.src = `${baseUrl}/v/${magazineId}?embed=true`;
      iframe.style.width = '100%';
      iframe.style.height = '100%';
      iframe.style.border = 'none';
      iframe.setAttribute('allow', 'camera; microphone; geolocation; fullscreen');
      iframe.title = 'ConvoMag AI Reader';

      // Inject into Shadow DOM
      this.shadowRoot.innerHTML = `
        <style>
          :host {
            display: block;
            width: 100%;
            margin: 2rem 0;
          }
          #convomag-root {
            transition: transform 0.3s ease;
          }
          #convomag-root:hover {
            transform: translateY(-2px);
          }
        </style>
      `;
      this.shadowRoot.appendChild(container);
      container.appendChild(iframe);
    }
  }

  // Register the custom element
  if (!customElements.get('convomag-reader')) {
    customElements.define('convomag-reader', ConvoMagEmbed);
  }
})();
