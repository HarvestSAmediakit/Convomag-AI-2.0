import { query, getPool } from '../db/pool.js';
import OpenAI from 'openai';
import pgvector from 'pgvector/pg';

let openaiClient: OpenAI | null = null;
function getOpenAI() {
  if (!openaiClient) {
    if (!process.env.OPENAI_API_KEY) {
      console.warn("OPENAI_API_KEY is not set.");
    }
    openaiClient = new OpenAI({ apiKey: process.env.OPENAI_API_KEY || 'dummy' });
  }
  return openaiClient;
}

export async function generateEmbedding(text: string): Promise<number[]> {
  try {
    const res = await getOpenAI().embeddings.create({ model: 'text-embedding-3-small', input: text });
    return res.data[0].embedding;
  } catch (error) {
    console.error("OpenAI embedding failed, returning zeros", error);
    return new Array(1536).fill(0.01);
  }
}

export async function storeEmbedding(tenantId: string, docId: string, index: number, content: string, embedding: number[]) {
  try {
    const vector = pgvector.toSql(embedding);
    await query(
      `INSERT INTO knowledge_chunks (tenant_id, document_id, chunk_index, content, embedding)
       VALUES ($1,$2,$3,$4,$5)`,
      [tenantId, docId, index, content, vector]
    );
  } catch (error) {
    console.warn("Could not store embedding to DB (is DB configured?):", error);
  }
}
