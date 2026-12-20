window.FL_API = (function () {
  function sanitizeKey(raw) {
    let s = String(raw || '')
      .replace(/[\u200B-\u200D\uFEFF\r\n]/g, '')
      .trim();
    // Strip accidental copy-paste prefixes like "groq api :", "gemini api :", "API_KEY=", "Bearer "
    s = s.replace(/^(?:groq|gemini|openai|anthropic|openrouter|mistral|deepseek|api)[_\s-]*(?:api)?[_\s-]*(?:key)?\s*[:=]\s*/i, '');
    s = s.replace(/^Bearer\s+/i, '');
    s = s.replace(/^key\s*=\s*/i, '');
    s = s.replace(/^["'`\u201C\u201D\u2018\u2019]+|["'`\u201C\u201D\u2018\u2019]+$/g, '');
    s = s.replace(/\s+/g, '');
    return s;
  }

  function getSafeReferer() {
    try {
      const origin = window.location && window.location.origin;
      if (origin && origin !== 'null' && /^https?:\/\//i.test(origin)) return origin;
    } catch (_) {}
    return 'https://founderslens.app';
  }

  function pushTelemetry(entry) {
    try {
      const list = JSON.parse(localStorage.getItem(FL_CONFIG.STORAGE_KEYS.TELEMETRY) || '[]');
      list.unshift(Object.assign({ ts: new Date().toISOString() }, entry));
      localStorage.setItem(FL_CONFIG.STORAGE_KEYS.TELEMETRY, JSON.stringify(list.slice(0, 120)));
    } catch (_) {}
  }

  function getTelemetry() {
    try {
      return JSON.parse(localStorage.getItem(FL_CONFIG.STORAGE_KEYS.TELEMETRY) || '[]');
    } catch (_) {
      return [];
    }
  }

  function clearTelemetry() {
    try { localStorage.removeItem(FL_CONFIG.STORAGE_KEYS.TELEMETRY); } catch (_) {}
  }

  async function fetchWithTimeout(url, options, timeoutMs) {
    const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
    let timer = null;
    if (controller) {
      timer = setTimeout(() => controller.abort(), timeoutMs || 42000);
    }
    try {
      const reqOpts = controller ? Object.assign({}, options, { signal: controller.signal }) : options;
      return await fetch(url, reqOpts);
    } catch (err) {
      if (err && err.name === 'AbortError') {
        const timeoutErr = new Error(`Request timed out after ${Math.round((timeoutMs || 42000) / 1000)}s`);
        timeoutErr.status = 408;
        throw timeoutErr;
      }
      throw err;
    } finally {
      if (timer) clearTimeout(timer);
    }
  }

  function getSettings() {
    const defaults = {
      mode: 'live',
      manualProvider: 'auto',
      apiKey: '',
      backupApiKey: '',
      backupProvider: 'auto',
      customModel: '',
      customEndpoint: '',
      verifiedModel: '',
      verifiedProvider: '',
      verifiedSurface: '',
      verifiedBackupModel: '',
      verifiedBackupProvider: '',
      continuityFallback: true,
      managedPolicy: 'admin_managed'
    };
    try {
      const saved = JSON.parse(localStorage.getItem(FL_CONFIG.STORAGE_KEYS.API) || '{}');
      return Object.assign({}, defaults, saved);
    } catch (_) {
      return defaults;
    }
  }

  function saveSettings(cfg) {
    const prev = getSettings();
    const merged = Object.assign({}, prev, cfg);
    merged.apiKey = sanitizeKey(merged.apiKey);
    merged.backupApiKey = sanitizeKey(merged.backupApiKey);
    merged.customModel = String(merged.customModel || '').trim();
    merged.customEndpoint = String(merged.customEndpoint || '').trim();
    if (merged.apiKey !== prev.apiKey || merged.manualProvider !== prev.manualProvider) {
      if (!cfg.verifiedModel) {
        merged.verifiedModel = '';
        merged.verifiedProvider = '';
        merged.verifiedSurface = '';
      }
    }
    if (merged.backupApiKey !== prev.backupApiKey || merged.backupProvider !== prev.backupProvider) {
      if (!cfg.verifiedBackupModel) {
        merged.verifiedBackupModel = '';
        merged.verifiedBackupProvider = '';
      }
    }
    try {
      localStorage.setItem(FL_CONFIG.STORAGE_KEYS.API, JSON.stringify(merged));
    } catch (_) {}
    return merged;
  }

  function buildProvidersMap(cm) {
    return {
      gemini: {
        id: 'gemini',
        label: 'Google Gemini (AI Studio / Vertex Express)',
        protocol: 'gemini',
        endpoint: 'https://generativelanguage.googleapis.com/v1beta/models/{MODEL}:generateContent',
        modelsEndpoint: 'https://generativelanguage.googleapis.com/v1beta/models',
        models: cm
          ? [cm, 'gemini-2.5-flash', 'gemini-2.5-flash-lite']
          : ['gemini-2.5-flash', 'gemini-2.5-flash-lite', 'gemini-2.5-pro'],
        supportsJsonFormat: true,
        note: 'Supports AIza* & AQ.* keys with live /v1beta/models discovery + Vertex Express failover'
      },
      groq: {
        id: 'groq',
        label: 'Groq Cloud (LPU)',
        protocol: 'openai',
        endpoint: 'https://api.groq.com/openai/v1/chat/completions',
        modelsEndpoint: 'https://api.groq.com/openai/v1/models',
        models: cm
          ? [cm, 'llama-3.3-70b-versatile', 'llama-3.1-8b-instant']
          : ['llama-3.3-70b-versatile', 'llama-3.1-8b-instant', 'openai/gpt-oss-120b', 'qwen/qwen3-32b'],
        supportsJsonFormat: true,
        note: 'Ultra-fast Groq inference + live /v1/models discovery'
      },
      openrouter: {
        id: 'openrouter',
        label: 'OpenRouter Universal',
        protocol: 'openai',
        endpoint: 'https://openrouter.ai/api/v1/chat/completions',
        modelsEndpoint: 'https://openrouter.ai/api/v1/models',
        models: cm
          ? [cm, 'openrouter/free']
          : ['openrouter/free', 'meta-llama/llama-3.3-70b-instruct:free', 'google/gemini-2.5-flash', 'openai/gpt-4o-mini'],
        supportsJsonFormat: false,
        note: 'Multi-provider gateway with automatic free & paid model failover'
      },
      openai: {
        id: 'openai',
        label: 'OpenAI GPT',
        protocol: 'openai',
        endpoint: 'https://api.openai.com/v1/chat/completions',
        modelsEndpoint: 'https://api.openai.com/v1/models',
        models: cm ? [cm, 'gpt-4o-mini'] : ['gpt-4o-mini', 'gpt-4.1-mini', 'gpt-4.1-nano'],
        fallbackProviders: ['deepseek', 'openrouter'],
        supportsJsonFormat: true,
        note: 'OpenAI structured JSON + automatic sk- cross-probe'
      },
      deepseek: {
        id: 'deepseek',
        label: 'DeepSeek AI',
        protocol: 'openai',
        endpoint: 'https://api.deepseek.com/chat/completions',
        modelsEndpoint: 'https://api.deepseek.com/models',
        models: cm ? [cm, 'deepseek-chat'] : ['deepseek-chat', 'deepseek-reasoner'],
        fallbackProviders: ['openai', 'openrouter'],
        supportsJsonFormat: true,
        note: 'DeepSeek Chat with automatic OpenAI cross-probe'
      },
      anthropic: {
        id: 'anthropic',
        label: 'Anthropic Claude',
        protocol: 'anthropic',
        endpoint: 'https://api.anthropic.com/v1/messages',
        models: cm ? [cm] : ['claude-sonnet-4-20250514', 'claude-3-5-haiku-latest', 'claude-3-7-sonnet-latest'],
        supportsJsonFormat: false,
        note: 'Direct browser Claude Messages API'
      },
      xai: {
        id: 'xai',
        label: 'xAI Grok',
        protocol: 'openai',
        endpoint: 'https://api.x.ai/v1/chat/completions',
        modelsEndpoint: 'https://api.x.ai/v1/models',
        models: cm ? [cm] : ['grok-3-mini', 'grok-3', 'grok-2-latest'],
        supportsJsonFormat: true,
        note: 'xAI structured JSON endpoint'
      },
      cerebras: {
        id: 'cerebras',
        label: 'Cerebras Cloud',
        protocol: 'openai',
        endpoint: 'https://api.cerebras.ai/v1/chat/completions',
        modelsEndpoint: 'https://api.cerebras.ai/v1/models',
        models: cm ? [cm] : ['llama-3.3-70b', 'llama3.1-8b', 'qwen-3-32b'],
        supportsJsonFormat: true,
        note: 'High-throughput Cerebras inference'
      },
      perplexity: {
        id: 'perplexity',
        label: 'Perplexity Sonar',
        protocol: 'openai',
        endpoint: 'https://api.perplexity.ai/chat/completions',
        models: cm ? [cm] : ['sonar', 'sonar-pro'],
        supportsJsonFormat: false,
        note: 'Live web-grounded synthesis'
      },
      fireworks: {
        id: 'fireworks',
        label: 'Fireworks AI',
        protocol: 'openai',
        endpoint: 'https://api.fireworks.ai/inference/v1/chat/completions',
        modelsEndpoint: 'https://api.fireworks.ai/inference/v1/models',
        models: cm ? [cm] : ['accounts/fireworks/models/llama-v3p3-70b-instruct'],
        supportsJsonFormat: true,
        note: 'Fireworks serverless inference'
      },
      together: {
        id: 'together',
        label: 'Together AI',
        protocol: 'openai',
        endpoint: 'https://api.together.xyz/v1/chat/completions',
        modelsEndpoint: 'https://api.together.xyz/v1/models',
        models: cm ? [cm] : ['meta-llama/Llama-3.3-70B-Instruct-Turbo'],
        supportsJsonFormat: true,
        note: 'Together serverless chat completions'
      },
      huggingface: {
        id: 'huggingface',
        label: 'Hugging Face Router',
        protocol: 'openai',
        endpoint: 'https://router.huggingface.co/v1/chat/completions',
        models: cm ? [cm] : ['meta-llama/Llama-3.3-70B-Instruct', 'Qwen/Qwen2.5-72B-Instruct'],
        supportsJsonFormat: false,
        note: 'Hugging Face inference router'
      },
      mistral: {
        id: 'mistral',
        label: 'Mistral AI',
        protocol: 'openai',
        endpoint: 'https://api.mistral.ai/v1/chat/completions',
        modelsEndpoint: 'https://api.mistral.ai/v1/models',
        models: cm ? [cm] : ['mistral-small-latest', 'open-mistral-nemo'],
        supportsJsonFormat: true,
        note: 'Mistral OpenAI-compatible API'
      }
    };
  }

  function detectProvider(rawKey, customEndpoint, customModel, manualProvider) {
    const key = sanitizeKey(rawKey);
    const ep = String(customEndpoint || '').trim();
    const cm = String(customModel || '').trim();
    const mp = String(manualProvider || 'auto').trim();
    const byId = buildProvidersMap(cm);

    if (ep) {
      const isGeminiEp = /generativelanguage\.googleapis\.com|aiplatform\.googleapis\.com/i.test(ep);
      return {
        id: 'custom',
        label: isGeminiEp ? 'Custom Google Gemini Endpoint' : 'Custom OpenAI-Compatible Endpoint',
        protocol: isGeminiEp ? 'gemini' : 'openai',
        endpoint: ep,
        models: [cm || (isGeminiEp ? 'gemini-2.5-flash' : 'llama3.1:8b')],
        supportsJsonFormat: isGeminiEp,
        confidence: 'EXPLICIT',
        note: 'Custom URL / Local Ollama / LM Studio / Proxy'
      };
    }

    if (mp !== 'auto' && byId[mp]) {
      return Object.assign({}, byId[mp], { confidence: 'MANUAL' });
    }

    if (!key) {
      return {
        id: 'none',
        label: 'No API Key Configured',
        protocol: 'none',
        endpoint: '',
        models: ['—'],
        supportsJsonFormat: false,
        confidence: 'NONE',
        note: 'Enter a Gemini (AIza / AQ.), Groq (gsk_), OpenRouter, or OpenAI key'
      };
    }

    // 2026 Exact Prefix Classification
    if (key.startsWith('AIza')) {
      return Object.assign({}, byId.gemini, {
        label: 'Google Gemini (AI Studio — AIza)',
        confidence: 'EXACT_PREFIX'
      });
    }
    if (key.startsWith('AQ.')) {
      return Object.assign({}, byId.gemini, {
        label: 'Google Gemini / Vertex Express (AQ.*)',
        confidence: 'EXACT_PREFIX',
        isAQKey: true
      });
    }
    if (key.startsWith('gsk_')) return Object.assign({}, byId.groq, { confidence: 'EXACT_PREFIX' });
    if (key.startsWith('sk-or-')) return Object.assign({}, byId.openrouter, { confidence: 'EXACT_PREFIX' });
    if (key.startsWith('sk-ant-')) return Object.assign({}, byId.anthropic, { confidence: 'EXACT_PREFIX' });
    if (key.startsWith('xai-')) return Object.assign({}, byId.xai, { confidence: 'EXACT_PREFIX' });
    if (key.startsWith('csk-')) return Object.assign({}, byId.cerebras, { confidence: 'EXACT_PREFIX' });
    if (key.startsWith('pplx-')) return Object.assign({}, byId.perplexity, { confidence: 'EXACT_PREFIX' });
    if (key.startsWith('hf_')) return Object.assign({}, byId.huggingface, { confidence: 'EXACT_PREFIX' });
    if (key.startsWith('fw_')) return Object.assign({}, byId.fireworks, { confidence: 'EXACT_PREFIX' });
    if (key.startsWith('tgp_v1_')) return Object.assign({}, byId.together, { confidence: 'EXACT_PREFIX' });
    if (key.startsWith('sk-proj-') || key.startsWith('sk-svcacct-')) {
      return Object.assign({}, byId.openai, { confidence: 'EXACT_PREFIX' });
    }
    if (key.startsWith('sk-')) {
      return /^sk-[0-9a-f]{32}$/i.test(key)
        ? Object.assign({}, byId.deepseek, { confidence: 'HEX_PATTERN' })
        : Object.assign({}, byId.openai, { confidence: 'PREFIX_WITH_CROSS_PROBE' });
    }

    // Unrecognized prefix -> Smart Auto-Probe (NEVER blindly fail as Mistral-only!)
    return {
      id: 'auto_probe',
      label: 'Smart Multi-Provider Auto-Probe',
      protocol: 'auto_probe',
      endpoint: '',
      models: ['Auto-Discovered'],
      probeOrder: ['gemini', 'mistral', 'groq', 'openrouter'],
      supportsJsonFormat: true,
      confidence: 'AUTO_PROBE',
      note: 'Unrecognized key prefix — will safely probe Google Gemini, Mistral, Groq & OpenRouter automatically'
    };
  }

  function findBalancedJsonObject(str) {
    let start = -1, depth = 0, inStr = false, esc = false;
    for (let i = 0; i < str.length; i++) {
      const ch = str[i];
      if (inStr) {
        if (esc) { esc = false; continue; }
        if (ch === '\\') { esc = true; continue; }
        if (ch === '"') inStr = false;
        continue;
      }
      if (ch === '"') { inStr = true; continue; }
      if (ch === '{') {
        if (depth === 0) start = i;
        depth++;
      } else if (ch === '}') {
        if (depth > 0) {
          depth--;
          if (depth === 0 && start !== -1) return str.slice(start, i + 1);
        }
      }
    }
    return null;
  }

  function extractJson(rawText) {
    if (!rawText || typeof rawText !== 'string') {
      throw new Error('Empty response payload from AI provider.');
    }
    const cleaned = rawText.trim()
      .replace(/^```(?:json)?\s*/i, '')
      .replace(/\s*```$/i, '')
      .trim();

    const tryParse = (candidate) => {
      try {
        return JSON.parse(candidate);
      } catch (_) {
        const repaired = candidate
          .replace(/,\s*([}\]])/g, '$1')
          .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]+/g, ' ');
        return JSON.parse(repaired);
      }
    };

    try {
      return tryParse(cleaned);
    } catch (_) {
      const balanced = findBalancedJsonObject(cleaned);
      if (balanced) {
        try { return tryParse(balanced); } catch (__) {}
      }
      const first = cleaned.indexOf('{');
      const last = cleaned.lastIndexOf('}');
      if (first !== -1 && last !== -1 && last > first) {
        return tryParse(cleaned.slice(first, last + 1));
      }
      throw new Error('Malformed JSON output from provider.');
    }
  }

  // ---- LIVE MODEL DISCOVERY: GEMINI (/v1beta/models) ----
  async function discoverGeminiModels(apiKey) {
    const url = `https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(apiKey)}`;
    const attempt = async (withHeader) => {
      const opts = withHeader
        ? { method: 'GET', headers: { 'x-goog-api-key': apiKey } }
        : { method: 'GET' };
      const res = await fetchWithTimeout(url, opts, 12000);
      if (!res.ok) return null;
      return await res.json();
    };
    try {
      let data = null;
      try { data = await attempt(true); } catch (_) { data = await attempt(false); }
      if (!data || !Array.isArray(data.models)) return [];
      const valid = data.models
        .filter(m =>
          Array.isArray(m.supportedGenerationMethods) &&
          m.supportedGenerationMethods.includes('generateContent') &&
          !/embedding|imagen|veo|tts|image|aqa|robotics|computer-use|native-audio|live|bis|gemma-3n/i.test(m.name)
        )
        .map(m => m.name.replace(/^models\//, ''));
      const rank = (name) => {
        if (/^gemini-2\.5-flash$/i.test(name)) return 1;
        if (/^gemini-3\.\d+-flash$/i.test(name)) return 2;
        if (/^gemini-2\.5-flash-lite$/i.test(name)) return 3;
        if (/^gemini-3\.\d+-flash-lite$/i.test(name)) return 4;
        if (/gemini.*flash/i.test(name)) return 5;
        if (/gemini-2\.5-pro|gemini-3\.\d+-pro/i.test(name)) return 6;
        return 10;
      };
      return valid.sort((a, b) => rank(a) - rank(b)).slice(0, 6);
    } catch (_) {
      return [];
    }
  }

  // ---- LIVE MODEL DISCOVERY: OPENAI-COMPATIBLE (GROQ, OPENROUTER, OPENAI, MISTRAL, ETC.) ----
  async function discoverOpenAICompatModels(modelsEndpoint, apiKey, providerId) {
    if (!modelsEndpoint) return [];
    try {
      const headers = {};
      if (apiKey) headers['Authorization'] = `Bearer ${apiKey}`;
      if (providerId === 'openrouter') {
        headers['HTTP-Referer'] = getSafeReferer();
        headers['X-Title'] = 'FoundersLens v5 Engine';
      }
      const res = await fetchWithTimeout(modelsEndpoint, { method: 'GET', headers }, 12000);
      if (!res.ok) return [];
      const data = await res.json();
      const raw = Array.isArray(data.data) ? data.data : (Array.isArray(data) ? data : []);
      const ids = raw
        .map(m => m && m.id)
        .filter(Boolean)
        .filter(id => !/whisper|tts|audio|speech|embed|guard|safeguard|moderation|dall-e|image|vision-only|orpheus|playai|distil-whisper|allam/i.test(id));
      const rank = (id) => {
        const s = id.toLowerCase();
        if (s === 'llama-3.3-70b-versatile') return 1;
        if (s === 'llama-3.1-8b-instant') return 2;
        if (s.includes('gpt-oss-120b') || s.includes('gpt-4o-mini') || s.includes('gpt-4.1-mini')) return 3;
        if (s.includes('deepseek-chat') || s.includes('mistral-small')) return 4;
        if (s.includes('70b') || s.includes('qwen3-32b') || s.includes('llama-4')) return 5;
        if (s.includes(':free')) return 6;
        return 10;
      };
      return ids.sort((a, b) => rank(a) - rank(b)).slice(0, 6);
    } catch (_) {
      return [];
    }
  }

  // ---- GEMINI CALL (DUAL HEADER + CORS-SAFE FALLBACK + VERTEX EXPRESS SUPPORT) ----
  async function callGeminiOnce(apiKey, model, systemPrompt, userPrompt, useStrictJson, timeoutMs, useVertexExpress) {
    const url = useVertexExpress
      ? `https://aiplatform.googleapis.com/v1beta1/publishers/google/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`
      : `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;

    const payload = useStrictJson
      ? {
          contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
          systemInstruction: { parts: [{ text: systemPrompt }] },
          generationConfig: { temperature: 0.2, responseMimeType: 'application/json' }
        }
      : {
          contents: [{ role: 'user', parts: [{ text: `${systemPrompt}\n\n${userPrompt}\n\nOutput ONLY valid raw JSON. No markdown.` }] }],
          generationConfig: { temperature: 0.2 }
        };

    let res;
    try {
      res = await fetchWithTimeout(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
        body: JSON.stringify(payload)
      }, timeoutMs);
    } catch (netErr) {
      // If browser CORS preflight blocked x-goog-api-key header, retry cleanly with ?key= only
      if (netErr && netErr.status !== 408) {
        res = await fetchWithTimeout(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        }, timeoutMs);
      } else {
        throw netErr;
      }
    }

    if (!res.ok) {
      let detail = '';
      try {
        const j = await res.json();
        detail = j?.error?.message || JSON.stringify(j).slice(0, 200);
      } catch (_) {
        detail = (await res.text()).slice(0, 200);
      }
      const err = new Error(`${useVertexExpress ? 'Vertex Express' : 'Gemini AI Studio'} HTTP ${res.status}: ${detail}`);
      err.status = res.status;
      err.surface = useVertexExpress ? 'vertex_express' : 'ai_studio';
      throw err;
    }

    const data = await res.json();
    const parts = data?.candidates?.[0]?.content?.parts || [];
    const txt = parts.map(p => p.text || '').join('\n').trim();
    if (!txt) throw new Error('Gemini returned an empty response.');
    return {
      parsed: extractJson(txt),
      modelUsed: model,
      surfaceUsed: useVertexExpress ? 'aiplatform.googleapis.com (Vertex Express)' : 'generativelanguage.googleapis.com (AI Studio)'
    };
  }

  async function callOpenAICompatOnce(endpoint, apiKey, model, systemPrompt, userPrompt, providerId, useJsonFormat, timeoutMs) {
    const headers = { 'Content-Type': 'application/json' };
    if (apiKey) headers['Authorization'] = `Bearer ${apiKey}`;
    if (providerId === 'openrouter') {
      headers['HTTP-Referer'] = getSafeReferer();
      headers['X-Title'] = 'FoundersLens v5 Engine';
    }
    const safeUserPrompt = /json/i.test(userPrompt)
      ? userPrompt
      : `${userPrompt}\n\nRespond strictly in valid JSON format.`;

    const body = {
      model,
      temperature: 0.2,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: safeUserPrompt }
      ]
    };
    if (useJsonFormat) body.response_format = { type: 'json_object' };

    const res = await fetchWithTimeout(endpoint, {
      method: 'POST',
      headers,
      body: JSON.stringify(body)
    }, timeoutMs);

    if (!res.ok) {
      let detail = '';
      try {
        const j = await res.json();
        detail = j?.error?.message || j?.message || JSON.stringify(j).slice(0, 200);
      } catch (_) {
        detail = (await res.text()).slice(0, 200);
      }
      const err = new Error(`${providerId.toUpperCase()} HTTP ${res.status}: ${detail}`);
      err.status = res.status;
      throw err;
    }
    const data = await res.json();
    const content = data?.choices?.[0]?.message?.content;
    return { parsed: extractJson(content), modelUsed: model, surfaceUsed: endpoint };
  }

  async function callAnthropicOnce(apiKey, model, systemPrompt, userPrompt, timeoutMs) {
    const res = await fetchWithTimeout('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
        'anthropic-dangerous-direct-browser-access': 'true'
      },
      body: JSON.stringify({
        model,
        max_tokens: 4096,
        temperature: 0.2,
        system: systemPrompt + '\nReturn ONLY valid raw JSON with no markdown.',
        messages: [{ role: 'user', content: userPrompt }]
      })
    }, timeoutMs);

    if (!res.ok) {
      const txt = await res.text();
      const err = new Error(`ANTHROPIC HTTP ${res.status}: ${txt.slice(0, 200)}`);
      err.status = res.status;
      throw err;
    }
    const data = await res.json();
    const txt = (data?.content || []).map(c => c.text || '').join('\n').trim();
    return { parsed: extractJson(txt), modelUsed: model, surfaceUsed: 'api.anthropic.com' };
  }

  function isHardAuthFailure(err) {
    if (!err) return false;
    if (err.status === 401 || err.status === 403) return true;
    return /API_KEY_INVALID|API key not valid|invalid_api_key|Incorrect API key|PERMISSION_DENIED|UNAUTHENTICATED/i.test(err.message || '');
  }

  // ---- SINGLE PROVIDER CASCADE (METHODS 1 -> 2 -> 3 + LIVE DISCOVERY) ----
  async function executeSingleProviderCascade(det, apiKey, verifiedModel, systemPrompt, userPrompt, opts) {
    const onLog = opts.onLog || function () {};
    const timeoutMs = opts.timeoutMs || 45000;
    const preferUniversal = Boolean(opts.preferUniversal);
    let models = (det.models || []).slice();
    if (verifiedModel) {
      models = [verifiedModel].concat(models.filter(m => m !== verifiedModel));
    }
    let lastErr = null;

    // Smart Auto-Probe for unrecognized key formats
    if (det.protocol === 'auto_probe') {
      const byId = buildProvidersMap(opts.customModel || '');
      for (const pid of (det.probeOrder || ['gemini', 'mistral', 'groq', 'openrouter'])) {
        const candidate = byId[pid];
        if (!candidate) continue;
        onLog(`Smart Auto-Probe: testing ${candidate.label}...`, 'warn');
        try {
          const out = await executeSingleProviderCascade(candidate, apiKey, '', systemPrompt, userPrompt, opts);
          out.methodUsed = `Auto-Probe (${candidate.label} / ${out.modelUsed})`;
          return out;
        } catch (e) {
          lastErr = e;
        }
      }
      throw lastErr || new Error('Smart Auto-Probe could not authenticate this key on Gemini, Mistral, Groq, or OpenRouter.');
    }

    // ---- GEMINI PROTOCOL (AI STUDIO FIRST -> VERTEX EXPRESS FAILOVER FOR AQ.* KEYS) ----
    if (det.protocol === 'gemini') {
      const isAQ = apiKey.startsWith('AQ.');
      const surfaces = isAQ
        ? (opts.preferredSurface === 'vertex_express' ? [true, false] : [false, true])
        : [false];

      for (const useVertex of surfaces) {
        if (useVertex) {
          onLog('AQ.* key not accepted on AI Studio host — auto-failing over to Vertex AI Express endpoint...', 'warn');
        }
        const tried = new Set();
        let activeModels = models.slice();

        // For AI Studio, if we don't have a verified model yet, probe live /v1beta/models first on test or after first 404
        const runGeminiModel = async (m, idx) => {
          tried.add(m);
          if (!preferUniversal) {
            try {
              const out = await callGeminiOnce(apiKey, m, systemPrompt, userPrompt, true, timeoutMs, useVertex);
              return Object.assign(out, {
                methodUsed: useVertex
                  ? `Method 1 (Vertex Express: ${m})`
                  : (idx === 0 ? `Method 1 (Strict JSON: ${m})` : `Method 3 (Model Rotation: ${m})`),
                providerUsed: useVertex ? 'Google Vertex AI Express' : 'Google Gemini (AI Studio)',
                surfaceKey: useVertex ? 'vertex_express' : 'ai_studio'
              });
            } catch (e1) {
              lastErr = e1;
              if (isHardAuthFailure(e1) || e1.status === 404) throw e1;
              onLog(`Method 1 failed on ${m} (${e1.status || 'parse'}). Switching to Method 2 (Universal Prompt-JSON)...`, 'warn');
            }
          }
          const out2 = await callGeminiOnce(apiKey, m, systemPrompt, userPrompt, false, timeoutMs, useVertex);
          return Object.assign(out2, {
            methodUsed: useVertex ? `Method 2 (Vertex Express Universal: ${m})` : `Method 2 (Universal Prompt-JSON: ${m})`,
            providerUsed: useVertex ? 'Google Vertex AI Express' : 'Google Gemini (AI Studio)',
            surfaceKey: useVertex ? 'vertex_express' : 'ai_studio'
          });
        };

        let surfaceAuthBlocked = false;
        for (let i = 0; i < activeModels.length; i++) {
          try {
            return await runGeminiModel(activeModels[i], i);
          } catch (e) {
            lastErr = e;
            if (isHardAuthFailure(e)) {
              surfaceAuthBlocked = true;
              break;
            }
            onLog(`Model "${activeModels[i]}" unavailable (${e.status || 'err'}). Escalating to Method 3...`, 'warn');
          }
        }

        // Method 3 Live Discovery for AI Studio (automatically catches future/new Gemini model IDs!)
        if (!surfaceAuthBlocked && !useVertex) {
          onLog('Method 3 Live Discovery: querying /v1beta/models for active Gemini models on this key...', 'warn');
          const discovered = await discoverGeminiModels(apiKey);
          for (const dm of discovered) {
            if (tried.has(dm)) continue;
            try {
              const out = await runGeminiModel(dm, 2);
              out.methodUsed = `Method 3 (Live Model Discovery: ${dm})`;
              return out;
            } catch (e) {
              lastErr = e;
              if (isHardAuthFailure(e)) break;
            }
          }
        }
      }
      throw lastErr || new Error('All Google Gemini / Vertex Express models failed.');
    }

    // ---- ANTHROPIC PROTOCOL ----
    if (det.protocol === 'anthropic') {
      for (let i = 0; i < models.length; i++) {
        try {
          const out = await callAnthropicOnce(apiKey, models[i], systemPrompt, userPrompt, timeoutMs);
          return Object.assign(out, {
            methodUsed: i === 0 ? `Method 1 (Claude Direct: ${models[i]})` : `Method 3 (Claude Rotation: ${models[i]})`,
            providerUsed: det.label
          });
        } catch (e) {
          lastErr = e;
          if (isHardAuthFailure(e)) throw e;
          onLog(`Claude model "${models[i]}" failed, rotating...`, 'warn');
        }
      }
      throw lastErr || new Error('All Anthropic Claude models failed.');
    }

    // ---- OPENAI-COMPATIBLE PROTOCOL (GROQ, OPENROUTER, OPENAI, DEEPSEEK, MISTRAL, XAI, CEREBRAS, ETC.) ----
    const triedOpenAI = new Set();
    const runOpenAIModel = async (m, idx) => {
      triedOpenAI.add(m);
      if (!preferUniversal && det.supportsJsonFormat) {
        try {
          const out = await callOpenAICompatOnce(det.endpoint, apiKey, m, systemPrompt, userPrompt, det.id, true, timeoutMs);
          return Object.assign(out, {
            methodUsed: idx === 0 ? `Method 1 (Strict JSON: ${m})` : `Method 3 (Model Rotation: ${m})`,
            providerUsed: det.label
          });
        } catch (e1) {
          lastErr = e1;
          if (isHardAuthFailure(e1) || e1.status === 404) throw e1;
          onLog(`Method 1 failed on ${m} (${e1.status || 'parse'}). Switching to Method 2 (Universal Prompt-JSON)...`, 'warn');
        }
      }
      const out2 = await callOpenAICompatOnce(det.endpoint, apiKey, m, systemPrompt, userPrompt, det.id, false, timeoutMs);
      return Object.assign(out2, {
        methodUsed: `Method 2 (Universal Prompt-JSON: ${m})`,
        providerUsed: det.label
      });
    };

    let authFailed = false;
    for (let i = 0; i < models.length; i++) {
      try {
        return await runOpenAIModel(models[i], i);
      } catch (e) {
        lastErr = e;
        if (isHardAuthFailure(e)) {
          authFailed = true;
          break;
        }
        onLog(`Model "${models[i]}" unavailable (${e.status || 'err'}). Escalating to Method 3...`, 'warn');
      }
    }

    // Cross-probe alternate sk- providers (OpenAI <-> DeepSeek <-> OpenRouter) if auth failed on ambiguous sk- key
    if (authFailed && Array.isArray(det.fallbackProviders) && det.fallbackProviders.length) {
      const byId = buildProvidersMap('');
      for (const fbId of det.fallbackProviders) {
        const fbDet = byId[fbId];
        if (!fbDet) continue;
        onLog(`Method 3 Cross-Probe: testing sk- key against ${fbDet.label}...`, 'warn');
        try {
          const fbOut = await callOpenAICompatOnce(fbDet.endpoint, apiKey, fbDet.models[0], systemPrompt, userPrompt, fbDet.id, fbDet.supportsJsonFormat, timeoutMs);
          return Object.assign(fbOut, {
            methodUsed: `Method 3 (Cross-Probe: ${fbDet.label} / ${fbOut.modelUsed})`,
            providerUsed: fbDet.label
          });
        } catch (eFb) {
          lastErr = eFb;
        }
      }
      throw lastErr;
    }

    // Method 3 Live Model Auto-Discovery for OpenAI-compatible endpoints (Groq, Mistral, OpenAI, Cerebras, xAI, etc.)
    if (!authFailed && det.modelsEndpoint) {
      onLog(`Method 3 Live Discovery: fetching active models from ${det.label} /models...`, 'warn');
      const discovered = await discoverOpenAICompatModels(det.modelsEndpoint, apiKey, det.id);
      for (const dm of discovered) {
        if (triedOpenAI.has(dm)) continue;
        try {
          const out = await runOpenAIModel(dm, 2);
          out.methodUsed = `Method 3 (Live Model Discovery: ${dm})`;
          return out;
        } catch (e) {
          lastErr = e;
          if (isHardAuthFailure(e)) break;
        }
      }
    }

    throw lastErr || new Error(`${det.label} exhausted all available models.`);
  }

  // ---- MASTER RESILIENT CALL (5-METHOD CASCADE) ----
  async function callLLM(systemPrompt, userPrompt, options = {}) {
    const cfg = options.overrideCfg || getSettings();
    const onLog = options.onLog || function () {};
    const isTest = Boolean(options.isTest);
    const det = detectProvider(cfg.apiKey, cfg.customEndpoint, cfg.customModel, cfg.manualProvider);

    if (det.protocol === 'none') {
      throw new Error('No API key configured. Admin must add a Primary key in Admin Panel -> API Gateway (or enable Simulation Mode).');
    }

    const compactUserPrompt = options.compactUserPrompt || userPrompt;
    let lastErr = null;

    // Pass A: Primary Provider (Methods 1 -> 2 -> 3)
    try {
      const out = await executeSingleProviderCascade(
        det, cfg.apiKey, cfg.verifiedModel, systemPrompt, userPrompt,
        {
          onLog,
          timeoutMs: isTest ? 20000 : 45000,
          preferUniversal: options.preferUniversal,
          preferredSurface: cfg.verifiedSurface,
          customModel: cfg.customModel
        }
      );
      if (!options.overrideCfg && out.modelUsed) {
        const patch = {};
        if (cfg.verifiedModel !== out.modelUsed) patch.verifiedModel = out.modelUsed;
        if (out.surfaceKey && cfg.verifiedSurface !== out.surfaceKey) patch.verifiedSurface = out.surfaceKey;
        if (out.providerUsed && cfg.verifiedProvider !== out.providerUsed) patch.verifiedProvider = out.providerUsed;
        if (Object.keys(patch).length) saveSettings(patch);
      }
      return out;
    } catch (errA) {
      lastErr = errA;
      pushTelemetry({ level: 'warn', provider: det.label, event: 'PRIMARY_FAIL', detail: errA.message.slice(0, 160) });
      if (isTest) throw errA;
      onLog(`Primary cascade failed (${errA.message.slice(0, 90)}). Engaging Method 4 (Compact Cooldown Retry)...`, 'warn');
    }

    // Method 4: Rate-Limit Cooldown + Compact Payload + Universal Prompt-JSON
    if (!isHardAuthFailure(lastErr)) {
      const isRate = lastErr && (lastErr.status === 429 || /rate|quota|exhausted|429/i.test(lastErr.message));
      const coolMs = isRate ? 6500 : 1800;
      onLog(`Method 4: Cooling ${(coolMs / 1000).toFixed(1)}s and retrying with compact payload...`, 'warn');
      await new Promise(r => setTimeout(r, coolMs));

      try {
        const out4 = await executeSingleProviderCascade(
          det, cfg.apiKey, cfg.verifiedModel, systemPrompt, compactUserPrompt,
          { onLog, timeoutMs: 48000, preferUniversal: true, preferredSurface: cfg.verifiedSurface }
        );
        out4.methodUsed = `Method 4 (Compact Recovery: ${out4.modelUsed})`;
        pushTelemetry({ level: 'success', provider: out4.providerUsed || det.label, event: 'METHOD4_RECOVERED', detail: out4.methodUsed });
        return out4;
      } catch (err4) {
        lastErr = err4;
      }
    }

    // Method 5: Secondary / Backup API Key Provider Failover
    if (cfg.backupApiKey) {
      const bDet = detectProvider(cfg.backupApiKey, '', '', cfg.backupProvider || 'auto');
      if (bDet.protocol !== 'none') {
        onLog(`Method 5: Failing over to Backup Provider (${bDet.label})...`, 'warn');
        try {
          const out5 = await executeSingleProviderCascade(
            bDet, cfg.backupApiKey, cfg.verifiedBackupModel, systemPrompt, compactUserPrompt,
            { onLog, timeoutMs: 45000, preferUniversal: false }
          );
          if (!options.overrideCfg && out5.modelUsed) {
            saveSettings({ verifiedBackupModel: out5.modelUsed, verifiedBackupProvider: out5.providerUsed || bDet.label });
          }
          out5.methodUsed = `Method 5 (Backup Failover: ${out5.providerUsed || bDet.label} / ${out5.modelUsed})`;
          pushTelemetry({ level: 'success', provider: out5.providerUsed || bDet.label, event: 'BACKUP_FAILOVER_OK', detail: out5.methodUsed });
          return out5;
        } catch (err5) {
          lastErr = err5;
          pushTelemetry({ level: 'error', provider: bDet.label, event: 'BACKUP_FAIL', detail: err5.message.slice(0, 160) });
          onLog(`Backup Provider (${bDet.label}) also failed: ${err5.message.slice(0, 90)}`, 'error');
        }
      }
    }

    throw lastErr || new Error('All 5 live API failover methods failed.');
  }

  function buildErrorHint(errMsg) {
    const m = String(errMsg || '');
    if (/401|UNAUTHENTICATED|invalid_api_key|API_KEY_INVALID|Invalid API Key/i.test(m)) {
      return 'Key rejected (HTTP 401). Confirm the complete key was copied without truncation, and check if it was revoked or expired in your provider console.';
    }
    if (/403|PERMISSION_DENIED/i.test(m)) {
      return 'Permission denied (HTTP 403). Verify that the Gemini API / Generative Language API is enabled for this key and not restricted to another domain/IP.';
    }
    if (/429|quota|rate/i.test(m)) {
      return 'Rate limit or quota reached (HTTP 429). Wait 30–60 seconds or add a Backup Failover key (e.g., Groq gsk_...) for automatic Method 5 failover.';
    }
    if (/Failed to fetch|NetworkError|TypeError|Load failed/i.test(m)) {
      return 'Network/CORS error. Confirm internet connectivity, disable aggressive ad-blockers on API domains, or verify your custom endpoint URL.';
    }
    return 'Check provider console status or switch to Simulation Mode for offline testing.';
  }

  async function testConnection(tempCfg, isBackup = false) {
    const start = performance.now();
    const keyToTest = sanitizeKey(isBackup ? tempCfg.backupApiKey : tempCfg.apiKey);
    const provToTest = isBackup ? (tempCfg.backupProvider || 'auto') : (tempCfg.manualProvider || 'auto');
    const epToTest = isBackup ? '' : (tempCfg.customEndpoint || '');
    const cmToTest = isBackup ? '' : (tempCfg.customModel || '');

    const det = detectProvider(keyToTest, epToTest, cmToTest, provToTest);
    if (det.protocol === 'none') {
      return { ok: false, provider: 'None', model: '—', latencyMs: 0, error: 'No API key entered.', hint: 'Paste a valid Gemini (AIza / AQ.), Groq (gsk_), OpenRouter, or OpenAI key.' };
    }
    const probeLogs = [];
    try {
      const res = await executeSingleProviderCascade(
        det, keyToTest, '',
        'You are a connectivity verification endpoint. Output ONLY valid JSON: {"ok": true, "status": "ready"}',
        'Return JSON {"ok": true, "status": "ready"} to verify live API connectivity.',
        {
          timeoutMs: 22000,
          customModel: cmToTest,
          onLog: (msg) => probeLogs.push(msg)
        }
      );
      const latencyMs = Math.round(performance.now() - start);
      const finalProvider = res.providerUsed || det.label;
      pushTelemetry({
        level: 'success',
        provider: finalProvider,
        event: isBackup ? 'TEST_BACKUP_OK' : 'TEST_PRIMARY_OK',
        detail: `${res.modelUsed} via ${res.methodUsed} (${latencyMs}ms)`
      });
      return {
        ok: true,
        provider: finalProvider,
        model: res.modelUsed,
        surface: res.surfaceUsed || det.endpoint,
        surfaceKey: res.surfaceKey || '',
        methodUsed: res.methodUsed,
        latencyMs,
        probeLogs
      };
    } catch (err) {
      const latencyMs = Math.round(performance.now() - start);
      pushTelemetry({
        level: 'error',
        provider: det.label,
        event: isBackup ? 'TEST_BACKUP_FAIL' : 'TEST_PRIMARY_FAIL',
        detail: err.message.slice(0, 180)
      });
      return {
        ok: false,
        provider: det.label,
        model: (det.models && det.models[0]) || '—',
        latencyMs,
        error: err.message,
        hint: buildErrorHint(err.message),
        probeLogs
      };
    }
  }

  return {
    sanitizeKey,
    getSettings,
    saveSettings,
    detectProvider,
    callLLM,
    testConnection,
    getTelemetry,
    pushTelemetry,
    clearTelemetry
  };
})();
