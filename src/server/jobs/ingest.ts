import { Queue, Worker } from 'bullmq';
import { getRedis } from '../redis/isolation.js';
import { parsePdf } from '../services/pdfParser.js';
import { storeEmbedding, generateEmbedding } from '../services/embeddings.js';

let ingestQueueInstance: Queue | null = null;

export function getIngestQueue() {
  const connection = getRedis();
  if (!connection) {
    console.warn("No Redis connection, queue will not run.");
    return null;
  }
  
  if (!ingestQueueInstance) {
    ingestQueueInstance = new Queue('ingest', { connection: connection as any });

    new Worker('ingest', async job => {
      if (job.name === 'parse-pdf') {
        const { filePath, tenantId } = job.data;
        console.log(`Processing pdf: ${filePath} for tenant: ${tenantId}`);
        const result = await parsePdf(filePath);
        for (const chunk of result.chunks) {
          const embedding = await generateEmbedding(chunk.content);
          await storeEmbedding(tenantId, result.docId, chunk.index, chunk.content, embedding);
        }
      }
    }, { connection: connection as any });
  }
  return ingestQueueInstance;
}
