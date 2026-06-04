import fs from 'fs/promises';
import { chunkText } from '../utils/chunker.js';

export async function parsePdf(filePath: string) {
  try {
    const buffer = await fs.readFile(filePath);
    
    // Dynamic import to avoid module issues based on previous pdf-parse problems
    const pdfParseModule = await import('pdf-parse').catch(() => null);
    if (!pdfParseModule) {
      throw new Error("pdf-parse module load failed");
    }
    
    const pdf = pdfParseModule.default || pdfParseModule;
    const data = await pdf(buffer);
    
    // Break into chunks
    const rawChunks = chunkText(data.text);
    const chunks = rawChunks.map((c, i) => ({ index: i, content: c }));
    
    return { docId: Date.now().toString(), chunks };
  } catch (error) {
    console.error("PDF Parsing error:", error);
    throw error;
  }
}
