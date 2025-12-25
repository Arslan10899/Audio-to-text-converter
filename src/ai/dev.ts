import { config } from 'dotenv';
config();

import '@/ai/flows/transcribe-audio-to-text.ts';
import '@/ai/flows/summarize-long-transcripts.ts';