
export function dotProduct(a: number[], b: number[]): number {
  return a.reduce((sum, val, i) => sum + val * (b[i] || 0), 0);
}
export function magnitude(a: number[]): number {
  return Math.sqrt(a.reduce((sum, val) => sum + val * val, 0));
}
export function cosineSimilarity(a: number[], b: number[]): number {
  const magA = magnitude(a);
  const magB = magnitude(b);
  if (magA === 0 || magB === 0) return 0;
  return dotProduct(a, b) / (magA * magB);
}
export function matchChunksByKeyword(chunks: Array<{ chunk_index: number; content: string }>, queryText: string) {
  const words = queryText.toLowerCase().split(/\s+/).filter(w => w.length > 2);
  if (words.length === 0) return chunks.slice(0, 4);
  const scored = chunks.map(c => {
    let score = 0;
    const contentLower = c.content.toLowerCase();
    words.forEach(w => {
      if (contentLower.includes(w)) {
        score += 1;
        const matches = contentLower.match(new RegExp('\\b' + w.replace(/[-\/\\^+?.()|[\]{}]/g, '\\\\$&') + '\\b', 'g'));
        if (matches) score += matches.length * 2;
      }
    });
    return { ...c, score };
  });
  return scored.sort((a, b) => b.score - a.score).slice(0, 4);
}
