/* Anthropic (/messages) */

import { parseModels } from './model-list.js';

const invalid = (r) => r.res.status === 400 || r.res.status === 422;

export const anthropic = {
  label: 'Anthropic (/messages)',
  authHeaders: (c) => ({ 'x-api-key': c.apiKey, 'anthropic-version': '2023-06-01', 'anthropic-dangerous-direct-browser-access': 'true' }),
  modelsPath: '/models',
  parseModels,
  noThink: () => ({}),
  path: () => '/messages',
  body({ c, system, prompt, images, stream, minimal, maxTokens }) {
    const content = images.length
      ? [...images.map((im) => ({ type: 'image', source: { type: 'base64', media_type: im.mime, data: im.data } })), { type: 'text', text: prompt }]
      : prompt;
    const b = { model: c.model, max_tokens: maxTokens || 1024, system };
    if (!minimal) b.temperature = 0.3;
    b.messages = [{ role: 'user', content }];
    if (stream) b.stream = true;
    return b;
  },
  rejects: { stream: invalid, think: () => false, params: (r) => r.res.status === 400 && /temperature/i.test(r.text) }
};
