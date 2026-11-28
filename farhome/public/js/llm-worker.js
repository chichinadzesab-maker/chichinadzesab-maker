// Runs VEGA's local AI model (WebLLM) in a background thread so the game never stutters.
import { WebWorkerMLCEngineHandler } from '/vendor/web-llm.js';
const handler = new WebWorkerMLCEngineHandler();
self.onmessage = (msg) => handler.onmessage(msg);
