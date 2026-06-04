
export function chunkText(text: string, maxChars: number = 2000, overlapChars: number = 200): string[] {
  const paragraphs = text.split(/\n\s*\n/);
  const chunks: string[] = [];
  let currentChunk = '';

  for (const p of paragraphs) {
    if (currentChunk.length + p.length > maxChars) {
      if (currentChunk.trim()) {
        chunks.push(currentChunk.trim());
      }
      if (currentChunk.length > overlapChars) {
        let lastPart = currentChunk.substring(currentChunk.length - overlapChars);
        const spaceIdx = lastPart.indexOf(' ');
        if (spaceIdx !== -1) {
          lastPart = lastPart.substring(spaceIdx).trim();
        }
        currentChunk = lastPart + '\n\n' + p;
      } else {
        currentChunk = p;
      }
    } else {
      currentChunk += (currentChunk ? '\n\n' : '') + p;
    }
  }
  
  if (currentChunk.trim()) {
    chunks.push(currentChunk.trim());
  }
  return chunks;
}
