import { ElevenLabsClient } from '@elevenlabs/elevenlabs-js';
import OpenAI from 'openai';

let eleven: ElevenLabsClient | null = null;
let openai: OpenAI | null = null;

export async function generatePodcast(content: string) {
  if (!eleven && process.env.ELEVENLABS_API_KEY) {
    eleven = new ElevenLabsClient({ apiKey: process.env.ELEVENLABS_API_KEY });
  }
  if (!openai && process.env.OPENAI_API_KEY) {
    openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
  }

  if (!eleven || !openai) {
    throw new Error("ElevenLabs or OpenAI API keys are not set.");
  }

  const script = await openai.chat.completions.create({
    model: 'gpt-4o',
    messages: [{ role: 'system', content: 'Create a short podcast script for the given text.' }, { role: 'user', content }]
  });
  
  const textScript = script.choices[0].message.content || 'No script generated';

  const audioStream = await eleven.textToSpeech.convert('pMsXgVXv3BLzUgSXRplE', { // Default voice ID handling
    text: textScript,
    modelId: 'eleven_multilingual_v2'
  });
  
  // You would typically return a stream or buffer here
  return audioStream;
}
