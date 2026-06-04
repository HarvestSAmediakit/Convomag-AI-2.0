(function() {
  const container = document.getElementById('convomag-ai');
  if (!container) return;

  const magazineId = container.getAttribute('data-magazine-id');
  if (!magazineId) {
    console.error('ConvoMag Embed: missing data-magazine-id attribute');
    return;
  }

  const iframe = document.createElement('iframe');
  // Need to point back to the app domain. For demo, we just use relative path or domain
  iframe.src = `https://ais-pre-uyveqre4umbuulttrhqa4l-575706883061.europe-west2.run.app/embed?magazineId=${magazineId}`;
  iframe.style.width = '100%';
  iframe.style.height = '600px';
  iframe.style.border = 'none';

  container.appendChild(iframe);
})();
