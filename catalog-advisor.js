// AI Advisor for Catalog Page
// Provides: guided recommendation flow and catalog Q&A using lightweight RAG over heroicaProducts

(function() {
  const EFFECTS = [
    'calm','creativity','energy','euphoria','focus','pain','relax','sleep'
  ];
  const TYPES = ['flower','vape','edible','topical','tincture'];

  const EFFECT_SYNONYMS = {
    relaxing: 'relax', relaxed: 'relax', chill: 'relax', unwind: 'relax', calmness: 'calm', calming: 'calm',
    sleepy: 'sleep', insomnia: 'sleep', bed: 'sleep', rest: 'sleep', drowsy: 'sleep',
    anxiety: 'calm', anxious: 'calm', stress: 'calm', stressed: 'calm',
    motivated: 'energy', energized: 'energy', fatigue: 'energy', tired: 'energy',
    creative: 'creativity', ideas: 'creativity',
    focus: 'focus', concentrate: 'focus', productivity: 'focus', concentrate: 'focus',
    euphoric: 'euphoria', mood: 'euphoria', happy: 'euphoria', uplifted: 'euphoria',
    pain: 'pain', ache: 'pain', soreness: 'pain', aches: 'pain', aching: 'pain'
  };

  const TYPE_SYNONYMS = {
    cart: 'vape', cartridge: 'vape', pen: 'vape',
    gummies: 'edible', gummy: 'edible', chocolate: 'edible', edible: 'edible',
    tincture: 'tincture', drops: 'tincture', oil: 'tincture',
    cream: 'topical', balm: 'topical', salve: 'topical', lotion: 'topical', topical: 'topical',
    bud: 'flower', flower: 'flower', preroll: 'flower', preroll: 'flower'
  };

  // Build quick lookup sets
  const BRAND_SET = new Set(heroicaProducts.map(p => p.brand.toLowerCase()));
  const NAME_SET = new Set(heroicaProducts.map(p => p.name.toLowerCase()));

  // UI Elements injected by HTML
  function qs(sel) { return document.querySelector(sel); }
  function qsa(sel) { return Array.from(document.querySelectorAll(sel)); }

  function initAdvisor() {
    const widget = qs('#advisor-widget');
    if (!widget) return; // nothing to do

    const toggle = qs('#advisor-toggle');
    const panel = qs('#advisor-panel');
    const close = qs('#advisor-close');
    const messages = qs('#advisor-messages');
    const form = qs('#advisor-form');
    const input = qs('#advisor-input');

    // Toggle open/close
    toggle.addEventListener('click', () => {
      panel.classList.toggle('open');
      if (panel.classList.contains('open') && messages.childElementCount === 0) {
        greet(messages);
      }
    });
    close.addEventListener('click', () => panel.classList.remove('open'));

    // Form submit for freeform Q&A
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const text = input.value.trim();
      if (!text) return;
      addUserMessage(messages, text);
      input.value = '';
      handleUserQuery(messages, text);
    });

    // Start hidden until age verified main-content is shown, but if already verified and opened, greet
    const hasVerified = localStorage.getItem('ageVerified') === 'true';
    if (hasVerified && panel.classList.contains('open') && messages.childElementCount === 0) {
      greet(messages);
    }
  }

  function greet(messages) {
    addBotMessage(messages, `I can help you find the right product and answer questions about our catalog.\n\nOptions:\n- Start a guided recommendation\n- Ask anything like: \n  • edibles under $20 for sleep\n  • high-THC vapes for creativity\n  • show details for Mercury Roots Reserve X`);

    const actions = [
      { label: 'Start recommendation', handler: (btn) => startWizard(messages) },
      { label: 'Best for sleep', handler: () => handleUserQuery(messages, 'recommend for sleep') },
      { label: 'Edibles under $20', handler: () => handleUserQuery(messages, 'edibles under $20') }
    ];
    addQuickReplies(messages, actions);
  }

  // Chat rendering helpers
  function addUserMessage(messages, text) {
    const el = document.createElement('div');
    el.className = 'advisor-msg user';
    el.textContent = text;
    messages.appendChild(el);
    messages.scrollTop = messages.scrollHeight;
  }

  function addBotMessage(messages, text) {
    const el = document.createElement('div');
    el.className = 'advisor-msg bot';
    text.split('\n').forEach(line => {
      const p = document.createElement('p');
      p.textContent = line;
      el.appendChild(p);
    });
    messages.appendChild(el);
    messages.scrollTop = messages.scrollHeight;
    return el;
  }

  function addThinking(messages) {
    const wrap = document.createElement('div');
    wrap.className = 'advisor-msg bot';
    const inner = document.createElement('div');
    inner.className = 'advisor-thinking';
    const label = document.createElement('span');
    label.className = 'thinking-label';
    label.textContent = 'Thinking';
    inner.appendChild(label);
    const d1 = document.createElement('span'); d1.className = 'dot dot1'; d1.textContent = '•';
    const d2 = document.createElement('span'); d2.className = 'dot dot2'; d2.textContent = '•';
    const d3 = document.createElement('span'); d3.className = 'dot dot3'; d3.textContent = '•';
    inner.appendChild(d1); inner.appendChild(d2); inner.appendChild(d3);
    wrap.appendChild(inner);
    messages.appendChild(wrap);
    messages.scrollTop = messages.scrollHeight;
    return wrap;
  }

  function removeThinking(thinkingEl) {
    if (thinkingEl && thinkingEl.parentNode) thinkingEl.parentNode.removeChild(thinkingEl);
  }

  function addQuickReplies(messages, actions) {
    const ctr = document.createElement('div');
    ctr.className = 'advisor-quick-replies';
    actions.forEach(act => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'advisor-chip';
      btn.textContent = act.label;
      btn.addEventListener('click', () => {
        act.handler(btn);
      });
      ctr.appendChild(btn);
    });
    messages.appendChild(ctr);
    messages.scrollTop = messages.scrollHeight;
  }

  // Wizard state
  const wizardState = {
    active: false,
    step: 0,
    effects: new Set(),
    types: new Set(),
    thc: 'any', // low | medium | high | any
    budget: 'any' // u20 | u35 | u50 | p50 | any
  };

  function startWizard(messages) {
    wizardState.active = true;
    wizardState.step = 1;
    wizardState.effects.clear();
    wizardState.types.clear();
    wizardState.thc = 'any';
    wizardState.budget = 'any';
    step1(messages);
  }

  function step1(messages) {
    const el = addBotMessage(messages, 'What effect(s) are you aiming for? Pick any that apply.');
    const opts = EFFECTS.map(eff => ({ label: cap(eff), handler: (btn) => {
      toggleChip(btn);
      toggleSet(wizardState.effects, eff);
    }}));
    const done = { label: 'Done', handler: () => step2(messages) };
    addQuickReplies(messages, [...opts, done]);
  }

  function step2(messages) {
    const el = addBotMessage(messages, 'Any product types you prefer? Pick any or tap Done.');
    const opts = TYPES.map(t => ({ label: cap(t), handler: (btn) => {
      toggleChip(btn);
      toggleSet(wizardState.types, t);
    }}));
    const done = { label: 'Done', handler: () => step3(messages) };
    addQuickReplies(messages, [...opts, done]);
  }

  function step3(messages) {
    addBotMessage(messages, 'THC preference?');
    const actions = [
      { label: 'Low', handler: () => { wizardState.thc = 'low'; step4(messages); } },
      { label: 'Medium', handler: () => { wizardState.thc = 'medium'; step4(messages); } },
      { label: 'High', handler: () => { wizardState.thc = 'high'; step4(messages); } },
      { label: 'Any', handler: () => { wizardState.thc = 'any'; step4(messages); } }
    ];
    addQuickReplies(messages, actions);
  }

  function step4(messages) {
    addBotMessage(messages, 'Budget?');
    const actions = [
      { label: 'Under $20', handler: () => { wizardState.budget = 'u20'; finishWizard(messages); } },
      { label: '$20 - $35', handler: () => { wizardState.budget = 'u35'; finishWizard(messages); } },
      { label: '$35 - $50', handler: () => { wizardState.budget = 'u50'; finishWizard(messages); } },
      { label: '$50+', handler: () => { wizardState.budget = 'p50'; finishWizard(messages); } }
    ];
    addQuickReplies(messages, actions);
  }

  function finishWizard(messages) {
    const prefs = {
      effects: Array.from(wizardState.effects),
      types: Array.from(wizardState.types),
      thc: wizardState.thc,
      budget: wizardState.budget
    };
    const ranked = rankProducts(prefs);
    const top = ranked.slice(0, 3);
    if (top.length === 0) {
      addBotMessage(messages, 'No exact matches. I will relax constraints and try again.');
      const fallback = rankProducts({ effects: prefs.effects, types: [], thc: 'any', budget: 'any' }).slice(0,3);
      showRecommendations(messages, fallback, prefs);
    } else {
      showRecommendations(messages, top, prefs);
    }
    wizardState.active = false;
  }

  function showRecommendations(messages, products, prefs) {
    if (products.length === 0) {
      addBotMessage(messages, 'I could not find matching products. Try different preferences or ask a question like "edibles under $20 for sleep".');
      return;
    }
    const lines = ['Top recommendations:'];
    products.forEach((p, idx) => {
      lines.push(`${idx+1}. ${p.name} — ${cap(p.type)} by ${p.brand} ($${p.price_usd.toFixed(2)}), THC ${p.thc_mg}mg | CBD ${p.cbd_mg}mg`);
      const why = explainMatch(p, prefs);
      if (why) lines.push(`   Why: ${why}`);
    });
    addBotMessage(messages, lines.join('\n'));

    // Action buttons
    const actions = products.map(p => ({ label: `View ${p.name}`, handler: () => {
      if (typeof showProductDetails === 'function') {
        showProductDetails(p);
      }
    }}));
    addQuickReplies(messages, actions);
  }

  function explainMatch(p, prefs) {
    const reasons = [];
    if (prefs.effects && prefs.effects.length) {
      const overlap = prefs.effects.filter(e => includesEffect(p, e));
      if (overlap.length) reasons.push(`matches effects ${overlap.map(cap).join(', ')}`);
    }
    if (prefs.types && prefs.types.length && prefs.types.includes(p.type)) {
      reasons.push(`preferred type ${cap(p.type)}`);
    }
    if (prefs.thc && prefs.thc !== 'any') {
      const band = thcBand(p.thc_mg);
      if (band === prefs.thc) reasons.push(`${band}-THC`);
    }
    if (prefs.budget && prefs.budget !== 'any') {
      const inBudget = budgetMatch(p.price_usd, prefs.budget);
      if (inBudget) reasons.push('within budget');
    }
    return reasons.join('; ');
  }

  function includesEffect(p, effect) {
    return (p.effects || '').toLowerCase().split(',').map(s => s.trim()).includes(effect);
  }

  function thcBand(thcMg) {
    if (thcMg <= 10) return 'low';
    if (thcMg <= 30) return 'medium';
    return 'high';
  }

  function budgetMatch(price, bucket) {
    switch(bucket) {
      case 'u20': return price < 20;
      case 'u35': return price >= 20 && price <= 35;
      case 'u50': return price > 35 && price <= 50;
      case 'p50': return price > 50;
      default: return true;
    }
  }

  function rankProducts(prefs) {
    const { effects = [], types = [], thc = 'any', budget = 'any' } = prefs;
    const scored = heroicaProducts.map(p => {
      let score = 0;

      // Effects match
      if (effects.length) {
        const pe = (p.effects || '').toLowerCase().split(',').map(s => s.trim());
        effects.forEach(e => { if (pe.includes(e)) score += 3; });
      }
      // Type match
      if (types.length && types.includes(p.type)) score += 2;
      // THC band match
      if (thc !== 'any' && thcBand(p.thc_mg) === thc) score += 1.5;
      // Budget
      if (budget !== 'any' && budgetMatch(p.price_usd, budget)) score += 1.5;
      // Heuristics: bonus for CBD when pain/sleep
      if (effects.includes('pain') && p.cbd_mg >= 10) score += 1;
      if (effects.includes('sleep') && p.cbd_mg >= 10) score += 0.5;
      // Slightly prefer lower price
      score += Math.max(0, (60 - p.price_usd)) * 0.01;

      return { score, p };
    })
    .sort((a, b) => b.score - a.score)
    .map(x => x.p);

    return scored;
  }

  // Freeform Q&A with backend AI + fallback to lightweight retrieval
  async function handleUserQuery(messages, text) {
    const parsed = parseQuery(text);

    // Trigger wizard keywords
    if (/recommend|help me choose|what should i buy|advisor|guide/i.test(text)) {
      startWizard(messages);
      return;
    }

    // If specific product name
    const byName = findProductByName(text);
    if (byName) {
      showProductCardAnswer(messages, byName);
      return;
    }

    // Try backend AI first; if it streams something, stop here
    try {
      const used = await tryAIBackend(messages, text);
      if (used) return;
    } catch (e) {
      // fall through to local heuristic
      console.warn('AI backend not available, using local heuristic', e);
    }

    // Fallback to local heuristic advisor
    const thinking = addThinking(messages);
    setTimeout(() => {
      const results = filterAndScore(parsed);
      if (results.length === 0) {
        removeThinking(thinking);
        addBotMessage(messages, 'I didn’t find a good match. Try a short request like “edible for sleep” or “under $20 to relax”.');
        return;
      }

      const top = results.slice(0, Math.min(2, results.length));
      const lead = buildLeadPhrase(parsed);
      const recs = top.map(p => `${p.name} (${cap(p.type)} by ${p.brand}, ${p.price_usd.toFixed(2)})`).join(' or ');
      removeThinking(thinking);
      addBotMessage(messages, `${lead} ${recs}.`);

      const actions = top.map(p => ({ label: `View ${p.name}`, handler: () => {
        if (typeof showProductDetails === 'function') showProductDetails(p);
      }}));
      addQuickReplies(messages, actions);
    }, 250);
  }

  function findProductByName(text) {
    const lower = text.toLowerCase();
    // Exact brand + name or contains product name
    let best = null; let bestLen = 0;
    heroicaProducts.forEach(p => {
      const n = p.name.toLowerCase();
      if (lower.includes(n) && n.length > bestLen) { best = p; bestLen = n.length; }
    });
    return best;
  }

  function showProductCardAnswer(messages, p) {
    const lines = [
      `${p.name} — ${cap(p.type)} by ${p.brand}`,
      `Price: $${p.price_usd.toFixed(2)} | THC ${p.thc_mg}mg | CBD ${p.cbd_mg}mg`,
      `Effects: ${(p.effects||'')}`,
      `Terpenes: ${(p.terpenes||'')}`,
      `Store: ${p.store_name} — ${p.store_city}, ${p.store_state}`
    ];
    addBotMessage(messages, lines.join('\n'));
    addQuickReplies(messages, [{ label: `View ${p.name}`, handler: () => { if (typeof showProductDetails === 'function') showProductDetails(p); } }]);
  }

  function parseQuery(text) {
    const original = text;
    const q = text.toLowerCase();
    const tokens = q.split(/[^a-z0-9$]+/).filter(Boolean);

    // Effects
    const effects = new Set();
    tokens.forEach(t => {
      if (EFFECTS.includes(t)) effects.add(t);
      else if (EFFECT_SYNONYMS[t]) effects.add(EFFECT_SYNONYMS[t]);
    });

    // Types
    const types = new Set();
    tokens.forEach(t => {
      if (TYPES.includes(t)) types.add(t);
      else if (TYPE_SYNONYMS[t]) types.add(TYPE_SYNONYMS[t]);
    });

    // Brand
    let brand = null;
    heroicaProducts.forEach(p => {
      const b = p.brand.toLowerCase();
      if (q.includes(b)) brand = p.brand;
    });

    // Price constraints
    let minPrice = null, maxPrice = null;
    // Extract numbers with $ or standalone
    const priceMatches = q.match(/\$?\s?(\d{1,3}(?:\.\d{1,2})?)/g) || [];
    const numbers = priceMatches.map(s => parseFloat(s.replace('$','').trim())).filter(n => !isNaN(n));
    if (/under|below|less than|<=|<|cheap/i.test(original) && numbers[0] != null) {
      maxPrice = numbers[0];
    } else if (/over|above|more than|>=|>/i.test(original) && numbers[0] != null) {
      minPrice = numbers[0];
    } else if (/between|from/i.test(original) && numbers.length >= 2) {
      minPrice = Math.min(numbers[0], numbers[1]);
      maxPrice = Math.max(numbers[0], numbers[1]);
    } else if (numbers.length === 1 && /\$/.test(priceMatches[0])) {
      // Interpret `$20 edibles` as maxPrice=20
      maxPrice = numbers[0];
    }

    // THC hints
    let thcPref = 'any';
    if (/low thc|micro|light/i.test(original)) thcPref = 'low';
    else if (/high thc|strong|potent/i.test(original)) thcPref = 'high';

    return { effects: Array.from(effects), types: Array.from(types), brand, minPrice, maxPrice, thcPref };
  }

  function filterAndScore(parsed) {
    let candidates = heroicaProducts.slice();

    if (parsed.types.length) {
      candidates = candidates.filter(p => parsed.types.includes(p.type));
    }
    if (parsed.effects.length) {
      candidates = candidates.filter(p => parsed.effects.some(e => includesEffect(p, e)));
    }
    if (parsed.brand) {
      candidates = candidates.filter(p => p.brand.toLowerCase() === parsed.brand.toLowerCase());
    }
    if (parsed.minPrice != null) {
      candidates = candidates.filter(p => p.price_usd >= parsed.minPrice);
    }
    if (parsed.maxPrice != null) {
      candidates = candidates.filter(p => p.price_usd <= parsed.maxPrice);
    }

    // Score
    const scored = candidates.map(p => {
      let score = 0;
      // Effects overlap
      if (parsed.effects.length) {
        parsed.effects.forEach(e => { if (includesEffect(p, e)) score += 3; });
      }
      // Type match
      if (parsed.types.length && parsed.types.includes(p.type)) score += 2;
      // THC preference
      if (parsed.thcPref !== 'any' && thcBand(p.thc_mg) === parsed.thcPref) score += 1.5;
      // Price preference: prefer lower price when maxPrice given
      if (parsed.maxPrice != null) score += Math.max(0, (parsed.maxPrice - p.price_usd)) * 0.05;
      // General lower price preference
      score += Math.max(0, (60 - p.price_usd)) * 0.01;
      return { score, p };
    })
    .sort((a,b) => b.score - a.score)
    .map(x => x.p);

    return scored;
  }

  function buildLeadPhrase(parsed) {
    const effect = (parsed.effects && parsed.effects[0]) || null;
    const map = {
      calm: 'For stress relief and calm, try',
      relax: 'To relax, try',
      sleep: 'For better sleep, try',
      energy: 'For an energy lift, try',
      focus: 'To stay focused, try',
      creativity: 'To spark creativity, try',
      euphoria: 'For a mood boost, try',
      pain: 'For pain relief, try'
    };
    if (effect && map[effect]) return map[effect];
    return 'Top picks: try';
  }

  function toggleChip(btn) {
    btn.classList.toggle('selected');
  }
  function toggleSet(set, v) {
    if (set.has(v)) set.delete(v); else set.add(v);
  }
  function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }

  // API base (override with window.HEROICA_API_BASE if needed)
  const API_BASE = window.HEROICA_API_BASE || 'http://localhost:5000';

  function addStreamingBot(messages) {
    const el = document.createElement('div');
    el.className = 'advisor-msg bot';
    const p = document.createElement('p');
    el.appendChild(p);
    messages.appendChild(el);
    messages.scrollTop = messages.scrollHeight;
    return {
      append(txt) {
        p.textContent += txt;
        messages.scrollTop = messages.scrollHeight;
      },
      element: el
    };
  }

  async function tryAIBackend(messages, userText) {
    const thinking = addThinking(messages);
    let streamed = false;
    let streamMsg = null;
    try {
      const resp = await fetch(`${API_BASE}/api/chat`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'text/event-stream'
        },
        body: JSON.stringify({ message: userText, stream: true })
      });
      if (!resp.ok || !resp.body) {
        removeThinking(thinking);
        return false;
      }

      const reader = resp.body.getReader();
      const decoder = new TextDecoder('utf-8');
      let buffer = '';

      // Create the streaming bot message placeholder
      streamMsg = addStreamingBot(messages);
      removeThinking(thinking);

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });

        let parts = buffer.split('\n\n');
        buffer = parts.pop();
        for (const part of parts) {
          const lines = part.split('\n');
          let eventType = 'message';
          const dataLines = [];
          for (const line of lines) {
            if (line.startsWith('event:')) eventType = line.slice(6).trim();
            else if (line.startsWith('data:')) dataLines.push(line.slice(5).trim());
          }
          const data = dataLines.join('\n');
          if (eventType === 'error') {
            console.error('AI error:', data);
            continue;
          }
          if (eventType === 'done' || data === '[DONE]') {
            return streamed;
          }
          if (eventType === 'reasoning') {
            // Ignore or show somewhere else if desired
            continue;
          }
          if (data) {
            let text = data;
            try { text = JSON.parse(data); } catch(_) {}
            streamMsg.append(text);
            streamed = true;
          }
        }
      }
      return streamed;
    } catch (err) {
      console.warn('AI backend error:', err);
      try { removeThinking(thinking); } catch(_) {}
      return false;
    }
  }

  // Initialize when DOM ready
  document.addEventListener('DOMContentLoaded', initAdvisor);
})();
