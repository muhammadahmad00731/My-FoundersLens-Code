const FL_STATE = {
  page: 'home',
  userView: 'dashboard',
  adminView: 'overview',
  authTab: 'login',
  formSection: 1,
  reportSheet: 'sheet1',
  execMode: 'individual',
  activeReport: null,
  sideOpen: false,

  isRunning: false,
  isPaused: false,
  stopRequested: false,
  agentStatuses: {},
  completedCount: 0,
  liveSites: [],
  currentAgentCode: null,
  lastFormData: null,
  partialEval: null,
  partialResearch: null,
  partialAudit: null,
  inspectedCode: null,
  studioCode: 'EVAL-01',
  countdownTimer: null,
  pendingPromptIdea: ''
};

document.addEventListener('DOMContentLoaded', () => {
  renderHowItWorksTables();
  renderAllScrollingColumns();
  renderAllEmbeddedNotifStacks();
  initAllCodeWidgets();
  renderAgentGridsInitial();
  initLaunchCountdown();
  loadDraft();
  syncAuthUI();
  attachFormAutoSave();
  attachKeyboardShortcuts();
});

function escapeHtml(str) {
  if (str === null || str === undefined) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

function safeUrl(raw) {
  const s = String(raw || '').trim();
  return /^https?:\/\//i.test(s) ? s : '';
}

function toggleKeyVisibility(id) {
  const inp = document.getElementById(id);
  if (inp) inp.type = inp.type === 'password' ? 'text' : 'password';
}

// ============================================================================
// MODULE 8: GLOBAL LIVE NOTIFICATION STACK + EMBEDDED PAGE STACKS
// ============================================================================
function pushNotification(title, detail, tone = 'info') {
  const stack = document.getElementById('notification-stack');
  if (!stack) return;
  const accent = tone === 'error' ? 'border-l-red-500'
    : (tone === 'warn' ? 'border-l-amber-400'
    : (tone === 'success' ? 'border-l-laserlime' : 'border-l-ultraviolet'));
  const badge = tone === 'error' ? 'ALERT' : (tone === 'warn' ? 'NOTICE' : (tone === 'success' ? 'VERIFIED' : 'SYSTEM'));

  const el = document.createElement('div');
  el.className = `notif-item pointer-events-auto bg-night/95 backdrop-blur-sm text-white px-3.5 py-2.5 border border-white/15 border-l-4 ${accent} rounded-sm shadow-xl`;
  el.innerHTML = `
    <div class="flex items-center justify-between gap-2">
      <span class="font-mono text-[9.5px] uppercase tracking-wider text-laserlime font-bold">${escapeHtml(badge)}</span>
      <span class="font-mono text-[9px] text-white/45">${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}</span>
    </div>
    <div class="text-xs font-semibold text-white mt-0.5 leading-snug">${escapeHtml(title)}</div>
    ${detail ? `<div class="text-[11px] text-white/70 mt-0.5 leading-snug">${escapeHtml(detail)}</div>` : ''}
  `;
  stack.prepend(el);
  while (stack.children.length > 4) stack.lastElementChild.remove();
  setTimeout(() => { if (el.parentNode) el.remove(); }, 5200);
}

function renderNotifList(targetId, events) {
  const el = document.getElementById(targetId);
  if (!el) return;
  el.innerHTML = events.map((ev, i) => `
    <div class="p-3 bg-night text-white border border-white/10 border-l-4 ${ev.cls} rounded-sm flex items-start justify-between gap-3" style="opacity:${Math.max(0.7, 1 - i * 0.08)}">
      <div class="min-w-0">
        <div class="flex items-center gap-2 font-mono text-[9.5px]">
          <span class="text-laserlime font-bold">${escapeHtml(ev.tag)}</span>
          <span class="text-white/50">${escapeHtml(ev.code)}</span>
        </div>
        <div class="text-xs text-white/90 mt-0.5 truncate">${escapeHtml(ev.msg)}</div>
      </div>
      <span class="font-mono text-[9.5px] text-white/40 shrink-0">${escapeHtml(ev.time || ('0.' + (i + 2) + 's'))}</span>
    </div>
  `).join('');
}

function renderAllEmbeddedNotifStacks() {
  renderNotifList('home-notif-stack', [
    { tag: 'VERIFIED', code: 'EVAL-01', msg: 'Pain severity verified — 9/10 across target ICP.', cls: 'border-l-laserlime', time: '0.4s' },
    { tag: 'FAILOVER', code: 'API-v5', msg: 'AQ.* key auto-routed cleanly to Google AI Studio.', cls: 'border-l-amber-400', time: '0.6s' },
    { tag: 'RBAC', code: 'AUTH', msg: '32 private .docx agent manuals locked to Admin role.', cls: 'border-l-ultraviolet', time: 'LIVE' },
    { tag: 'COMPLETE', code: 'AUDIT-01', msg: '32/32 specialists audited. 4-sheet PDF ready.', cls: 'border-l-laserlime', time: 'DONE' }
  ]);
  renderNotifList('how-notif-stack', [
    { tag: 'PHASE 01', code: 'EVAL 1–15', msg: '15 isolated scoring calls across 100% weighted matrix.', cls: 'border-l-ultraviolet', time: 'PASS 1' },
    { tag: 'PHASE 02', code: 'RES 1–16', msg: '16 pillar dossiers citing live portals & lean tools.', cls: 'border-l-laserlime', time: 'PASS 2' },
    { tag: 'RECOVERY', code: 'QUEUE', msg: 'Stalled tasks auto-deferred & retried across 2 sweeps.', cls: 'border-l-amber-400', time: 'AUTO' },
    { tag: 'PHASE 03', code: 'AUDIT-01', msg: 'Red-team auditor recalibrates scores & fatal flaws.', cls: 'border-l-laserlime', time: 'FINAL' }
  ]);
  renderNotifList('cases-notif-stack', [
    { tag: 'GLOBAL GO', code: '82.6 / 100', msg: 'SchemaDock routed to USD Merchant-of-Record checkout.', cls: 'border-l-laserlime', time: 'CASE 1' },
    { tag: 'PIVOT FIX', code: '75.8 / 100', msg: 'BazaarPulse shifted Meta fees to pass-through WABA.', cls: 'border-l-amber-400', time: 'CASE 2' },
    { tag: 'FATAL FLAW', code: '49.3 / 100', msg: 'KisanBridge CAPEX blocker caught — saved $4,000.', cls: 'border-l-red-500', time: 'CASE 3' }
  ]);
  renderNotifList('pricing-notif-stack', [
    { tag: 'INCLUDED', code: 'TOKENS', msg: 'All 32 specialist calls covered by your credit balance.', cls: 'border-l-laserlime', time: '$0 KEY' },
    { tag: 'TRIAL', code: '3 CREDITS', msg: 'Every new founder signup starts with 3 free audits.', cls: 'border-l-ultraviolet', time: 'ACTIVE' },
    { tag: 'FAILOVER', code: 'SLA 99.9%', msg: 'Automatic backup provider failover prevents failed runs.', cls: 'border-l-amber-400', time: 'LIVE' }
  ]);
  renderNotifList('auth-notif-stack', [
    { tag: 'ISOLATED', code: 'USER ROLE', msg: 'Clean founder dashboard, private archive & credits.', cls: 'border-l-ultraviolet', time: 'SAFE' },
    { tag: 'LOCKED', code: 'ADMIN ROLE', msg: 'API keys & 32 .docx prompts invisible to users.', cls: 'border-l-laserlime', time: 'GUARDED' },
    { tag: 'HASHED', code: 'SHA-256', msg: 'Passwords salted & hashed locally before storage.', cls: 'border-l-amber-400', time: 'AUTH' }
  ]);
  refreshDynamicPanelNotifs();
}

function refreshDynamicPanelNotifs() {
  const user = FL_AUTH.getSession();
  const reports = getScopedReports();
  renderNotifList('user-notif-stack', [
    { tag: 'CREDITS', code: (user && user.plan || 'starter').toUpperCase(), msg: user ? (user.role === 'admin' || user.plan === 'accelerator' ? 'Unlimited audits active on your account.' : `${user.credits} audit credit(s) available for launch.`) : 'Sign in to view credits.', cls: 'border-l-laserlime', time: 'NOW' },
    { tag: 'ARCHIVE', code: `${reports.length} SAVED`, msg: reports.length ? `Latest report: ${reports[0].formData?.q4_company || 'Audit'}` : 'Run your first brief to populate your private archive.', cls: 'border-l-ultraviolet', time: 'SYNCED' },
    { tag: 'ENGINE', code: 'MANAGED', msg: 'All 32 specialists online — zero API setup required.', cls: 'border-l-laserlime', time: 'READY' }
  ]);

  const tel = FL_API.getTelemetry();
  const admEvents = tel.length
    ? tel.slice(0, 4).map(t => ({
        tag: t.event || 'EVENT',
        code: (t.provider || 'API').slice(0, 14),
        msg: t.detail || 'Telemetry recorded',
        cls: t.level === 'error' ? 'border-l-red-500' : (t.level === 'warn' ? 'border-l-amber-400' : 'border-l-laserlime'),
        time: new Date(t.ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      }))
    : [
        { tag: 'GATEWAY', code: 'v5.0', msg: 'Zero-error AQ.* & Groq /models auto-discovery armed.', cls: 'border-l-laserlime', time: 'READY' },
        { tag: 'STUDIO', code: '32 .DOCX', msg: 'All 32 specialist folders synced & ready for overrides.', cls: 'border-l-ultraviolet', time: 'SYNCED' },
        { tag: 'RBAC', code: 'USERS', msg: `${FL_AUTH.getUsers().length} registered accounts managed in ledger.`, cls: 'border-l-amber-400', time: 'LIVE' }
      ];
  renderNotifList('admin-notif-stack', admEvents);
}

// ============================================================================
// MODULE 10: SYNCHRONIZED LAUNCH COUNTDOWN ACROSS ALL 7 PAGES
// ============================================================================
function getCountdownTarget() {
  try {
    const raw = Number(localStorage.getItem(FL_CONFIG.STORAGE_KEYS.COUNTDOWN) || 0);
    if (raw && raw > Date.now()) return raw;
  } catch (_) {}
  const target = Date.now() + 14 * 24 * 60 * 60 * 1000;
  try { localStorage.setItem(FL_CONFIG.STORAGE_KEYS.COUNTDOWN, String(target)); } catch (_) {}
  return target;
}

function resetLaunchCountdown(days = 14) {
  const target = Date.now() + days * 24 * 60 * 60 * 1000;
  try { localStorage.setItem(FL_CONFIG.STORAGE_KEYS.COUNTDOWN, String(target)); } catch (_) {}
  tickCountdown();
  pushNotification('Countdown Reset', `14-day pilot sprint timer armed (${days}d 00h 00m).`, 'info');
}

function tickCountdown() {
  const diff = Math.max(0, getCountdownTarget() - Date.now());
  const pad = n => String(n).padStart(2, '0');
  const vals = {
    days: pad(Math.floor(diff / 86400000)),
    hours: pad(Math.floor((diff % 86400000) / 3600000)),
    mins: pad(Math.floor((diff % 3600000) / 60000)),
    secs: pad(Math.floor((diff % 60000) / 1000))
  };
  document.querySelectorAll('[data-cd]').forEach(el => {
    const k = el.getAttribute('data-cd');
    if (vals[k] !== undefined) el.textContent = vals[k];
  });
}

function initLaunchCountdown() {
  tickCountdown();
  if (FL_STATE.countdownTimer) clearInterval(FL_STATE.countdownTimer);
  FL_STATE.countdownTimer = setInterval(tickCountdown, 1000);
}

// ============================================================================
// MODULE 5: SCROLLING CARD COLUMNS ACROSS ALL 7 PAGES
// ============================================================================
function renderAllScrollingColumns() {
  const evalCards = FL_CONFIG.EVAL_AGENTS.map(a => `
    <div onclick="handleAgentCardShortcut('${a.code}')" class="p-3.5 bg-white border border-border hover:border-ultraviolet rounded-sm cursor-pointer transition-colors mb-3">
      <div class="flex items-center justify-between font-mono text-[10px]">
        <span class="font-bold text-ultraviolet">${a.code}</span>
        <span class="px-1.5 py-0.5 bg-surface border border-border font-bold text-night">${a.weight}% WT</span>
      </div>
      <div class="font-semibold text-xs text-night mt-1.5">${escapeHtml(a.shortName)}</div>
      <div class="text-[11px] text-night/60 mt-1 line-clamp-2">${escapeHtml(a.taskNow)}</div>
    </div>
  `).join('');

  const resCards = FL_CONFIG.RESEARCH_AGENTS.map(a => `
    <div onclick="handleAgentCardShortcut('${a.code}')" class="p-3.5 bg-white border border-border hover:border-ultraviolet rounded-sm cursor-pointer transition-colors mb-3">
      <div class="flex items-center justify-between font-mono text-[10px]">
        <span class="font-bold text-night/70">${a.code}</span>
        <span class="px-1.5 py-0.5 bg-night text-laserlime font-bold">RESEARCH</span>
      </div>
      <div class="font-semibold text-xs text-night mt-1.5">${escapeHtml(a.shortName)}</div>
      <div class="text-[11px] text-night/60 mt-1 line-clamp-2">${escapeHtml(a.taskNow)}</div>
    </div>
  `).join('');

  const setCol = (id, html) => { const el = document.getElementById(id); if (el) el.innerHTML = html + html; };
  setCol('scroll-home-eval', evalCards);
  setCol('scroll-home-res', resCards);

  const howCards = [
    { tag: 'METHOD 01', title: 'Strict JSON Schema', desc: 'Native structured JSON output on primary provider.' },
    { tag: 'METHOD 02', title: 'Universal Prompt-JSON', desc: 'Balanced-brace extractor & auto-repair parser.' },
    { tag: 'METHOD 03', title: 'Live /models Discovery', desc: 'Queries Gemini & Groq /models dynamically on 404.' },
    { tag: 'METHOD 04', title: 'Compact Backoff Retry', desc: 'Smart cooldown & compressed payload on HTTP 429.' },
    { tag: 'METHOD 05', title: 'Backup Provider Failover', desc: 'Instant switch to secondary provider key.' },
    { tag: 'SWEEP 1–2', title: 'Deferred Recovery Queue', desc: 'Temporarily skips stalled tasks & retries cleanly.' }
  ].map(c => `
    <div class="p-3.5 bg-surface border border-border rounded-sm mb-3">
      <div class="font-mono text-[10px] font-bold text-ultraviolet">${c.tag}</div>
      <div class="font-bold text-xs text-night mt-1">${c.title}</div>
      <div class="text-[11px] text-night/65 mt-0.5">${c.desc}</div>
    </div>
  `).join('');
  setCol('scroll-how-col', howCards);

  const caseCards = [
    { tag: 'SCHEMADOCK • 82.6', title: 'USD Merchant-of-Record', desc: 'Unlocked $49–$199 global SaaS billing from Lahore.' },
    { tag: 'BAZAARPULSE • 75.8', title: 'Margin Trap Resolved', desc: 'Switched Meta API fees to merchant pass-through.' },
    { tag: 'KISANBRIDGE • 49.3', title: 'Fatal CAPEX Caught', desc: 'Stopped $4k savings burn via $0-code pivot.' },
    { tag: 'AUDIT-01', title: 'Zero Fantasy Metrics', desc: 'Every stat tagged VERIFIED, ESTIMATE, or UNVALIDATED.' }
  ].map(c => `
    <div class="p-3 bg-surface border border-border rounded-sm mb-2.5">
      <div class="font-mono text-[9.5px] font-bold text-ultraviolet">${c.tag}</div>
      <div class="font-bold text-xs text-night mt-0.5">${c.title}</div>
      <div class="text-[11px] text-night/65 mt-0.5">${c.desc}</div>
    </div>
  `).join('');
  setCol('scroll-cases-col', caseCards);
  setCol('scroll-auth-col', caseCards);

  const pricingCards = [
    { tag: 'SHEET 01', title: '15-Param Weighted Matrix', desc: 'Domestic vs Global scoring calibrated by AUDIT-01.' },
    { tag: 'SHEET 02', title: '16-Pillar Strategic Dossier', desc: 'GTM, tech stack, pricing, legal & 14-day sprint.' },
    { tag: 'SHEET 03', title: 'Verified Source Register', desc: 'Every cited URL, portal, and lean software tool.' },
    { tag: 'SHEET 04', title: '90-Second Pitch Script', desc: '5-scene executive storyboard ready for investors.' }
  ].map(c => `
    <div class="p-3 bg-surface border border-border rounded-sm mb-2.5">
      <div class="font-mono text-[9.5px] font-bold text-ultraviolet">${c.tag}</div>
      <div class="font-bold text-xs text-night mt-0.5">${c.title}</div>
      <div class="text-[11px] text-night/65 mt-0.5">${c.desc}</div>
    </div>
  `).join('');
  setCol('scroll-pricing-col', pricingCards);

  const sprintCards = [
    { tag: 'DAYS 01–03', title: 'Customer Pain Interviews', desc: 'Validate urgency with 10 ICP buyers & lock 3 pilot LOIs.' },
    { tag: 'DAYS 04–07', title: 'Lean Serverless V1', desc: 'Deploy core workflow on $0 cloud tiers.' },
    { tag: 'DAYS 08–11', title: 'Founding Pilot Onboarding', desc: 'Measure hard ROI metrics & cut friction.' },
    { tag: 'DAYS 12–14', title: 'Go / Pivot Revenue Gate', desc: 'Collect first recurring revenue before scaling.' }
  ].map(c => `
    <div class="p-3 bg-surface border border-border rounded-sm mb-2.5">
      <div class="font-mono text-[9.5px] font-bold text-ultraviolet">${c.tag}</div>
      <div class="font-bold text-xs text-night mt-0.5">${c.title}</div>
      <div class="text-[11px] text-night/65 mt-0.5">${c.desc}</div>
    </div>
  `).join('');
  setCol('scroll-user-col', sprintCards);

  const adminCards = getAll32AgentMeta().slice(0, 12).map(a => `
    <div onclick="openAdminPanel('studio'); selectStudioAgent('${a.code}')" class="p-2.5 bg-surface border border-border hover:border-ultraviolet rounded-sm cursor-pointer mb-2">
      <div class="flex items-center justify-between font-mono text-[9.5px]">
        <span class="font-bold text-ultraviolet">${a.code}</span>
        <span class="text-night/50">.DOCX</span>
      </div>
      <div class="font-semibold text-xs text-night mt-0.5 truncate">${escapeHtml(a.shortName)}</div>
    </div>
  `).join('');
  setCol('scroll-admin-col', adminCards);
}

function handleAgentCardShortcut(code) {
  if (FL_AUTH.isAdmin()) {
    openAdminPanel('studio');
    selectStudioAgent(code);
  } else {
    openPrimaryRolePanel();
  }
}

// ============================================================================
// MODULE 9: CODE EDITOR TYPE WIDGETS ACROSS ALL 7 PAGES
// ============================================================================
const CODE_SNIPPETS = {
  home: {
    failover: [
      '<span class="code-cm">// FoundersLens v5 — Zero-Error 5-Method API Failover</span>',
      '<span class="code-kw">async function</span> executeSpecialist(agent, payload) {',
      '  <span class="code-kw">const</span> chain = [<span class="code-str">"StrictJSON"</span>, <span class="code-str">"UniversalJSON"</span>, <span class="code-str">"LiveDiscovery"</span>, <span class="code-str">"CompactRetry"</span>, <span class="code-str">"BackupAPI"</span>];',
      '  <span class="code-kw">for</span> (<span class="code-kw">const</span> step <span class="code-kw">of</span> chain) {',
      '    <span class="code-kw">try</span> { <span class="code-kw">return await</span> runProvider(agent, step, payload); }',
      '    <span class="code-kw">catch</span> (e) { telemetry.log(agent.code, step, e.status); }',
      '  }',
      '  deferredQueue.push(agent); <span class="code-cm">// Auto-recovered on final sweep</span>',
      '}'
    ],
    rbac: [
      '<span class="code-cm">// Strict Admin vs Founder Isolation Guard</span>',
      '<span class="code-kw">function</span> authorizeRoute(page, session) {',
      '  <span class="code-kw">if</span> (page === <span class="code-str">"admin"</span> &amp;&amp; session?.role !== <span class="code-str">"admin"</span>) {',
      '    <span class="code-kw">return</span> redirect(<span class="code-str">"user"</span>, <span class="code-str">"Admin access required"</span>);',
      '  }',
      '  <span class="code-kw">return</span> { allowed: <span class="code-kw">true</span>, role: session.role };',
      '}'
    ],
    schema: [
      '{',
      '  <span class="code-key">"venture"</span>: <span class="code-str">"SchemaDock"</span>,',
      '  <span class="code-key">"audited_score"</span>: <span class="code-num">82.6</span>,',
      '  <span class="code-key">"verdict"</span>: <span class="code-str">"HIGH SCALABILITY — GLOBAL FIRST"</span>,',
      '  <span class="code-key">"specialists_completed"</span>: <span class="code-str">"32 / 32"</span>,',
      '  <span class="code-key">"fatal_flaw"</span>: <span class="code-kw">false</span>',
      '}'
    ]
  },
  how: {
    orch: [
      '<span class="code-cm">// 3-Phase Orchestrator with Deferred Recovery</span>',
      '<span class="code-kw">await</span> runPhase(<span class="code-str">"EVAL_15"</span>, EVAL_AGENTS);',
      '<span class="code-kw">await</span> runPhase(<span class="code-str">"RES_16"</span>, RESEARCH_AGENTS);',
      '<span class="code-kw">if</span> (deferredQueue.length) <span class="code-kw">await</span> runRecoverySweeps(<span class="code-num">2</span>);',
      '<span class="code-kw">const</span> audited = <span class="code-kw">await</span> runRedTeam(<span class="code-str">"AUDIT-01"</span>);'
    ],
    weights: [
      '{',
      '  <span class="code-key">"EVAL-01_Problem_Fit"</span>: <span class="code-num">12</span>, <span class="code-key">"EVAL-02_Market_Size"</span>: <span class="code-num">10</span>,',
      '  <span class="code-key">"EVAL-03_Demand_WTP"</span>: <span class="code-num">10</span>, <span class="code-key">"EVAL-08_Unit_Economics"</span>: <span class="code-num">10</span>,',
      '  <span class="code-key">"EVAL-04_PMF"</span>: <span class="code-num">8</span>, <span class="code-key">"EVAL-07_Business_Model"</span>: <span class="code-num">8</span>,',
      '  <span class="code-key">"total_weight_percent"</span>: <span class="code-num">100</span>',
      '}'
    ],
    audit: [
      '{',
      '  <span class="code-key">"agent"</span>: <span class="code-str">"AUDIT-01"</span>,',
      '  <span class="code-key">"checks"</span>: [<span class="code-str">"CAPEX_PHYSICS"</span>, <span class="code-str">"MARGIN_TRAP"</span>, <span class="code-str">"FATAL_FLAW"</span>],',
      '  <span class="code-key">"outputs"</span>: [<span class="code-str">"calibrated_scores_15"</span>, <span class="code-str">"sprint_14_days"</span>]',
      '}'
    ]
  },
  cases: {
    sd: [
      '{',
      '  <span class="code-key">"case"</span>: <span class="code-str">"SchemaDock"</span>, <span class="code-key">"score"</span>: <span class="code-num">82.6</span>,',
      '  <span class="code-key">"domestic"</span>: <span class="code-num">48</span>, <span class="code-key">"global"</span>: <span class="code-num">88</span>,',
      '  <span class="code-key">"audit_fix"</span>: <span class="code-str">"Use Paddle/LemonSqueezy MoR for $49–$199 USD"</span>',
      '}'
    ],
    bp: [
      '{',
      '  <span class="code-key">"case"</span>: <span class="code-str">"BazaarPulse AI"</span>, <span class="code-key">"score"</span>: <span class="code-num">75.8</span>,',
      '  <span class="code-key">"flaw_caught"</span>: <span class="code-str">"Flat PKR fee burns margin under Meta USD pricing"</span>,',
      '  <span class="code-key">"verified_fix"</span>: <span class="code-str">"Merchant-owned WABA pass-through -> 78% margin"</span>',
      '}'
    ],
    kb: [
      '{',
      '  <span class="code-key">"case"</span>: <span class="code-str">"KisanBridge"</span>, <span class="code-key">"score"</span>: <span class="code-num">49.3</span>,',
      '  <span class="code-key">"fatal_flaw"</span>: <span class="code-kw">true</span>,',
      '  <span class="code-key">"capital_saved"</span>: <span class="code-str">"$4,000 protected via $0 WhatsApp pivot"</span>',
      '}'
    ]
  },
  pricing: {
    credits: [
      '{',
      '  <span class="code-key">"starter_trial"</span>: { <span class="code-key">"price"</span>: <span class="code-str">"$0"</span>, <span class="code-key">"credits"</span>: <span class="code-num">3</span> },',
      '  <span class="code-key">"founder_pro"</span>:   { <span class="code-key">"price"</span>: <span class="code-str">"$19"</span>, <span class="code-key">"credits"</span>: <span class="code-num">15</span> },',
      '  <span class="code-key">"accelerator"</span>:   { <span class="code-key">"price"</span>: <span class="code-str">"$79/mo"</span>, <span class="code-key">"credits"</span>: <span class="code-str">"UNLIMITED"</span> },',
      '  <span class="code-key">"tokens_covered"</span>: <span class="code-kw">true</span>',
      '}'
    ],
    sla: [
      '<span class="code-kw">export const</span> MANAGED_SLA = {',
      '  <span class="code-key">userApiKeyRequired</span>: <span class="code-kw">false</span>,',
      '  <span class="code-key">failoverLayers</span>: <span class="code-num">5</span>,',
      '  <span class="code-key">zeroDropGuarantee</span>: <span class="code-kw">true</span>',
      '};'
    ]
  },
  auth: {
    guard: [
      '<span class="code-cm">// Role-Based Access Control (Admin vs Founder)</span>',
      '<span class="code-kw">if</span> (user.role === <span class="code-str">"admin"</span>) routeTo(<span class="code-str">"Admin Command Panel"</span>);',
      '<span class="code-kw">else</span> routeTo(<span class="code-str">"Founder User Panel"</span>);',
      '<span class="code-cm">// Users never see API keys, .docx studio, or admin logs</span>'
    ],
    token: [
      '{',
      '  <span class="code-key">"auth"</span>: <span class="code-str">"SHA-256 Salted Session"</span>,',
      '  <span class="code-key">"roles"</span>: [<span class="code-str">"user"</span>, <span class="code-str">"admin"</span>],',
      '  <span class="code-key">"ip_protection"</span>: <span class="code-str">"Prompts &amp; keys isolated to Admin"</span>',
      '}'
    ]
  },
  user: {
    brief: [
      '{',
      '  <span class="code-key">"brief_steps"</span>: <span class="code-num">4</span>, <span class="code-key">"questions"</span>: <span class="code-num">22</span>,',
      '  <span class="code-key">"engine"</span>: <span class="code-str">"Managed 32-Agent Diligence"</span>,',
      '  <span class="code-key">"exports"</span>: [<span class="code-str">"Boardroom PDF"</span>, <span class="code-str">"Markdown"</span>, <span class="code-str">"JSON"</span>]',
      '}'
    ],
    export: [
      '<span class="code-cm"># FOUNDERSLENS — 4-SHEET EXECUTIVE DOSSIER</span>',
      '<span class="code-key">## Sheet 01:</span> <span class="code-str">15-Parameter Weighted Matrix</span>',
      '<span class="code-key">## Sheet 02:</span> <span class="code-str">16-Pillar Strategic Blueprint</span>',
      '<span class="code-key">## Sheet 03:</span> <span class="code-str">Verified Portals &amp; Lean Tool Stack</span>',
      '<span class="code-key">## Sheet 04:</span> <span class="code-str">90-Second Investor Pitch Script</span>'
    ]
  },
  admin: {
    router: [
      '<span class="code-cm">// v5.0 Bulletproof Prefix + Live Discovery Router</span>',
      '<span class="code-kw">if</span> (key.startsWith(<span class="code-str">"AIza"</span>) || key.startsWith(<span class="code-str">"AQ."</span>))',
      '  <span class="code-kw">return</span> probeGemini(<span class="code-str">"AI_Studio -> Vertex_Express -> /v1beta/models"</span>);',
      '<span class="code-kw">if</span> (key.startsWith(<span class="code-str">"gsk_"</span>))',
      '  <span class="code-kw">return</span> probeGroq(<span class="code-str">"llama-3.3-70b-versatile -> /v1/models"</span>);'
    ],
    config: [
      '{',
      '  <span class="code-key">"policy"</span>: <span class="code-str">"ADMIN_MANAGED_KEYS"</span>,',
      '  <span class="code-key">"docx_manuals"</span>: <span class="code-num">32</span>,',
      '  <span class="code-key">"zero_false_mistral"</span>: <span class="code-kw">true</span>',
      '}'
    ]
  }
};

function renderCodeWidget(page, tab) {
  const group = CODE_SNIPPETS[page];
  if (!group) return;
  Object.keys(group).forEach(k => {
    const btn = document.getElementById(`code-${page}-${k}`);
    if (btn) {
      btn.className = k === tab
        ? 'px-2.5 py-1 font-mono text-[10px] bg-white/10 text-laserlime border-b-2 border-laserlime'
        : 'px-2.5 py-1 font-mono text-[10px] text-white/55 hover:text-white';
    }
  });
  const body = document.getElementById(`code-body-${page}`);
  if (!body) return;
  const lines = group[tab] || Object.values(group)[0];
  body.innerHTML = lines.map((ln, idx) => `
    <div class="flex gap-3.5 leading-6">
      <span class="w-4 text-right text-white/30 select-none shrink-0">${String(idx + 1).padStart(2, '0')}</span>
      <span class="whitespace-pre-wrap break-all">${ln}</span>
    </div>
  `).join('');
}

function initAllCodeWidgets() {
  renderCodeWidget('home', 'failover');
  renderCodeWidget('how', 'orch');
  renderCodeWidget('cases', 'sd');
  renderCodeWidget('pricing', 'credits');
  renderCodeWidget('auth', 'guard');
  renderCodeWidget('user', 'brief');
  renderCodeWidget('admin', 'router');
}

// ============================================================================
// MODULE 7: CONTEXTUAL AI PROMPT BOXES ON EVERY PAGE
// ============================================================================
function fillPromptChip(text) {
  const inp = document.getElementById('hero-ai-prompt');
  if (inp) { inp.value = text; inp.focus(); }
}

function prefillIdeaIntoBrief(text) {
  const titleMatch = text.split(/[:\-—]/)[0].trim().split(/\s+/).slice(0, 3).join(' ');
  const q4 = document.getElementById('q4_company');
  const q6 = document.getElementById('q6_core_idea');
  if (q4 && !q4.value.trim()) q4.value = titleMatch || 'New Venture';
  if (q6) q6.value = text;
  try { localStorage.setItem(FL_CONFIG.STORAGE_KEYS.DRAFT, JSON.stringify(collectFormData())); } catch (_) {}
}

function submitHeroPrompt() {
  const inp = document.getElementById('hero-ai-prompt');
  const text = (inp ? inp.value : '').trim();
  if (text) {
    FL_STATE.pendingPromptIdea = text;
    prefillIdeaIntoBrief(text);
  }
  if (!FL_AUTH.getSession()) {
    openAuthPage('signup');
    pushNotification('Sign In to Run Audit', 'Your venture concept is saved and will open directly in your brief after sign-in.', 'info');
    return;
  }
  openUserPanel('intake');
  goToFormSection(1);
  if (text) pushNotification('Venture Concept Loaded', 'Pre-filled into your 4-step brief.', 'success');
}

function filterArchitectureAgents(query) {
  const q = String(query || '').trim().toLowerCase();
  document.querySelectorAll('#how-eval-list > div, #how-res-list > div').forEach(row => {
    const txt = (row.textContent || '').toLowerCase();
    row.classList.toggle('hidden', Boolean(q) && !txt.includes(q));
  });
}

function filterCaseCards(query) {
  const q = String(query || '').trim().toLowerCase();
  document.querySelectorAll('.case-card-item').forEach(card => {
    const tags = (card.getAttribute('data-case-tags') || '').toLowerCase() + ' ' + (card.textContent || '').toLowerCase();
    card.classList.toggle('hidden', Boolean(q) && !tags.includes(q));
  });
}

function runPlanEstimator() {
  const inp = document.getElementById('pricing-ai-prompt');
  const out = document.getElementById('pricing-estimator-out');
  if (!inp || !out) return;
  const txt = inp.value.trim().toLowerCase();
  let rec = '<strong>Recommended: Starter Trial ($0)</strong> — Includes 3 full managed audits so you can validate your first venture with zero setup.';
  if (/accelerator|cohort|agency|team|unlimited|20|30|50|admin|custom|docx/i.test(txt)) {
    rec = '<strong>Recommended: Accelerator Studio ($79/mo)</strong> — Unlimited cohort audits, Admin Control Panel, user credit management, and 32 private .docx agent manuals.';
  } else if (/pro|multiple|5|10|15|investor|pitch|serious/i.test(txt)) {
    rec = '<strong>Recommended: Founder Pro ($19 / 15 Credits)</strong> — Covers 15 full 32-agent audits with all AI tokens included and priority failover.';
  }
  out.innerHTML = rec;
  out.classList.remove('hidden');
}

function submitAuthIdeaPrompt() {
  const inp = document.getElementById('auth-ai-prompt');
  const text = (inp ? inp.value : '').trim();
  if (!text) return;
  FL_STATE.pendingPromptIdea = text;
  prefillIdeaIntoBrief(text);
  pushNotification('Idea Saved for Post-Login', 'Sign in or create an account to launch immediately.', 'success');
}

function submitUserDashboardPrompt() {
  const inp = document.getElementById('user-ai-prompt');
  const text = (inp ? inp.value : '').trim();
  if (text) prefillIdeaIntoBrief(text);
  switchUserView('intake');
  goToFormSection(1);
  if (text) pushNotification('Brief Pre-Filled', 'Complete the remaining fields to launch your 32-agent audit.', 'success');
}

function runAdminCommand() {
  if (!FL_AUTH.isAdmin()) return;
  const inp = document.getElementById('admin-cmd-prompt');
  const cmd = (inp ? inp.value : '').trim();
  if (!cmd) return;
  const up = cmd.toUpperCase();
  const agentMatch = up.match(/\b(EVAL-(?:0[1-9]|1[0-5])|RES-(?:0[1-9]|1[0-6])|AUDIT-01)\b/);
  if (agentMatch) {
    switchAdminView('studio');
    selectStudioAgent(agentMatch[1]);
    pushNotification('Studio Opened', `Loaded ${agentMatch[1]} manual.`, 'info');
    return;
  }
  if (/test\s*api|gateway|key/i.test(cmd)) {
    switchAdminView('api');
    if (/test/i.test(cmd)) runApiConnectionTest(false);
    return;
  }
  if (/telemetry|log|audit/i.test(cmd)) {
    switchAdminView('telemetry');
    return;
  }
  switchAdminView('users');
  const search = document.getElementById('admin-user-search');
  if (search) {
    search.value = /user/i.test(cmd) && cmd.length < 7 ? '' : cmd;
    renderAdminUsersTable();
  }
}

// ============================================================================
// NAVIGATION + REPLAY LOAD-IN SEQUENCE + STRICT ROLE GUARDS
// ============================================================================
function replayLoadSequence(sectionEl) {
  if (!sectionEl) return;
  sectionEl.querySelectorAll('.load-seq-1, .load-seq-2, .load-seq-3, .load-seq-4, .load-seq-5').forEach(el => {
    el.style.animation = 'none';
    void el.offsetWidth;
    el.style.animation = '';
  });
}

function navigatePage(page) {
  // Strict RBAC route guards
  const user = FL_AUTH.getSession();
  if (page === 'admin') {
    if (!user) {
      openAuthPage('login');
      pushNotification('Admin Sign-In Required', 'Authenticate with an Administrator account to access Admin Command.', 'warn');
      return;
    }
    if (!FL_AUTH.isAdmin(user)) {
      pushNotification('Access Restricted', 'Admin Control Panel is restricted strictly to Administrators.', 'error');
      navigatePage('user');
      return;
    }
  }
  if (page === 'user' && !user) {
    openAuthPage('login');
    pushNotification('Sign In Required', 'Sign in or create a free founder account to access your User Panel.', 'info');
    return;
  }

  FL_STATE.page = page;
  ['home', 'how', 'cases', 'pricing', 'auth', 'user', 'admin'].forEach(p => {
    const sec = document.getElementById(`page-${p}`);
    if (sec) {
      const show = p === page;
      sec.classList.toggle('hidden', !show);
      if (show) {
        sec.classList.remove('page-fade');
        void sec.offsetWidth;
        sec.classList.add('page-fade');
        replayLoadSequence(sec);
      }
    }
    const nav = document.getElementById(`nav-${p}`);
    if (nav) {
      if (p === 'admin') {
        nav.className = (user && user.role === 'admin' ? '' : 'hidden ') + (p === page
          ? 'px-3 py-1.5 text-xs font-bold text-night bg-laserlime border border-night rounded-sm transition-colors'
          : 'px-3 py-1.5 text-xs font-bold text-night bg-laserlime/40 border border-night/20 hover:bg-laserlime rounded-sm transition-colors');
      } else {
        const baseHidden = (p === 'user' && !user) ? 'hidden ' : '';
        nav.className = baseHidden + (p === page
          ? 'px-3 py-1.5 text-xs font-semibold text-ultraviolet bg-ultraviolet/10 rounded-sm transition-colors'
          : 'px-3 py-1.5 text-xs font-medium text-night/70 hover:text-night hover:bg-surface rounded-sm transition-colors');
      }
    }
  });
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function openAuthPage(tab = 'login') {
  navigatePage('auth');
  switchAuthTab(tab);
}

function openPrimaryRolePanel() {
  const user = FL_AUTH.getSession();
  if (!user) { openAuthPage('login'); return; }
  if (user.role === 'admin') openAdminPanel('overview');
  else openUserPanel('dashboard');
}

function openUserPanel(view = 'dashboard') {
  if (!FL_AUTH.getSession()) { openAuthPage('login'); return; }
  navigatePage('user');
  switchUserView(view);
}

function switchUserView(view) {
  if (!FL_AUTH.getSession()) { openAuthPage('login'); return; }
  FL_STATE.userView = view;
  ['dashboard', 'intake', 'pipeline', 'report', 'account'].forEach(v => {
    const el = document.getElementById(`user-view-${v}`);
    if (el) el.classList.toggle('hidden', v !== view);
    const btn = document.getElementById(`u-tab-${v}`);
    if (btn) {
      btn.className = v === view
        ? 'flex-1 sm:flex-none px-3.5 py-2 font-mono text-[10.5px] uppercase font-semibold bg-night text-white transition-colors'
        : 'flex-1 sm:flex-none px-3.5 py-2 font-mono text-[10.5px] uppercase font-semibold bg-white text-night hover:bg-surface border-l border-border transition-colors';
    }
  });
  if (view === 'dashboard') refreshUserDashboard();
  if (view === 'account') populateUserAccountForm();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function openAdminPanel(view = 'overview') {
  if (!FL_AUTH.isAdmin()) {
    pushNotification('Admin Privileges Required', 'Please sign in with an Administrator account.', 'error');
    if (!FL_AUTH.getSession()) openAuthPage('login');
    return;
  }
  navigatePage('admin');
  switchAdminView(view);
}

function switchAdminView(view) {
  if (!FL_AUTH.isAdmin()) return;
  FL_STATE.adminView = view;
  ['overview', 'api', 'studio', 'users', 'telemetry'].forEach(v => {
    const el = document.getElementById(`admin-view-${v}`);
    if (el) el.classList.toggle('hidden', v !== view);
    const btn = document.getElementById(`a-tab-${v}`);
    if (btn) {
      btn.className = v === view
        ? 'flex-1 sm:flex-none px-3.5 py-2 font-mono text-[10.5px] uppercase font-bold bg-laserlime text-night transition-colors'
        : 'flex-1 sm:flex-none px-3.5 py-2 font-mono text-[10.5px] uppercase font-semibold bg-transparent text-white/80 hover:bg-white/10 border-l border-white/15 transition-colors';
    }
  });
  if (view === 'overview') refreshAdminOverview();
  if (view === 'api') populateAdminApiForm();
  if (view === 'studio') { renderAgentStudioList(); selectStudioAgent(FL_STATE.studioCode || 'EVAL-01'); }
  if (view === 'users') renderAdminUsersTable();
  if (view === 'telemetry') renderAdminTelemetry();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function toggleMobileMenu() {
  const m = document.getElementById('mobile-menu');
  if (m) m.classList.toggle('hidden');
}

function attachKeyboardShortcuts() {
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    closeAgentDetailModal();
    closeHistoryDrawer();
    if (FL_STATE.sideOpen) toggleSideWindow(false);
  });
}

// ============================================================================
// AUTH UI CONTROLLERS (LOGIN / SIGNUP / RESET / LOGOUT / SYNC)
// ============================================================================
function showAuthAlert(msg, isSuccess = false) {
  const box = document.getElementById('auth-alert');
  if (!box) return;
  box.className = isSuccess
    ? 'p-3.5 rounded-sm border border-emerald-400 bg-emerald-50 text-xs text-emerald-900 font-medium'
    : 'p-3.5 rounded-sm border border-red-300 bg-red-50 text-xs text-red-900 font-medium';
  box.textContent = msg;
  box.classList.remove('hidden');
}

function hideAuthAlert() {
  const box = document.getElementById('auth-alert');
  if (box) box.classList.add('hidden');
}

function switchAuthTab(tab) {
  FL_STATE.authTab = tab;
  hideAuthAlert();
  document.getElementById('auth-form-login').classList.toggle('hidden', tab !== 'login');
  document.getElementById('auth-form-signup').classList.toggle('hidden', tab !== 'signup');
  document.getElementById('auth-form-reset').classList.toggle('hidden', tab !== 'reset');
  document.getElementById('auth-heading').textContent =
    tab === 'signup' ? 'Create Your Founder Account' : (tab === 'reset' ? 'Reset Password' : 'Sign In to FoundersLens');

  const tl = document.getElementById('auth-tab-login');
  const ts = document.getElementById('auth-tab-signup');
  if (tl) tl.className = tab === 'login' ? 'px-3.5 py-2 font-mono text-[10.5px] uppercase font-bold bg-night text-white' : 'px-3.5 py-2 font-mono text-[10.5px] uppercase font-semibold bg-white text-night hover:bg-surface';
  if (ts) ts.className = tab === 'signup' ? 'px-3.5 py-2 font-mono text-[10.5px] uppercase font-bold bg-night text-white border-l border-border' : 'px-3.5 py-2 font-mono text-[10.5px] uppercase font-semibold bg-white text-night hover:bg-surface border-l border-border';
}

function updatePasswordMeter(val) {
  const res = FL_AUTH.validatePasswordStrength(val);
  const lbl = document.getElementById('pw-strength-label');
  const bar = document.getElementById('pw-strength-bar');
  if (lbl) lbl.textContent = val ? res.label : '—';
  if (bar) {
    bar.style.width = val ? `${Math.min(100, res.score * 20)}%` : '0%';
    bar.className = `h-full transition-all ${res.score <= 2 ? 'bg-red-500' : (res.score === 3 ? 'bg-amber-400' : 'bg-emerald-500')}`;
  }
}

async function submitLoginForm() {
  hideAuthAlert();
  const email = document.getElementById('login-email').value;
  const pw = document.getElementById('login-password').value;
  const rem = document.getElementById('login-remember').checked;
  const res = await FL_AUTH.login(email, pw, rem);
  if (!res.ok) {
    showAuthAlert(res.error, false);
    return;
  }
  syncAuthUI();
  pushNotification(`Welcome, ${res.user.name}`, `Signed in as ${res.user.role === 'admin' ? 'Administrator' : 'Founder'}.`, 'success');
  if (res.user.role === 'admin') {
    openAdminPanel('overview');
  } else {
    if (FL_STATE.pendingPromptIdea) {
      prefillIdeaIntoBrief(FL_STATE.pendingPromptIdea);
      FL_STATE.pendingPromptIdea = '';
      openUserPanel('intake');
    } else {
      openUserPanel('dashboard');
    }
  }
}

async function quickDemoLogin(role) {
  const email = role === 'admin' ? 'admin@founderslens.app' : 'founder@founderslens.app';
  const pw = role === 'admin' ? 'Admin@FL2026' : 'Founder@2026';
  document.getElementById('login-email').value = email;
  document.getElementById('login-password').value = pw;
  await submitLoginForm();
}

async function submitSignupForm() {
  hideAuthAlert();
  const res = await FL_AUTH.signup({
    name: document.getElementById('signup-name').value,
    company: document.getElementById('signup-company').value,
    email: document.getElementById('signup-email').value,
    password: document.getElementById('signup-password').value,
    confirmPassword: document.getElementById('signup-confirm').value
  });
  if (!res.ok) {
    showAuthAlert(res.error, false);
    return;
  }
  syncAuthUI();
  pushNotification('Account Created!', '3 free audit credits added to your Founder account.', 'success');
  if (FL_STATE.pendingPromptIdea) {
    prefillIdeaIntoBrief(FL_STATE.pendingPromptIdea);
    FL_STATE.pendingPromptIdea = '';
    openUserPanel('intake');
  } else {
    openUserPanel('dashboard');
  }
}

async function submitResetForm() {
  hideAuthAlert();
  const res = await FL_AUTH.resetPassword(
    document.getElementById('reset-email').value,
    document.getElementById('reset-password').value
  );
  if (!res.ok) { showAuthAlert(res.error, false); return; }
  switchAuthTab('login');
  document.getElementById('login-email').value = res.user.email;
  showAuthAlert('Password updated cleanly. Sign in with your new password.', true);
}

function handleLogout() {
  FL_AUTH.logout();
  syncAuthUI();
  navigatePage('home');
  pushNotification('Signed Out', 'Your session has been cleared safely.', 'info');
}

function syncAuthUI() {
  const user = FL_AUTH.getSession();
  const isAdm = Boolean(user && user.role === 'admin');

  const show = (id, vis, flex = false) => {
    const el = document.getElementById(id);
    if (!el) return;
    el.classList.toggle('hidden', !vis);
    if (flex) el.classList.toggle('flex', vis);
  };

  show('header-guest-actions', !user, true);
  show('header-authed-actions', Boolean(user), true);
  show('nav-user', Boolean(user));
  show('nav-admin', isAdm);
  show('mob-nav-user', Boolean(user));
  show('mob-nav-admin', isAdm);
  show('mob-nav-auth', !user);
  show('mob-nav-logout', Boolean(user));

  // STRICT ISOLATION: Admin API pill is ONLY shown to Admin; User Credits pill ONLY to standard Users
  show('header-admin-api-btn', isAdm, true);
  show('header-user-credits-btn', Boolean(user && !isAdm), true);
  show('header-archive-btn', Boolean(user), true);
  show('floating-monitor-pill', Boolean(user), true);

  if (user) {
    const nm = document.getElementById('header-user-name');
    const av = document.getElementById('header-user-avatar');
    const cr = document.getElementById('header-credits-label');
    if (nm) nm.textContent = user.name;
    if (av) av.textContent = (user.name || 'U').charAt(0).toUpperCase();
    if (cr) cr.textContent = user.plan === 'accelerator' ? 'UNLIMITED' : `${user.credits} CREDITS`;
    // Auto-fill name/email in intake if blank
    const q1 = document.getElementById('q1_name');
    const q3 = document.getElementById('q3_email');
    if (q1 && !q1.value.trim()) q1.value = user.name;
    if (q3 && !q3.value.trim()) q3.value = user.email;
  }

  refreshApiBadge();
  updateSavedReportsBadge();
  refreshDynamicPanelNotifs();
  if (user && FL_STATE.page === 'user') refreshUserDashboard();
  if (isAdm && FL_STATE.page === 'admin') refreshAdminOverview();
}

// ============================================================================
// USER PANEL DASHBOARD & PROFILE
// ============================================================================
function refreshUserDashboard() {
  const user = FL_AUTH.getSession();
  if (!user) return;
  const set = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = v; };
  set('user-dash-name', user.name);
  set('user-stat-credits', (user.role === 'admin' || user.plan === 'accelerator') ? '∞' : String(user.credits));
  set('user-stat-plan', (FL_CONFIG.PLANS[user.plan]?.name || 'Starter Trial'));
  const myReps = getScopedReports(false);
  set('user-stat-audits', String(myReps.length));

  const apiCfg = FL_API.getSettings();
  const det = FL_API.detectProvider(apiCfg.apiKey, apiCfg.customEndpoint, apiCfg.customModel, apiCfg.manualProvider);
  const ready = apiCfg.mode === 'demo' || det.id !== 'none';
  set('user-stat-engine', ready ? 'ONLINE' : 'STANDBY');

  const recentBox = document.getElementById('user-recent-reports');
  if (recentBox) {
    if (!myReps.length) {
      recentBox.innerHTML = `
        <div class="py-6 text-center space-y-2">
          <div class="text-xs text-night/65">You have not run a startup audit yet.</div>
          <div class="flex justify-center gap-2">
            <button onclick="switchUserView('intake')" class="px-4 py-2 bg-ultraviolet text-white font-mono text-[10.5px] uppercase font-bold rounded-sm">Start First Brief →</button>
            <button onclick="inspectCaseStudy('schemadock')" class="px-4 py-2 border border-border text-night font-mono text-[10.5px] uppercase rounded-sm">View Sample</button>
          </div>
        </div>
      `;
    } else {
      recentBox.innerHTML = myReps.slice(0, 5).map(rep => {
        const sc = FL_AGENTS.computeWeightedScore(rep.evalAgents || [], 'audited_score');
        return `
          <div class="py-3 flex items-center justify-between gap-3">
            <div class="min-w-0">
              <div class="font-bold text-sm text-night truncate">${escapeHtml(rep.formData?.q4_company || 'Untitled Venture')}</div>
              <div class="font-mono text-[10px] text-night/55">${new Date(rep.createdAt).toLocaleDateString()} • ${escapeHtml(rep.audit?.final_verdict || 'Audited')}</div>
            </div>
            <div class="flex items-center gap-2 shrink-0">
              <span class="px-2 py-0.5 bg-laserlime border border-night font-mono text-xs font-bold">${sc}/100</span>
              <button onclick="loadSavedReport('${escapeHtml(rep.id)}')" class="px-3 py-1.5 bg-night hover:bg-ultraviolet text-white font-mono text-[10px] uppercase rounded-sm">Open</button>
            </div>
          </div>
        `;
      }).join('');
    }
  }
  refreshDynamicPanelNotifs();
}

function populateUserAccountForm() {
  const user = FL_AUTH.getSession();
  if (!user) return;
  document.getElementById('prof-name').value = user.name || '';
  document.getElementById('prof-company').value = user.company || '';
  document.getElementById('prof-email').value = user.email || '';
  document.getElementById('prof-new-pw').value = '';
  document.getElementById('prof-plan-name').textContent = FL_CONFIG.PLANS[user.plan]?.name || 'Starter Trial';
  document.getElementById('prof-credits-val').textContent = (user.role === 'admin' || user.plan === 'accelerator') ? '∞' : String(user.credits);
  document.getElementById('prof-audits-val').textContent = String(user.auditsRun || 0);
}

async function saveUserProfile() {
  const user = FL_AUTH.getSession();
  if (!user) return;
  const res = await FL_AUTH.updateProfile(user.id, {
    name: document.getElementById('prof-name').value,
    company: document.getElementById('prof-company').value,
    newPassword: document.getElementById('prof-new-pw').value
  });
  if (!res.ok) { pushNotification('Update Failed', res.error, 'error'); return; }
  syncAuthUI();
  populateUserAccountForm();
  pushNotification('Profile Updated', 'Your founder account settings have been saved.', 'success');
}

// ============================================================================
// ADMIN PANEL CONTROLLERS (OVERVIEW, API GATEWAY v5, STUDIO, USERS, TELEMETRY)
// ============================================================================
function refreshAdminOverview() {
  if (!FL_AUTH.isAdmin()) return;
  const users = FL_AUTH.getUsers();
  const reps = getAllRawReports();
  const ovs = Object.keys(FL_AGENTS.getAllOverrides()).length;
  const cfg = FL_API.getSettings();
  const det = FL_API.detectProvider(cfg.apiKey, cfg.customEndpoint, cfg.customModel, cfg.manualProvider);

  document.getElementById('admin-kpi-users').textContent = String(users.length);
  document.getElementById('admin-kpi-audits').textContent = String(reps.length);
  document.getElementById('admin-kpi-overrides').textContent = `${ovs} / 32`;
  document.getElementById('admin-kpi-api').textContent = cfg.mode === 'demo'
    ? 'Simulation Mode ($0)'
    : (det.id === 'none' ? 'Not Configured' : (cfg.verifiedProvider || det.label));
  refreshDynamicPanelNotifs();
}

function populateAdminApiForm() {
  if (!FL_AUTH.isAdmin()) return;
  const cfg = FL_API.getSettings();
  document.getElementById('cfg-api-mode').value = cfg.mode;
  document.getElementById('cfg-manual-provider').value = cfg.manualProvider || 'auto';
  document.getElementById('cfg-universal-key').value = cfg.apiKey;
  document.getElementById('cfg-backup-key').value = cfg.backupApiKey || '';
  document.getElementById('cfg-backup-provider').value = cfg.backupProvider || 'auto';
  document.getElementById('cfg-custom-model').value = cfg.customModel;
  document.getElementById('cfg-custom-endpoint').value = cfg.customEndpoint;
  document.getElementById('cfg-continuity-fallback').checked = cfg.continuityFallback !== false;
  onApiInputChanged();
}

function onApiInputChanged() {
  const modeEl = document.getElementById('cfg-api-mode');
  if (!modeEl) return;
  const mode = modeEl.value;
  const key = document.getElementById('cfg-universal-key').value;
  const mp = document.getElementById('cfg-manual-provider').value;
  const cm = document.getElementById('cfg-custom-model').value;
  const ep = document.getElementById('cfg-custom-endpoint').value;
  const bKey = document.getElementById('cfg-backup-key').value;
  const bMp = document.getElementById('cfg-backup-provider').value;

  document.getElementById('live-api-fields').classList.toggle('hidden', mode === 'demo');
  document.getElementById('demo-mode-notice').classList.toggle('hidden', mode !== 'demo');

  const det = FL_API.detectProvider(key, ep, cm, mp);
  const bDet = FL_API.detectProvider(bKey, '', '', bMp);
  document.getElementById('api-detect-title').textContent = mode === 'demo' ? 'SIMULATION MODE (OFFLINE $0)' : det.label;
  document.getElementById('api-detect-model').textContent = mode === 'demo'
    ? 'Runs all 32 specialists deterministically.'
    : `Primary Model: ${det.models[0]} • Backup: ${bDet.id === 'none' ? 'Not set' : bDet.label}`;
  document.getElementById('api-detect-confidence').textContent = mode === 'demo'
    ? 'Status: Ready for zero-cost testing'
    : `Classifier: ${det.confidence || 'READY'} — ${det.note}`;
}

function swapPrimaryAndBackupKeys() {
  const pKey = document.getElementById('cfg-universal-key');
  const bKey = document.getElementById('cfg-backup-key');
  const pProv = document.getElementById('cfg-manual-provider');
  const bProv = document.getElementById('cfg-backup-provider');
  const tmpK = pKey.value; pKey.value = bKey.value; bKey.value = tmpK;
  const tmpP = pProv.value; pProv.value = bProv.value; bProv.value = tmpP;
  onApiInputChanged();
  pushNotification('Keys Swapped', 'Primary and Backup failover keys exchanged. Click Test or Save.', 'info');
}

async function runApiConnectionTest(isBackup = false) {
  if (!FL_AUTH.isAdmin()) return;
  const resBox = document.getElementById('api-test-result');
  const btn = document.getElementById(isBackup ? 'api-test-backup-btn' : 'api-test-btn');
  const mode = document.getElementById('cfg-api-mode').value;

  if (mode === 'demo') {
    FL_API.saveSettings({ mode: 'demo' });
    refreshApiBadge();
    resBox.className = 'p-4 rounded-sm border border-emerald-300 bg-emerald-50 text-xs text-emerald-900';
    resBox.innerHTML = '<strong>✓ Simulation Mode Ready.</strong> All 32 specialist agents will run locally with zero API calls.';
    resBox.classList.remove('hidden');
    return;
  }

  btn.disabled = true;
  const origTxt = btn.textContent;
  btn.textContent = 'PROBING...';
  resBox.className = 'p-4 rounded-sm border border-border bg-white text-xs text-night';
  resBox.innerHTML = 'Running v5.0 multi-surface diagnostic probe (Strict JSON → Universal JSON → Live /models Discovery)...';
  resBox.classList.remove('hidden');

  const tempCfg = {
    mode: 'live',
    apiKey: document.getElementById('cfg-universal-key').value,
    manualProvider: document.getElementById('cfg-manual-provider').value,
    backupApiKey: document.getElementById('cfg-backup-key').value,
    backupProvider: document.getElementById('cfg-backup-provider').value,
    customModel: document.getElementById('cfg-custom-model').value,
    customEndpoint: document.getElementById('cfg-custom-endpoint').value,
    continuityFallback: document.getElementById('cfg-continuity-fallback').checked
  };

  const result = await FL_API.testConnection(tempCfg, isBackup);
  btn.disabled = false;
  btn.textContent = origTxt;

  if (result.ok) {
    const patch = isBackup
      ? { verifiedBackupModel: result.model, verifiedBackupProvider: result.provider }
      : { verifiedModel: result.model, verifiedProvider: result.provider, verifiedSurface: result.surfaceKey || '' };
    FL_API.saveSettings(Object.assign({}, tempCfg, patch));
    refreshApiBadge();
    refreshAdminOverview();
    resBox.className = 'p-4 rounded-sm border border-emerald-400 bg-emerald-50 text-xs text-emerald-950 space-y-1.5';
    resBox.innerHTML = `
      <div class="font-bold text-emerald-900">✓ ${isBackup ? 'BACKUP' : 'PRIMARY'} API VERIFIED (${result.latencyMs}ms)</div>
      <div class="font-mono text-[11px]">Provider: <strong>${escapeHtml(result.provider)}</strong></div>
      <div class="font-mono text-[11px]">Active Model: <strong>${escapeHtml(result.model)}</strong></div>
      <div class="font-mono text-[10.5px] text-emerald-800">Route: ${escapeHtml(result.methodUsed || 'Method 1')}</div>
      <div class="font-mono text-[10px] text-emerald-700 break-all">Host: ${escapeHtml(result.surface || '')}</div>
    `;
    pushNotification(`${isBackup ? 'Backup' : 'Primary'} API Connected`, `${result.provider} (${result.model}) verified in ${result.latencyMs}ms.`, 'success');
  } else {
    resBox.className = 'p-4 rounded-sm border border-red-300 bg-red-50 text-xs text-red-950 space-y-2';
    resBox.innerHTML = `
      <div class="font-bold text-red-900">! CONNECTION FAILED (${escapeHtml(result.provider)})</div>
      <div class="font-mono text-[11px] break-words bg-white/70 p-2 border border-red-200 rounded-xs">${escapeHtml(result.error)}</div>
      <div class="text-red-900"><strong>Diagnostic Fix:</strong> ${escapeHtml(result.hint || 'Check key validity in provider console.')}</div>
      ${result.probeLogs && result.probeLogs.length ? `<div class="font-mono text-[10px] text-red-800 pt-1 border-t border-red-200">Probes tried: ${escapeHtml(result.probeLogs.slice(0, 3).join(' | '))}</div>` : ''}
    `;
    pushNotification('API Test Failed', result.error.slice(0, 100), 'error');
  }
}

function saveApiFromAdmin() {
  if (!FL_AUTH.isAdmin()) return;
  const saved = FL_API.saveSettings({
    mode: document.getElementById('cfg-api-mode').value,
    manualProvider: document.getElementById('cfg-manual-provider').value,
    apiKey: document.getElementById('cfg-universal-key').value,
    backupApiKey: document.getElementById('cfg-backup-key').value,
    backupProvider: document.getElementById('cfg-backup-provider').value,
    customModel: document.getElementById('cfg-custom-model').value,
    customEndpoint: document.getElementById('cfg-custom-endpoint').value,
    continuityFallback: document.getElementById('cfg-continuity-fallback').checked
  });
  refreshApiBadge();
  refreshAdminOverview();
  const det = FL_API.detectProvider(saved.apiKey, saved.customEndpoint, saved.customModel, saved.manualProvider);
  pushNotification('Gateway Config Saved', saved.mode === 'demo' ? 'Simulation Mode active.' : `${det.label}${saved.backupApiKey ? ' + Backup Failover Armed' : ''}.`, 'success');
}

function refreshApiBadge() {
  const cfg = FL_API.getSettings();
  const dot = document.getElementById('nav-api-dot');
  const lbl = document.getElementById('nav-api-label');
  const pill = document.getElementById('admin-api-badge-pill');
  if (!dot || !lbl) return;
  if (cfg.mode === 'demo') {
    dot.className = 'w-2 h-2 rounded-full bg-laserlime';
    lbl.textContent = 'SIMULATION';
    if (pill) pill.textContent = 'SIMULATION MODE ($0)';
    return;
  }
  const det = FL_API.detectProvider(cfg.apiKey, cfg.customEndpoint, cfg.customModel, cfg.manualProvider);
  if (det.id === 'none') {
    dot.className = 'w-2 h-2 rounded-full bg-amber-400';
    lbl.textContent = 'API SETUP';
    if (pill) pill.textContent = 'NO KEY CONFIGURED';
  } else {
    dot.className = 'w-2 h-2 rounded-full bg-laserlime live-dot';
    lbl.textContent = cfg.backupApiKey ? `${det.id.toUpperCase()} + BACKUP` : `API: ${det.id.toUpperCase()}`;
    if (pill) pill.textContent = `${det.label.toUpperCase()}${cfg.backupApiKey ? ' + BACKUP' : ''}`;
  }
}

// ---- ADMIN AGENT TRAINING STUDIO (.DOCX) ----
function getAll32AgentMeta() {
  return FL_CONFIG.EVAL_AGENTS.map(a => Object.assign({}, a, { group: 'Evaluation (Phase 01)' }))
    .concat(FL_CONFIG.RESEARCH_AGENTS.map(a => Object.assign({}, a, { group: 'Research (Phase 02)' })))
    .concat([Object.assign({}, FL_CONFIG.AUDITOR_AGENT, { group: 'Red-Team Auditor (Phase 03)' })]);
}

function renderAgentStudioList() {
  const listEl = document.getElementById('studio-agent-list');
  if (!listEl) return;
  const overrides = FL_AGENTS.getAllOverrides();
  const countBadge = document.getElementById('studio-override-count');
  if (countBadge) countBadge.textContent = `${Object.keys(overrides).length} CUSTOM`;

  listEl.innerHTML = getAll32AgentMeta().map(a => {
    const hasOv = Boolean(overrides[a.code]);
    const active = FL_STATE.studioCode === a.code;
    return `
      <button type="button" onclick="selectStudioAgent('${a.code}')" class="w-full text-left px-3 py-2.5 border-b border-border flex items-center justify-between gap-2 transition-colors ${active ? 'bg-night text-white' : 'bg-white hover:bg-surface text-night'}">
        <div class="truncate">
          <span class="font-mono text-[10px] font-bold ${active ? 'text-laserlime' : 'text-ultraviolet'} mr-1.5">${a.code}</span>
          <span class="text-xs font-medium">${escapeHtml(a.shortName)}</span>
        </div>
        ${hasOv ? '<span class="px-1.5 py-0.5 bg-laserlime text-night font-mono text-[9px] font-bold rounded-xs shrink-0">CUSTOM</span>' : '<span class="font-mono text-[9px] opacity-45 shrink-0">.DOCX</span>'}
      </button>
    `;
  }).join('');
}

function selectStudioAgent(code) {
  FL_STATE.studioCode = code;
  renderAgentStudioList();
  const meta = getAll32AgentMeta().find(a => a.code === code);
  if (!meta) return;
  const ov = FL_AGENTS.getOverride(code);
  document.getElementById('studio-active-code').textContent = `${meta.code} // ${meta.group.toUpperCase()}`;
  document.getElementById('studio-active-name').textContent = meta.name;
  document.getElementById('studio-folder-path').textContent = `${meta.folder}/${meta.docxFile}`;
  document.getElementById('studio-default-preview').textContent = FL_AGENTS.getDefaultTrainingPreview(code);
  document.getElementById('studio-override-textarea').value = ov ? ov.instructions : '';
  document.getElementById('studio-override-status').textContent = ov
    ? `Active Manual Override (${ov.sourceName} • ${new Date(ov.updatedAt).toLocaleTimeString()})`
    : 'Using Default Training Manual (.docx in ZIP folder)';
}

function saveStudioOverride() {
  if (!FL_AUTH.isAdmin()) return;
  const code = FL_STATE.studioCode;
  const txt = document.getElementById('studio-override-textarea').value.trim();
  if (!txt) {
    FL_AGENTS.clearOverride(code);
    selectStudioAgent(code);
    pushNotification(`${code} Reset`, 'Restored to default .docx training manual.', 'info');
    return;
  }
  FL_AGENTS.saveOverride(code, txt, `${code}_Admin_Override.docx`);
  selectStudioAgent(code);
  refreshAdminOverview();
  pushNotification(`${code} Retrained`, 'Custom instructions applied immediately across the platform.', 'success');
}

function resetStudioOverride() {
  if (!FL_AUTH.isAdmin()) return;
  FL_AGENTS.clearOverride(FL_STATE.studioCode);
  selectStudioAgent(FL_STATE.studioCode);
  refreshAdminOverview();
  pushNotification(`${FL_STATE.studioCode} Restored`, 'Default training manual active.', 'info');
}

async function handleDocxUpload(inputEl) {
  if (!FL_AUTH.isAdmin()) return;
  const file = inputEl && inputEl.files && inputEl.files[0];
  if (!file) return;
  try {
    const parsed = await FL_DOCX.readTrainingFile(file);
    const targetCode = parsed.detectedCode || FL_STATE.studioCode;
    FL_AGENTS.saveOverride(targetCode, parsed.customInstructions, parsed.filename);
    selectStudioAgent(targetCode);
    refreshAdminOverview();
    pushNotification(`Imported .docx for ${targetCode}`, `Loaded "${parsed.filename}" into live agent memory.`, 'success');
  } catch (err) {
    pushNotification('Word Import Failed', err.message, 'error');
  } finally {
    inputEl.value = '';
  }
}

// ---- ADMIN USERS & CREDITS TABLE ----
function renderAdminUsersTable() {
  if (!FL_AUTH.isAdmin()) return;
  const tbody = document.getElementById('admin-users-tbody');
  if (!tbody) return;
  const q = (document.getElementById('admin-user-search')?.value || '').trim().toLowerCase();
  const me = FL_AUTH.getSession();
  const list = FL_AUTH.getUsers().filter(u => {
    if (!q) return true;
    return `${u.name} ${u.email} ${u.company} ${u.role} ${u.plan}`.toLowerCase().includes(q);
  });

  tbody.innerHTML = list.map(u => {
    const isSelf = me && me.id === u.id;
    return `
      <tr class="hover:bg-surface/60">
        <td class="p-3">
          <div class="font-bold text-night">${escapeHtml(u.name)} ${isSelf ? '<span class="px-1.5 py-0.5 bg-night text-laserlime font-mono text-[9px] ml-1">YOU</span>' : ''}</div>
          <div class="font-mono text-[10.5px] text-night/60">${escapeHtml(u.email)} • ${escapeHtml(u.company || '')}</div>
        </td>
        <td class="p-3">
          <span class="px-2 py-0.5 font-mono text-[9.5px] font-bold uppercase rounded-xs ${u.role === 'admin' ? 'bg-laserlime text-night border border-night' : 'bg-surface border border-border text-night/75'}">${escapeHtml(u.role)}</span>
        </td>
        <td class="p-3">
          <select onchange="adminChangeUserPlan('${escapeHtml(u.id)}', this.value)" class="px-2 py-1 border border-border rounded-xs text-[11px] bg-white">
            <option value="starter" ${u.plan === 'starter' ? 'selected' : ''}>Starter ($0)</option>
            <option value="pro" ${u.plan === 'pro' ? 'selected' : ''}>Founder Pro</option>
            <option value="accelerator" ${u.plan === 'accelerator' ? 'selected' : ''}>Accelerator (∞)</option>
          </select>
        </td>
        <td class="p-3 text-center font-mono font-bold">
          <div class="inline-flex items-center gap-1.5">
            <button onclick="adminAdjustCredits('${escapeHtml(u.id)}', -1)" class="w-5 h-5 border border-border hover:border-night bg-white rounded-xs">-</button>
            <span class="min-w-[28px] text-center">${u.role === 'admin' || u.plan === 'accelerator' ? '∞' : u.credits}</span>
            <button onclick="adminAdjustCredits('${escapeHtml(u.id)}', 5)" class="px-1.5 h-5 border border-border hover:border-ultraviolet bg-surface text-ultraviolet rounded-xs text-[10px]">+5</button>
          </div>
        </td>
        <td class="p-3 text-center font-mono">${u.auditsRun || 0}</td>
        <td class="p-3">
          <span class="px-2 py-0.5 font-mono text-[9.5px] font-bold uppercase rounded-xs ${u.status === 'active' ? 'bg-emerald-50 text-emerald-700 border border-emerald-300' : 'bg-red-50 text-red-700 border border-red-300'}">${escapeHtml(u.status)}</span>
        </td>
        <td class="p-3 text-right whitespace-nowrap space-x-1">
          ${!isSelf ? `
            <button onclick="adminToggleRole('${escapeHtml(u.id)}', '${u.role === 'admin' ? 'user' : 'admin'}')" class="px-2 py-1 border border-border hover:border-night font-mono text-[9.5px] uppercase rounded-xs">${u.role === 'admin' ? 'Demote' : 'Make Admin'}</button>
            <button onclick="adminToggleStatus('${escapeHtml(u.id)}', '${u.status === 'active' ? 'suspended' : 'active'}')" class="px-2 py-1 border border-border hover:border-amber-500 font-mono text-[9.5px] uppercase rounded-xs">${u.status === 'active' ? 'Suspend' : 'Activate'}</button>
            <button onclick="adminRemoveUser('${escapeHtml(u.id)}')" class="px-2 py-1 border border-red-200 text-red-600 hover:bg-red-50 font-mono text-[9.5px] uppercase rounded-xs">Delete</button>
          ` : '<span class="font-mono text-[10px] text-night/45">Active Session</span>'}
        </td>
      </tr>
    `;
  }).join('') || '<tr><td colspan="7" class="p-6 text-center text-night/55">No matching accounts.</td></tr>';
}

async function submitAdminCreateUser() {
  const res = await FL_AUTH.adminCreateUser({
    name: document.getElementById('adm-new-name').value,
    email: document.getElementById('adm-new-email').value,
    password: document.getElementById('adm-new-pass').value,
    role: document.getElementById('adm-new-role').value,
    credits: document.getElementById('adm-new-credits').value,
    plan: 'starter'
  });
  if (!res.ok) { pushNotification('Create Failed', res.error, 'error'); return; }
  document.getElementById('adm-new-name').value = '';
  document.getElementById('adm-new-email').value = '';
  renderAdminUsersTable();
  refreshAdminOverview();
  pushNotification('Account Provisioned', `${res.user.email} (${res.user.role}) created.`, 'success');
}

function adminAdjustCredits(userId, delta) {
  const r = FL_AUTH.adminUpdateUser(userId, { addCredits: delta });
  if (!r.ok) { pushNotification('Error', r.error, 'error'); return; }
  renderAdminUsersTable();
  syncAuthUI();
  pushNotification('Credits Updated', `${r.user.email} now has ${r.user.credits} credits.`, 'success');
}

function adminChangeUserPlan(userId, plan) {
  const r = FL_AUTH.adminUpdateUser(userId, { plan });
  if (!r.ok) { pushNotification('Error', r.error, 'error'); return; }
  renderAdminUsersTable();
  syncAuthUI();
  pushNotification('Plan Updated', `${r.user.email} moved to ${FL_CONFIG.PLANS[plan].name}.`, 'success');
}

function adminToggleRole(userId, newRole) {
  const r = FL_AUTH.adminUpdateUser(userId, { role: newRole });
  if (!r.ok) { pushNotification('Error', r.error, 'error'); return; }
  renderAdminUsersTable();
  pushNotification('Role Updated', `${r.user.email} is now ${newRole.toUpperCase()}.`, 'info');
}

function adminToggleStatus(userId, status) {
  const r = FL_AUTH.adminUpdateUser(userId, { status });
  if (!r.ok) { pushNotification('Error', r.error, 'error'); return; }
  renderAdminUsersTable();
  pushNotification('Account Status', `${r.user.email} marked ${status.toUpperCase()}.`, 'warn');
}

function adminRemoveUser(userId) {
  const r = FL_AUTH.adminDeleteUser(userId);
  if (!r.ok) { pushNotification('Error', r.error, 'error'); return; }
  renderAdminUsersTable();
  refreshAdminOverview();
  pushNotification('Account Deleted', 'User removed from platform ledger.', 'info');
}

// ---- ADMIN TELEMETRY & GLOBAL AUDITS ----
function renderAdminTelemetry() {
  if (!FL_AUTH.isAdmin()) return;
  const telBox = document.getElementById('admin-telemetry-list');
  const tel = FL_API.getTelemetry();
  if (telBox) {
    telBox.innerHTML = tel.length
      ? tel.map(t => {
          const cls = t.level === 'error' ? 'text-red-400' : (t.level === 'warn' ? 'text-amber-300' : 'text-laserlime');
          return `<div class="p-2.5 bg-white/5 border border-white/10 rounded-xs"><div class="flex justify-between gap-2"><span class="${cls} font-bold">[${escapeHtml(t.event)}] ${escapeHtml(t.provider)}</span><span class="text-white/40">${new Date(t.ts).toLocaleTimeString()}</span></div><div class="text-white/80 mt-0.5 break-words">${escapeHtml(t.detail)}</div></div>`;
        }).join('')
      : '<div class="text-white/50">No API telemetry events logged yet. Run a connection test or startup audit.</div>';
  }

  const auditBox = document.getElementById('admin-global-audits');
  const cnt = document.getElementById('admin-global-audit-count');
  const reps = getAllRawReports();
  if (cnt) cnt.textContent = `${reps.length} REPORTS`;
  if (auditBox) {
    auditBox.innerHTML = reps.length
      ? reps.map(rep => {
          const sc = FL_AGENTS.computeWeightedScore(rep.evalAgents || [], 'audited_score');
          return `
            <div class="p-3.5 flex items-center justify-between gap-3 text-xs">
              <div class="min-w-0">
                <div class="font-bold text-night truncate">${escapeHtml(rep.formData?.q4_company || 'Untitled')}</div>
                <div class="font-mono text-[10px] text-night/60">Owner: ${escapeHtml(rep.userEmail || 'guest')} • ${new Date(rep.createdAt).toLocaleString()}</div>
              </div>
              <div class="flex items-center gap-2 shrink-0">
                <span class="px-2 py-0.5 bg-laserlime border border-night font-mono font-bold">${sc}/100</span>
                <button onclick="loadSavedReport('${escapeHtml(rep.id)}')" class="px-2.5 py-1 bg-night text-white font-mono text-[10px] uppercase rounded-xs">Inspect</button>
              </div>
            </div>
          `;
        }).join('')
      : '<div class="p-6 text-center text-xs text-night/55">No user audits generated yet.</div>';
  }
}

// ============================================================================
// ARCHITECTURE TABLES & LIVE PIPELINE GRIDS
// ============================================================================
function renderHowItWorksTables() {
  const evalEl = document.getElementById('how-eval-list');
  if (evalEl) {
    evalEl.innerHTML = FL_CONFIG.EVAL_AGENTS.map(a => `
      <div onclick="handleAgentCardShortcut('${a.code}')" class="px-4 py-2.5 flex items-center justify-between gap-3 text-xs hover:bg-surface/70 cursor-pointer">
        <div class="truncate"><span class="font-mono font-bold text-ultraviolet mr-1.5">${a.code}</span><strong class="text-night">${escapeHtml(a.name)}</strong></div>
        <span class="font-mono font-bold bg-surface border border-border px-2 py-0.5 shrink-0">${a.weight}%</span>
      </div>
    `).join('');
  }
  const resEl = document.getElementById('how-res-list');
  if (resEl) {
    resEl.innerHTML = FL_CONFIG.RESEARCH_AGENTS.map(a => `
      <div onclick="handleAgentCardShortcut('${a.code}')" class="px-4 py-2.5 flex items-center justify-between gap-3 text-xs hover:bg-surface/70 cursor-pointer">
        <div class="truncate"><span class="font-mono font-bold text-night/60 mr-1.5">${a.code}</span><span class="font-medium text-night">${escapeHtml(a.name)}</span></div>
        <span class="font-mono text-[10px] text-ultraviolet shrink-0">PILLAR</span>
      </div>
    `).join('');
  }
}

function renderAgentGridsInitial() {
  const evalGrid = document.getElementById('pipeline-eval-grid');
  if (evalGrid) {
    evalGrid.innerHTML = FL_CONFIG.EVAL_AGENTS.map(a => `
      <div id="card-${a.code}" onclick="inspectSingleAgent('${a.code}')" class="p-3 border border-border bg-white rounded-sm transition-all cursor-pointer hover:border-night">
        <div class="flex items-center justify-between gap-1">
          <span class="font-mono text-[10px] font-bold text-ultraviolet">${a.code} • ${a.weight}%</span>
          <span id="badge-${a.code}" class="font-mono text-[9.5px] px-1.5 py-0.5 bg-surface text-night/55 rounded-xs">QUEUED</span>
        </div>
        <div class="font-semibold text-xs text-night mt-1 truncate" title="${escapeHtml(a.name)}">${escapeHtml(a.shortName)}</div>
        <div id="sub-${a.code}" class="text-[10.5px] text-night/55 mt-0.5 truncate">Standby</div>
      </div>
    `).join('');
  }
  const resGrid = document.getElementById('pipeline-res-grid');
  if (resGrid) {
    resGrid.innerHTML = FL_CONFIG.RESEARCH_AGENTS.map(a => `
      <div id="card-${a.code}" onclick="inspectSingleAgent('${a.code}')" class="p-3 border border-border bg-white rounded-sm transition-all cursor-pointer hover:border-night">
        <div class="flex items-center justify-between gap-1">
          <span class="font-mono text-[10px] font-bold text-night/65">${a.code}</span>
          <span id="badge-${a.code}" class="font-mono text-[9.5px] px-1.5 py-0.5 bg-surface text-night/55 rounded-xs">QUEUED</span>
        </div>
        <div class="font-semibold text-xs text-night mt-1 truncate" title="${escapeHtml(a.name)}">${escapeHtml(a.shortName)}</div>
        <div id="sub-${a.code}" class="text-[10.5px] text-night/55 mt-0.5 truncate">Standby</div>
      </div>
    `).join('');
  }
  const auditBadge = document.getElementById('badge-AUDIT-01');
  const auditSub = document.getElementById('sub-AUDIT-01');
  if (auditBadge) { auditBadge.textContent = 'QUEUED'; auditBadge.className = 'font-mono text-[10px] px-2.5 py-1 bg-surface border border-border text-night/60 rounded-xs shrink-0'; }
  if (auditSub) auditSub.textContent = 'Awaiting all 31 specialist outputs...';
  initSideWindowQueue();
}

function updateAgentCardUI(code, status, subText) {
  const card = document.getElementById(`card-${code}`);
  const badge = document.getElementById(`badge-${code}`);
  const sub = document.getElementById(`sub-${code}`);
  if (!card || !badge) return;
  if (status === 'running') {
    card.className = 'p-3 border border-ultraviolet bg-ultraviolet/5 rounded-sm transition-all cursor-pointer';
    badge.className = 'font-mono text-[9.5px] px-1.5 py-0.5 bg-night text-laserlime font-bold rounded-xs';
    badge.textContent = 'ACTIVE';
  } else if (status === 'deferred') {
    card.className = 'p-3 border border-amber-400 bg-amber-50 rounded-sm transition-all cursor-pointer';
    badge.className = 'font-mono text-[9.5px] px-1.5 py-0.5 bg-amber-400 text-night font-bold rounded-xs';
    badge.textContent = '↻ RETRYING';
  } else if (status === 'done') {
    card.className = 'p-3 border border-border bg-surface/60 hover:border-night rounded-sm transition-all cursor-pointer';
    badge.className = 'font-mono text-[9.5px] px-1.5 py-0.5 bg-laserlime text-night border border-night font-bold rounded-xs';
    badge.textContent = '✓ DONE';
  } else if (status === 'error') {
    card.className = 'p-3 border border-red-400 bg-red-50 rounded-sm transition-all cursor-pointer';
    badge.className = 'font-mono text-[9.5px] px-1.5 py-0.5 bg-red-600 text-white font-bold rounded-xs';
    badge.textContent = '! ERR';
  }
  if (sub && subText) sub.textContent = subText;
}

// ============================================================================
// LIVE SIDE WINDOW & AGENT INSPECTOR (ROLE-SAFE!)
// ============================================================================
function toggleSideWindow(forceOpen) {
  const panel = document.getElementById('live-side-window');
  if (!panel) return;
  FL_STATE.sideOpen = typeof forceOpen === 'boolean' ? forceOpen : !FL_STATE.sideOpen;
  panel.classList.toggle('side-closed', !FL_STATE.sideOpen);
}

function initSideWindowQueue() {
  FL_STATE.agentStatuses = {};
  FL_STATE.completedCount = 0;
  FL_STATE.liveSites = [];
  FL_STATE.currentAgentCode = null;
  FL_CONFIG.EVAL_AGENTS.forEach(a => {
    FL_STATE.agentStatuses[a.code] = { status: 'queued', name: a.shortName, fullName: a.name, task: a.taskNow, elapsed: '—', type: 'eval', data: null };
  });
  FL_CONFIG.RESEARCH_AGENTS.forEach(a => {
    FL_STATE.agentStatuses[a.code] = { status: 'queued', name: a.shortName, fullName: a.name, task: a.taskNow, elapsed: '—', type: 'research', data: null };
  });
  FL_STATE.agentStatuses['AUDIT-01'] = { status: 'queued', name: 'Red-Team Auditor', fullName: FL_CONFIG.AUDITOR_AGENT.name, task: FL_CONFIG.AUDITOR_AGENT.taskNow, elapsed: '—', type: 'audit', data: null };
  renderSideWindow();
}

function syncMonitorFromReport(report) {
  if (!report) return;
  renderAgentGridsInitial();
  FL_STATE.lastFormData = report.formData || null;
  FL_STATE.partialEval = (report.evalAgents || []).slice();
  FL_STATE.partialResearch = (report.researchAgents || []).slice();
  FL_STATE.partialAudit = report.audit || null;

  const sites = [];
  const harvest = (refs) => {
    if (!refs) return;
    (refs.websites || []).forEach(w => { const nm = w && (w.name || w.url); if (nm && !sites.includes(nm)) sites.push(nm); });
    (refs.softwares || []).forEach(s => { const nm = s && s.name; if (nm && !sites.includes(nm)) sites.push(nm); });
  };
  (report.evalAgents || []).forEach(e => {
    if (!e || !FL_STATE.agentStatuses[e.code]) return;
    FL_STATE.agentStatuses[e.code].status = 'done';
    FL_STATE.agentStatuses[e.code].elapsed = '✓';
    FL_STATE.agentStatuses[e.code].data = e;
    updateAgentCardUI(e.code, 'done', `${e.audited_score ?? e.score_1_to_10}/10`);
    harvest(e.references);
  });
  (report.researchAgents || []).forEach(r => {
    if (!r || !FL_STATE.agentStatuses[r.code]) return;
    FL_STATE.agentStatuses[r.code].status = 'done';
    FL_STATE.agentStatuses[r.code].elapsed = '✓';
    FL_STATE.agentStatuses[r.code].data = r;
    const rc = (r.references?.websites?.length || 0) + (r.references?.softwares?.length || 0);
    updateAgentCardUI(r.code, 'done', `${rc} refs • ${r.data_status || 'Done'}`);
    harvest(r.references);
  });
  if (report.audit && FL_STATE.agentStatuses['AUDIT-01']) {
    FL_STATE.agentStatuses['AUDIT-01'].status = 'done';
    FL_STATE.agentStatuses['AUDIT-01'].elapsed = '✓';
    FL_STATE.agentStatuses['AUDIT-01'].data = report.audit;
    const badge = document.getElementById('badge-AUDIT-01');
    const sub = document.getElementById('sub-AUDIT-01');
    if (badge) { badge.textContent = '✓ VERIFIED'; badge.className = 'font-mono text-[10px] px-2.5 py-1 bg-laserlime text-night border border-night font-bold rounded-xs shrink-0'; }
    if (sub) sub.textContent = report.audit.final_verdict || 'Audit Complete';
    harvest(report.audit.references);
  }
  FL_STATE.completedCount = Object.values(FL_STATE.agentStatuses).filter(s => s.status === 'done').length;
  FL_STATE.liveSites = sites;
  const openBtn = document.getElementById('open-report-btn');
  if (openBtn) openBtn.classList.remove('hidden');
  renderSideWindow();
}

function renderSideWindow() {
  const total = 32, done = FL_STATE.completedCount, pct = Math.round((done / total) * 100);
  const bar = document.getElementById('side-progress-bar');
  const countEl = document.getElementById('side-progress-count');
  const pillText = document.getElementById('floating-side-text');
  if (bar) bar.style.width = `${pct}%`;
  if (countEl) countEl.textContent = `${done} / ${total} AGENTS (${pct}%)`;

  const activeBox = document.getElementById('side-active-task');
  const cur = FL_STATE.currentAgentCode ? FL_STATE.agentStatuses[FL_STATE.currentAgentCode] : null;
  if (activeBox) {
    if (cur && cur.status === 'running') {
      activeBox.innerHTML = `
        <div class="flex items-center justify-between gap-2">
          <span class="px-2 py-0.5 bg-laserlime text-night font-mono text-[10px] font-bold">${escapeHtml(FL_STATE.currentAgentCode)}</span>
          <span class="font-mono text-[10px] text-laserlime">ACTIVE</span>
        </div>
        <div class="font-bold text-sm text-white mt-2">${escapeHtml(cur.fullName)}</div>
        <p class="text-xs text-white/75 mt-1">${escapeHtml(cur.task)}</p>
      `;
      if (pillText) pillText.textContent = `${FL_STATE.currentAgentCode}: ${cur.name}`;
    } else if (done === total) {
      activeBox.innerHTML = `<div class="font-mono text-[10px] text-laserlime uppercase font-bold">✓ 32 / 32 COMPLETE</div><div class="font-bold text-sm text-white mt-1">Executive Dossier Ready</div>`;
      if (pillText) pillText.textContent = `DONE (${done}/32)`;
    } else {
      activeBox.innerHTML = `<div class="font-mono text-[10px] text-white/60 uppercase">STANDBY</div><div class="font-bold text-sm text-white mt-1">32 Specialists Ready</div>`;
      if (pillText) pillText.textContent = `PROGRESS (${done}/32)`;
    }
  }

  const queueEl = document.getElementById('side-agent-queue');
  if (queueEl) {
    const buildGroup = (title, codes) => {
      const rows = codes.map(code => {
        const st = FL_STATE.agentStatuses[code];
        if (!st) return '';
        let badge = '<span class="text-[10px] font-mono text-night/45">QUEUED</span>';
        let rowBg = 'bg-white border-border';
        if (st.status === 'running') { badge = '<span class="text-[10px] font-mono font-bold text-ultraviolet">ACTIVE</span>'; rowBg = 'bg-ultraviolet/5 border-ultraviolet'; }
        else if (st.status === 'deferred') { badge = '<span class="text-[10px] font-mono font-bold text-amber-700">↻ RETRYING</span>'; rowBg = 'bg-amber-50 border-amber-300'; }
        else if (st.status === 'done') { badge = `<span class="text-[10px] font-mono font-bold text-emerald-700">${st.elapsed === '✓' ? '✓ DONE' : '✓ ' + escapeHtml(st.elapsed) + 's'}</span>`; rowBg = 'bg-surface/70 border-border hover:border-night cursor-pointer'; }
        return `<div onclick="inspectSingleAgent('${code}')" class="p-2.5 border rounded-sm ${rowBg}"><div class="flex items-center justify-between gap-2"><div class="truncate"><span class="font-mono text-[10px] font-bold text-night/60 mr-1">${code}</span><span class="text-xs font-semibold text-night">${escapeHtml(st.name)}</span></div><div class="shrink-0">${badge}</div></div></div>`;
      }).join('');
      return `<div class="mb-4"><div class="font-mono text-[10px] uppercase tracking-wider font-bold text-night/55 mb-2">${title}</div><div class="space-y-1.5">${rows}</div></div>`;
    };
    queueEl.innerHTML = buildGroup('Evaluation (15)', FL_CONFIG.EVAL_AGENTS.map(a => a.code)) + buildGroup('Research (16)', FL_CONFIG.RESEARCH_AGENTS.map(a => a.code)) + buildGroup('Red-Team Auditor (1)', ['AUDIT-01']);
  }

  const refSummary = document.getElementById('side-refs-ticker');
  if (refSummary) {
    const latest = FL_STATE.liveSites.slice(-5).map(s => `<span class="px-1.5 py-0.5 bg-white border border-border text-[10px] font-mono text-night/80 rounded-xs">${escapeHtml(s)}</span>`).join('');
    refSummary.innerHTML = latest || '<span class="text-[11px] text-night/50">Cited portals appear live...</span>';
  }
}

function inspectSingleAgent(code) {
  const st = FL_STATE.agentStatuses[code];
  if (!st || !st.data) {
    pushNotification(`${code} Pending`, 'This specialist has not completed yet.', 'info');
    return;
  }
  FL_STATE.inspectedCode = code;
  const isAdm = FL_AUTH.isAdmin();
  const modal = document.getElementById('agent-detail-modal');
  document.getElementById('agent-detail-code').textContent = isAdm
    ? `${code} // ${st.type.toUpperCase()} • ${st.data.execution_method || 'Audited'}`
    : `${code} // ${st.type.toUpperCase()} SPECIALIST`;
  document.getElementById('agent-detail-title').textContent = st.fullName;

  const d = st.data;
  let html = '';
  if (st.type === 'eval') {
    html = `
      <div class="grid grid-cols-3 gap-3 mb-4">
        <div class="p-3 bg-surface border border-border"><div class="font-mono text-[9.5px] text-night/60">SCORE</div><div class="font-bold text-2xl">${escapeHtml(d.audited_score ?? d.score_1_to_10)}/10</div></div>
        <div class="p-3 bg-surface border border-border"><div class="font-mono text-[9.5px] text-night/60">DOMESTIC</div><div class="font-bold text-2xl">${escapeHtml(d.pakistan_score_1_to_10 ?? '-')}/10</div></div>
        <div class="p-3 bg-surface border border-border"><div class="font-mono text-[9.5px] text-night/60">GLOBAL</div><div class="font-bold text-2xl">${escapeHtml(d.global_score_1_to_10 ?? '-')}/10</div></div>
      </div>
      <div class="space-y-3 text-xs">
        <div><strong class="block font-mono text-[10px] text-ultraviolet uppercase">KEY FINDING</strong><p class="mt-0.5">${escapeHtml(d.key_finding)}</p></div>
        <div><strong class="block font-mono text-[10px] text-night/60 uppercase">DOMESTIC ASSESSMENT</strong><p class="mt-0.5">${escapeHtml(d.pakistan_assessment)}</p></div>
        <div><strong class="block font-mono text-[10px] text-night/60 uppercase">GLOBAL ASSESSMENT</strong><p class="mt-0.5">${escapeHtml(d.global_assessment)}</p></div>
      </div>
    `;
  } else if (st.type === 'research') {
    html = `
      <div class="space-y-3 text-xs">
        <div><strong class="block font-mono text-[10px] text-ultraviolet uppercase">EXECUTIVE FINDING</strong><p class="mt-0.5 text-sm">${escapeHtml(d.executive_finding)}</p></div>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div class="p-3 bg-surface border border-border"><strong class="font-mono text-[9.5px] uppercase text-night/60 block">DOMESTIC</strong><p class="mt-1">${escapeHtml(d.pakistan_specifics)}</p></div>
          <div class="p-3 bg-surface border border-border"><strong class="font-mono text-[9.5px] uppercase text-night/60 block">GLOBAL</strong><p class="mt-1">${escapeHtml(d.global_specifics)}</p></div>
        </div>
        <div><strong class="block font-mono text-[10px] text-night/60 uppercase">ACTION STEPS</strong><ul class="list-disc pl-4 mt-1 space-y-1">${(d.action_steps || []).map(x => `<li>${escapeHtml(x)}</li>`).join('')}</ul></div>
      </div>
    `;
  } else {
    html = `<div class="space-y-3 text-xs"><div><strong class="font-mono text-[10px] text-ultraviolet uppercase block">AUDITED VERDICT</strong><p class="text-sm font-semibold mt-0.5">${escapeHtml(d.final_verdict)}</p><p class="mt-1">${escapeHtml(d.audit_executive_verdict)}</p></div></div>`;
  }

  // STRICT ISOLATION: Edit .docx Training button ONLY shown to Admin!
  if (isAdm) {
    html += `
      <div class="mt-5 pt-4 border-t border-border flex flex-wrap justify-between gap-2">
        <button onclick="closeAgentDetailModal(); openAdminPanel('studio'); selectStudioAgent('${escapeHtml(code)}')" class="px-3 py-2 border border-border hover:border-night font-mono text-[10px] uppercase rounded-sm">✎ Admin: Edit .docx Training</button>
        ${FL_STATE.lastFormData && !FL_STATE.isRunning ? `<button id="rerun-single-btn" onclick="rerunInspectedAgent()" class="px-3.5 py-2 bg-night hover:bg-ultraviolet text-white font-mono text-[10px] uppercase font-semibold rounded-sm">↻ Re-Run ${escapeHtml(code)}</button>` : ''}
      </div>
    `;
  }

  document.getElementById('agent-detail-body').innerHTML = html;
  modal.classList.remove('hidden');
}

async function rerunInspectedAgent() {
  if (!FL_AUTH.isAdmin()) return;
  const code = FL_STATE.inspectedCode;
  if (!code || !FL_STATE.lastFormData || FL_STATE.isRunning) return;
  const btn = document.getElementById('rerun-single-btn');
  if (btn) { btn.disabled = true; btn.textContent = 'RUNNING...'; }
  try {
    const t0 = performance.now();
    const fresh = await FL_AGENTS.runSingleSpecialist(code, FL_STATE.lastFormData, FL_STATE.partialEval || [], FL_STATE.partialResearch || [], (m, l) => appendConsole(`[${code}] ${m}`, l));
    const sec = ((performance.now() - t0) / 1000).toFixed(1);
    const st = FL_STATE.agentStatuses[code];
    if (st) { st.data = fresh; st.status = 'done'; st.elapsed = sec; }
    if (FL_STATE.activeReport) {
      if (code.startsWith('EVAL-')) {
        const idx = FL_CONFIG.EVAL_AGENTS.findIndex(a => a.code === code);
        if (idx !== -1) { FL_STATE.activeReport.evalAgents[idx] = fresh; if (FL_STATE.partialEval) FL_STATE.partialEval[idx] = fresh; }
      } else if (code.startsWith('RES-')) {
        const idx = FL_CONFIG.RESEARCH_AGENTS.findIndex(a => a.code === code);
        if (idx !== -1) { FL_STATE.activeReport.researchAgents[idx] = fresh; if (FL_STATE.partialResearch) FL_STATE.partialResearch[idx] = fresh; }
      } else if (code === 'AUDIT-01') {
        FL_STATE.activeReport.audit = fresh; FL_STATE.partialAudit = fresh;
      }
      FL_STATE.activeReport.referencesDirectory = FL_AGENTS.collectAllReferences(FL_STATE.activeReport.evalAgents, FL_STATE.activeReport.researchAgents, FL_STATE.activeReport.audit);
      renderReport(FL_STATE.activeReport);
    }
    renderSideWindow();
    inspectSingleAgent(code);
    pushNotification(`${code} Refreshed`, `Completed in ${sec}s.`, 'success');
  } catch (err) {
    pushNotification(`${code} Failed`, err.message, 'error');
    if (btn) { btn.disabled = false; btn.textContent = `↻ Re-Run ${code}`; }
  }
}

function closeAgentDetailModal() {
  const m = document.getElementById('agent-detail-modal');
  if (m) m.classList.add('hidden');
}

// ============================================================================
// INTAKE FORM & CREDIT-GATED MANAGED PIPELINE EXECUTION
// ============================================================================
function goToFormSection(n) {
  FL_STATE.formSection = n;
  for (let i = 1; i <= 4; i++) {
    const sec = document.getElementById(`form-section-${i}`);
    if (sec) sec.classList.toggle('hidden', i !== n);
    const tab = document.getElementById(`step-tab-${i}`);
    if (tab) {
      tab.className = i === n
        ? 'p-3.5 text-left border-b-2 border-ultraviolet bg-surface font-semibold text-night'
        : (i < n ? 'p-3.5 text-left border-b-2 border-night bg-white text-night/80 hover:bg-surface' : 'p-3.5 text-left border-b-2 border-transparent bg-white text-night/55 hover:bg-surface');
    }
  }
  document.getElementById('form-error-banner').classList.add('hidden');
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function validateSection(n) {
  const el = document.getElementById(`form-section-${n}`);
  el.querySelectorAll('.input-invalid').forEach(x => x.classList.remove('input-invalid'));
  for (const inp of el.querySelectorAll('input[required], textarea[required]')) {
    if (inp.type === 'radio') {
      if (!el.querySelector(`input[name="${inp.name}"]:checked`)) { showFormError(`Select an option for all required fields in Step ${n}.`); return false; }
    } else if (!inp.value.trim()) {
      inp.classList.add('input-invalid'); inp.focus();
      showFormError(`Complete all required fields in Step ${n}.`); return false;
    } else if (inp.type === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(inp.value.trim())) {
      inp.classList.add('input-invalid'); inp.focus();
      showFormError('Enter a valid email address in Question 3.'); return false;
    }
  }
  if (n === 3 && el.querySelectorAll('input[name="q12_progress"]:checked').length === 0) { showFormError('Select at least one progress item in Question 12.'); return false; }
  if (n === 4 && el.querySelectorAll('input[name="q19_needs"]:checked').length === 0) { showFormError('Select at least one priority deliverable in Question 19.'); return false; }
  document.getElementById('form-error-banner').classList.add('hidden');
  return true;
}

function showFormError(msg) {
  document.getElementById('form-error-text').textContent = msg;
  document.getElementById('form-error-banner').classList.remove('hidden');
}

function nextFormSection(c) { if (validateSection(c)) goToFormSection(c + 1); }

function collectFormData() {
  const form = document.getElementById('intake-form');
  const v = id => (document.getElementById(id)?.value || '').trim();
  const r = name => form.querySelector(`input[name="${name}"]:checked`)?.value || '';
  const c = name => Array.from(form.querySelectorAll(`input[name="${name}"]:checked`)).map(x => x.value);
  return {
    q1_name: v('q1_name'), q2_phone: v('q2_phone'), q3_email: v('q3_email'), q4_company: v('q4_company'),
    q5_stage: r('q5_stage'), q6_core_idea: v('q6_core_idea'), q7_problem: v('q7_problem'),
    q8_audience: v('q8_audience'), q9_alternative: v('q9_alternative'), q10_competitors: v('q10_competitors'),
    q11_ideal_version: v('q11_ideal_version'), q12_progress: c('q12_progress'), q13_links: v('q13_links'),
    q14_clear_fuzzy: v('q14_clear_fuzzy'), q15_bottleneck: v('q15_bottleneck'), q16_team: r('q16_team'),
    q17_budget: v('q17_budget'), q18_timeline: r('q18_timeline'), q19_needs: c('q19_needs'),
    q20_success: v('q20_success'), q21_scale_goal: r('q21_scale_goal'), q22_extra: v('q22_extra')
  };
}

function populateForm(data) {
  if (!data) return;
  const form = document.getElementById('intake-form');
  ['q1_name','q2_phone','q3_email','q4_company','q6_core_idea','q7_problem','q8_audience','q9_alternative','q10_competitors','q11_ideal_version','q13_links','q14_clear_fuzzy','q15_bottleneck','q17_budget','q20_success','q22_extra'].forEach(id => {
    const el = document.getElementById(id);
    if (el && data[id] !== undefined) el.value = data[id];
  });
  ['q5_stage','q16_team','q18_timeline','q21_scale_goal'].forEach(name => {
    form.querySelectorAll(`input[name="${name}"]`).forEach(x => { x.checked = (x.value === data[name]); });
  });
  ['q12_progress','q19_needs'].forEach(name => {
    const arr = Array.isArray(data[name]) ? data[name] : [];
    form.querySelectorAll(`input[name="${name}"]`).forEach(x => { x.checked = arr.includes(x.value); });
  });
}

function attachFormAutoSave() {
  let t;
  const form = document.getElementById('intake-form');
  if (!form) return;
  form.addEventListener('input', (e) => {
    if (e.target && e.target.classList) e.target.classList.remove('input-invalid');
    clearTimeout(t);
    t = setTimeout(() => {
      try { localStorage.setItem(FL_CONFIG.STORAGE_KEYS.DRAFT, JSON.stringify(collectFormData())); } catch (_) {}
      const ind = document.getElementById('autosave-indicator');
      if (ind) ind.textContent = `Saved ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
    }, 350);
  });
}

function loadDraft() {
  try { const raw = localStorage.getItem(FL_CONFIG.STORAGE_KEYS.DRAFT); if (raw) populateForm(JSON.parse(raw)); } catch (_) {}
}

function loadDemoStartup() {
  populateForm(FL_CASE_STUDIES.schemadock.formData);
  try { localStorage.setItem(FL_CONFIG.STORAGE_KEYS.DRAFT, JSON.stringify(FL_CASE_STUDIES.schemadock.formData)); } catch (_) {}
  pushNotification('Sample Loaded', 'SchemaDock scoping brief populated across all 4 steps.', 'success');
}

function clearForm() {
  document.getElementById('intake-form').reset();
  try { localStorage.removeItem(FL_CONFIG.STORAGE_KEYS.DRAFT); } catch (_) {}
  goToFormSection(1);
  pushNotification('Form Cleared', 'Draft reset.', 'info');
}

function setExecMode(mode) {
  FL_STATE.execMode = mode;
  document.getElementById('mode-btn-individual').className = mode === 'individual'
    ? 'px-3 py-1.5 font-mono text-[11px] font-bold bg-night text-white rounded-sm'
    : 'px-3 py-1.5 font-mono text-[11px] font-medium bg-white text-night border border-border rounded-sm';
  document.getElementById('mode-btn-fast').className = mode === 'fast'
    ? 'px-3 py-1.5 font-mono text-[11px] font-bold bg-night text-white rounded-sm'
    : 'px-3 py-1.5 font-mono text-[11px] font-medium bg-white text-night border border-border rounded-sm';
}

function appendConsole(msg, level = 'info') {
  const box = document.getElementById('pipeline-console');
  if (!box) return;
  const t = new Date().toLocaleTimeString([], { hour12: false });
  const cls = level === 'error' ? 'text-red-600 font-bold' : (level === 'success' ? 'text-emerald-700 font-medium' : (level === 'warn' ? 'text-amber-700' : 'text-night/75'));
  const div = document.createElement('div');
  div.className = cls;
  div.textContent = `[${t}] ${msg}`;
  box.appendChild(div);
  box.scrollTop = box.scrollHeight;
}

function togglePausePipeline() {
  if (!FL_STATE.isRunning) return;
  FL_STATE.isPaused = !FL_STATE.isPaused;
  document.getElementById('pause-pipeline-btn').textContent = FL_STATE.isPaused ? '▶ RESUME' : '❚❚ PAUSE';
  appendConsole(FL_STATE.isPaused ? 'Audit paused by founder.' : 'Audit resumed.', 'warn');
}

function stopPipeline() {
  if (!FL_STATE.isRunning) return;
  FL_STATE.stopRequested = true;
  FL_STATE.isPaused = false;
  appendConsole('Stop requested — wrapping up cleanly...', 'warn');
}

async function launchPipeline(resumePartial = false) {
  if (FL_STATE.isRunning) return;
  const user = FL_AUTH.getSession();
  if (!user) { openAuthPage('login'); return; }
  const isAdm = FL_AUTH.isAdmin(user);

  if (!resumePartial) {
    for (let s = 1; s <= 4; s++) {
      if (!validateSection(s)) { goToFormSection(s); return; }
    }
  }

  // Check Managed Engine Availability
  const apiCfg = FL_API.getSettings();
  const det = FL_API.detectProvider(apiCfg.apiKey, apiCfg.customEndpoint, apiCfg.customModel, apiCfg.manualProvider);
  if (apiCfg.mode !== 'demo' && det.id === 'none') {
    if (isAdm) {
      pushNotification('Admin Action Required', 'Add your Primary API key (Gemini AQ./AIza or Groq gsk_) or enable Simulation Mode in Admin -> API Gateway.', 'warn');
      openAdminPanel('api');
      return;
    }
    // For standard users, never expose API setup! Automatically use continuity simulation fallback or inform cleanly.
    FL_API.saveSettings({ mode: 'demo' });
    pushNotification('Managed Trial Mode Active', 'Running your 32-agent audit on our demo evaluation engine.', 'info');
  }

  // Credit Gate Check on fresh run
  if (!resumePartial) {
    const creditRes = FL_AUTH.consumeCredit(user.id);
    if (!creditRes.ok) {
      pushNotification('Insufficient Credits', creditRes.error, 'error');
      switchUserView('account');
      return;
    }
    syncAuthUI();
    FL_STATE.lastFormData = collectFormData();
    FL_STATE.partialEval = new Array(15).fill(null);
    FL_STATE.partialResearch = new Array(16).fill(null);
    FL_STATE.partialAudit = null;
    renderAgentGridsInitial();
    document.getElementById('pipeline-console').innerHTML = '';
  }

  const fd = FL_STATE.lastFormData;
  FL_STATE.isRunning = true;
  FL_STATE.isPaused = false;
  FL_STATE.stopRequested = false;

  switchUserView('pipeline');
  toggleSideWindow(true);

  document.getElementById('pipeline-project-subtitle').textContent = `${fd.q4_company} • Managed 32-Specialist Engine • ${FL_STATE.execMode === 'individual' ? 'Deep 32 Passes' : 'Express Mode'}`;
  document.getElementById('retry-pipeline-btn').classList.add('hidden');
  document.getElementById('open-report-btn').classList.add('hidden');
  document.getElementById('pause-pipeline-btn').classList.remove('hidden');
  document.getElementById('stop-pipeline-btn').classList.remove('hidden');
  document.getElementById('pause-pipeline-btn').textContent = '❚❚ PAUSE';

  appendConsole(`Initiated 32-agent diligence audit for "${fd.q4_company}".`, 'success');
  pushNotification('Audit Started', `32 specialists are analyzing "${fd.q4_company}".`, 'info');

  try {
    const report = await FL_AGENTS.runFullPipeline(fd, {
      execMode: FL_STATE.execMode,
      existingEvalResults: FL_STATE.partialEval,
      existingResearchResults: FL_STATE.partialResearch,
      existingAuditResult: FL_STATE.partialAudit,
      checkStop: () => FL_STATE.stopRequested,
      waitIfPaused: async () => { while (FL_STATE.isPaused && !FL_STATE.stopRequested) await new Promise(r => setTimeout(r, 220)); },
      hooks: {
        onPhase: (phase, desc) => {
          document.getElementById('pipeline-phase-label').textContent = phase;
          appendConsole(`[PHASE] ${phase} — ${desc}`);
        },
        onLog: (msg, lvl) => {
          // Only show raw failover details to Admin; keep founder stream clean!
          if (isAdm) appendConsole(msg, lvl);
        },
        onAgentStart: (code, name, task) => {
          FL_STATE.currentAgentCode = code;
          if (FL_STATE.agentStatuses[code]) {
            FL_STATE.agentStatuses[code].status = 'running';
            FL_STATE.agentStatuses[code].task = task;
          }
          updateAgentCardUI(code, 'running', task);
          if (code === 'AUDIT-01') {
            const b = document.getElementById('badge-AUDIT-01');
            b.textContent = 'AUDITING...';
            b.className = 'font-mono text-[10px] px-2.5 py-1 bg-night text-laserlime font-bold rounded-xs shrink-0';
          }
          appendConsole(`[${code}] Analyzing ${name}...`);
          renderSideWindow();
        },
        onAgentDeferred: (code, shortName) => {
          if (FL_STATE.agentStatuses[code]) FL_STATE.agentStatuses[code].status = 'deferred';
          updateAgentCardUI(code, 'deferred', 'Scheduled for recovery pass');
          appendConsole(`[${code}] ${shortName} queued for secondary pass...`, 'warn');
          renderSideWindow();
        },
        onAgentDone: (code, data, elapsed, type, idx) => {
          if (type === 'eval') FL_STATE.partialEval[idx] = data;
          if (type === 'research') FL_STATE.partialResearch[idx] = data;
          if (type === 'audit') FL_STATE.partialAudit = data;
          if (FL_STATE.agentStatuses[code]) {
            FL_STATE.agentStatuses[code].status = 'done';
            FL_STATE.agentStatuses[code].elapsed = elapsed;
            FL_STATE.agentStatuses[code].data = data;
          }
          FL_STATE.completedCount = Object.values(FL_STATE.agentStatuses).filter(s => s.status === 'done').length;
          if (data && data.references) {
            (data.references.websites || []).forEach(w => { const nm = w && (w.name || w.url); if (nm && !FL_STATE.liveSites.includes(nm)) FL_STATE.liveSites.push(nm); });
            (data.references.softwares || []).forEach(s => { const nm = s && s.name; if (nm && !FL_STATE.liveSites.includes(nm)) FL_STATE.liveSites.push(nm); });
          }
          const shortSub = type === 'eval'
            ? `${data.score_1_to_10}/10 (D:${data.pakistan_score_1_to_10} • G:${data.global_score_1_to_10})`
            : (type === 'research' ? `${(data.references?.websites?.length || 0) + (data.references?.softwares?.length || 0)} refs • ${data.data_status || 'Done'}` : data.final_verdict);
          updateAgentCardUI(code, 'done', shortSub);
          if (code === 'AUDIT-01') {
            const b = document.getElementById('badge-AUDIT-01');
            b.textContent = `✓ VERIFIED (${elapsed}s)`;
            b.className = 'font-mono text-[10px] px-2.5 py-1 bg-laserlime text-night border border-night font-bold rounded-xs shrink-0';
            document.getElementById('sub-AUDIT-01').textContent = data.final_verdict || 'Audit Complete';
          }
          appendConsole(`[${code}] Completed (${elapsed}s) — ${shortSub}`, 'success');
          renderSideWindow();
        }
      }
    });

    FL_STATE.isRunning = false;
    document.getElementById('pause-pipeline-btn').classList.add('hidden');
    document.getElementById('stop-pipeline-btn').classList.add('hidden');
    document.getElementById('open-report-btn').classList.remove('hidden');
    document.getElementById('pipeline-phase-label').textContent = '32 / 32 COMPLETE';

    saveReportToHistory(report);
    FL_STATE.activeReport = report;
    renderReport(report);
    syncAuthUI();
    pushNotification('Dossier Complete (32/32)', `Your 4-sheet report for "${fd.q4_company}" is ready.`, 'success');
    setTimeout(() => switchUserView('report'), 650);

  } catch (err) {
    FL_STATE.isRunning = false;
    document.getElementById('pause-pipeline-btn').classList.add('hidden');
    document.getElementById('stop-pipeline-btn').classList.add('hidden');
    document.getElementById('retry-pipeline-btn').classList.remove('hidden');
    appendConsole(isAdm ? `[HALTED] ${err.message}` : 'Audit paused. Completed progress is saved — click Resume to continue.', 'error');
    renderSideWindow();
    pushNotification('Audit Paused', 'Click Resume to continue from your saved progress.', 'warn');
  }
}

// ============================================================================
// 4-SHEET EXECUTIVE REPORT RENDERER & EXPORTS
// ============================================================================
function switchReportSheet(mode) {
  FL_STATE.reportSheet = mode;
  ['1','2','3','4'].forEach(n => {
    const el = document.getElementById(`sheet-0${n}-container`);
    if (el) el.classList.toggle('hidden', mode !== `sheet${n}` && mode !== 'all');
  });
  const map = { sheet1: 'sheet-btn-1', sheet2: 'sheet-btn-2', sheet3: 'sheet-btn-3', sheet4: 'sheet-btn-4', all: 'sheet-btn-all' };
  Object.entries(map).forEach(([k, id]) => {
    const b = document.getElementById(id);
    if (!b) return;
    b.className = k === mode
      ? 'flex-1 sm:flex-none px-3 py-2 font-mono text-[10.5px] uppercase font-semibold bg-night text-white'
      : 'flex-1 sm:flex-none px-3 py-2 font-mono text-[10.5px] uppercase font-semibold bg-white text-night hover:bg-surface border-l border-border';
  });
}

function badgeClass(lbl) {
  const up = String(lbl || 'ESTIMATE').toUpperCase();
  if (up.includes('VERIF') || up === 'FACT') return 'bg-laserlime text-night border border-night';
  if (up.includes('ASSUM') || up.includes('UNVAL') || up === 'UNKNOWN') return 'bg-ultraviolet/10 text-ultraviolet border border-ultraviolet/40';
  return 'bg-surface text-night border border-border';
}

function renderReport(report) {
  if (!report) return;
  document.getElementById('report-empty-state').classList.add('hidden');
  document.getElementById('report-populated').classList.remove('hidden');

  const isAdm = FL_AUTH.isAdmin();
  const { formData: fd, evalAgents, researchAgents, audit, resilienceLog, referencesDirectory: refs, createdAt } = report;
  const dateStr = new Date(createdAt || Date.now()).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
  const exactScore = FL_AGENTS.computeWeightedScore(evalAgents, 'audited_score');
  const initScore = FL_AGENTS.computeWeightedScore(evalAgents, 'initial_score');
  const pkScore = audit?.audited_pakistan_score ?? 0;
  const glScore = audit?.audited_global_score ?? 0;
  const fatal = audit?.fatal_flaw_audit;
  const resLog = isAdm && Array.isArray(resilienceLog) ? resilienceLog : [];

  document.getElementById('sheet-01-container').innerHTML = `
    <div class="border border-night bg-white print-avoid-break">
      <div class="px-6 py-3 bg-night text-white flex flex-wrap items-center justify-between gap-2">
        <div class="flex items-center gap-2.5">
          <img src="assets/logo-mark.png" alt="FL" class="h-5 w-auto" />
          <span class="font-mono text-[10.5px] uppercase tracking-wider">SHEET 01 // 15-AGENT WEIGHTED EVALUATION</span>
        </div>
        <span class="font-mono text-[10px] text-white/70">${escapeHtml(dateStr)} • AUDITED DOSSIER</span>
      </div>
      <div class="p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 border-b border-border">
        <div class="lg:col-span-7">
          <span class="inline-block px-3 py-1 bg-laserlime text-night font-mono text-[11px] font-bold uppercase border border-night mb-3">${escapeHtml(audit?.final_verdict || 'AUDITED')}</span>
          <h1 class="font-bold text-3xl text-night tracking-tight">${escapeHtml(fd.q4_company)}</h1>
          <p class="text-sm text-night/80 mt-2 leading-relaxed">${escapeHtml(audit?.audit_executive_verdict)}</p>
          <div class="mt-4 flex flex-wrap gap-x-5 gap-y-1 font-mono text-[10.5px] text-night/65 uppercase">
            <span>LEAD: <strong class="text-night">${escapeHtml(fd.q1_name)}</strong></span>
            <span>STAGE: <strong class="text-night">${escapeHtml(fd.q5_stage)}</strong></span>
            <span>CAPITAL: <strong class="text-night">${escapeHtml(fd.q17_budget)}</strong></span>
            <span>WINDOW: <strong class="text-night">${escapeHtml(fd.q18_timeline)}</strong></span>
          </div>
        </div>
        <div class="lg:col-span-5 grid grid-cols-2 border border-border">
          <div class="p-4 border-b border-r border-border bg-surface">
            <div class="font-mono text-[9.5px] uppercase text-night/60">AUDITED SCORE</div>
            <div class="font-bold text-3xl text-night mt-1 tabular-nums">${exactScore}<span class="text-sm text-night/45">/100</span></div>
            <div class="font-mono text-[9.5px] text-night/55">Pre-Audit: ${initScore}</div>
          </div>
          <div class="p-4 border-b border-border bg-white">
            <div class="font-mono text-[9.5px] uppercase text-night/60">CONFIDENCE</div>
            <div class="font-bold text-3xl text-ultraviolet mt-1 tabular-nums">${escapeHtml(audit?.audit_confidence_score ?? 90)}<span class="text-sm text-night/45">/100</span></div>
            <div class="font-mono text-[9.5px] text-night/55">32 Specialists</div>
          </div>
          <div class="p-4 border-r border-border bg-white">
            <div class="font-mono text-[9.5px] uppercase text-night/60">DOMESTIC INDEX</div>
            <div class="font-bold text-2xl text-night mt-1 tabular-nums">${escapeHtml(pkScore)}<span class="text-xs text-night/45">/100</span></div>
          </div>
          <div class="p-4 bg-surface">
            <div class="font-mono text-[9.5px] uppercase text-night/60">GLOBAL INDEX</div>
            <div class="font-bold text-2xl text-night mt-1 tabular-nums">${escapeHtml(glScore)}<span class="text-xs text-night/45">/100</span></div>
          </div>
        </div>
      </div>
      ${fatal && fatal.detected ? `
        <div class="px-6 py-4 bg-ultraviolet text-white">
          <span class="font-mono text-[10px] uppercase bg-night text-laserlime px-2 py-0.5 font-bold mr-2">FATAL FLAW</span>
          <strong class="text-sm">${escapeHtml(fatal.title)}</strong>
          <p class="text-xs text-white/90 mt-1">${escapeHtml(fatal.detail)}</p>
        </div>
      ` : `
        <div class="px-6 py-2.5 bg-surface font-mono text-[10.5px] text-night/80 flex flex-wrap items-center justify-between gap-2">
          <span><strong>FATAL-FLAW GATE:</strong> PASSED — No structural blockers detected.</span>
          <span class="text-ultraviolet font-bold">SEQUENCE: ${escapeHtml(audit?.reality_check?.recommended_market_sequence || 'Dual-Track')}</span>
        </div>
      `}
    </div>

    ${resLog.length ? `
      <div class="border border-border bg-surface p-4 text-xs print-avoid-break">
        <div class="font-mono text-[10px] uppercase font-bold text-ultraviolet mb-2">ADMIN TELEMETRY // FAILOVER RECOVERIES (${resLog.length})</div>
        <div class="space-y-1 font-mono text-[11px] text-night/80">${resLog.map(x => `<div>[${escapeHtml(x.time)}] <strong>${escapeHtml(x.code)}</strong> — ${escapeHtml(x.event)}: ${escapeHtml(x.detail)}</div>`).join('')}</div>
      </div>
    ` : ''}

    <div class="border border-border bg-white">
      <div class="px-5 py-3.5 bg-surface border-b border-border flex flex-wrap items-center justify-between gap-2">
        <div>
          <div class="font-mono text-[10px] uppercase text-ultraviolet font-bold">WEIGHTED FORMULA: Σ [(AUDITED ÷ 10) × WEIGHT] = 100%</div>
          <h3 class="font-bold text-lg text-night">15 Specialist Evaluation Agents — Dual-Market Matrix</h3>
        </div>
        <span class="font-mono text-xs font-bold bg-white border border-border px-2.5 py-1 tabular-nums">${exactScore} / 100</span>
      </div>
      <div class="overflow-x-auto">
        <table class="w-full text-left border-collapse text-xs">
          <thead>
            <tr class="border-b border-border bg-white font-mono text-[9.5px] uppercase text-night/60">
              <th class="p-3">Agent</th><th class="p-3">Parameter</th><th class="p-3 text-center">Wt</th>
              <th class="p-3 text-center">Dom / Glb</th><th class="p-3 text-center">Audited</th><th class="p-3">Evidence</th>
              <th class="p-3">Domestic vs. Global Assessment</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-border">
            ${(evalAgents || []).map((e, i) => `
              <tr class="${i % 2 === 1 ? 'bg-surface/50' : 'bg-white'}">
                <td class="p-2.5 font-mono font-bold text-ultraviolet whitespace-nowrap">${escapeHtml(e.code)}</td>
                <td class="p-2.5 font-semibold text-night">${escapeHtml(e.name)}</td>
                <td class="p-2.5 font-mono text-center">${escapeHtml(e.weight)}%</td>
                <td class="p-2.5 font-mono text-center whitespace-nowrap">${escapeHtml(e.pakistan_score_1_to_10 ?? '-')} / ${escapeHtml(e.global_score_1_to_10 ?? '-')}</td>
                <td class="p-2.5 font-mono text-center font-bold text-night">${escapeHtml(e.audited_score)}/10</td>
                <td class="p-2.5 whitespace-nowrap"><span class="px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase ${badgeClass(e.evidence_label)}">${escapeHtml(e.evidence_label || 'ESTIMATE')}</span></td>
                <td class="p-2.5 text-night/80 leading-snug"><div><strong>Domestic:</strong> ${escapeHtml(e.pakistan_assessment)}</div><div class="mt-0.5"><strong>Global:</strong> ${escapeHtml(e.global_assessment)}</div></td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    </div>

    <div class="grid grid-cols-1 lg:grid-cols-12 gap-6 print-avoid-break">
      <div class="lg:col-span-5 border border-border bg-white p-5 space-y-3 text-xs">
        <div class="font-mono text-[10px] uppercase text-ultraviolet font-bold">MARKET &amp; CAPITAL PHYSICS</div>
        <div><strong class="block text-night">Launch Sequence (${escapeHtml(audit?.reality_check?.recommended_market_sequence)})</strong><p class="text-night/80 mt-0.5">${escapeHtml(audit?.reality_check?.sequence_rationale)}</p></div>
        <div class="border-t border-border pt-2.5"><strong class="block text-night">Capital Guardrail (${escapeHtml(fd.q17_budget)})</strong><p class="text-night/80 mt-0.5">${escapeHtml(audit?.reality_check?.budget_physics)}</p></div>
        <div class="border-t border-border pt-2.5"><strong class="block text-night">Window Feasibility (${escapeHtml(fd.q18_timeline)})</strong><p class="text-night/80 mt-0.5">${escapeHtml(audit?.reality_check?.timeline_physics)}</p></div>
        <div class="p-3 bg-surface border-l-4 border-ultraviolet"><strong class="font-mono text-[9.5px] uppercase text-ultraviolet block">#1 BOTTLENECK UNBLOCKER</strong><p class="text-night font-medium mt-0.5">${escapeHtml(audit?.reality_check?.bottleneck_unblocker)}</p></div>
      </div>
      <div class="lg:col-span-7 border border-night bg-white">
        <div class="px-5 py-3 bg-night text-white flex items-center justify-between">
          <div><div class="font-mono text-[9.5px] text-laserlime uppercase">AUDIT-01 // RED-TEAM VERIFICATION</div><h3 class="font-bold text-base">Independent Corrections &amp; Calibrations</h3></div>
          <span class="font-mono text-[10px] text-white/70">${(audit?.corrections_log || []).length} ITEMS</span>
        </div>
        <div class="divide-y divide-border text-xs">
          ${(audit?.corrections_log || []).map(c => `<div class="p-4 space-y-1"><div class="flex items-center gap-2"><span class="px-2 py-0.5 bg-night text-laserlime font-mono text-[9px] font-bold uppercase">${escapeHtml(c.severity)}</span><span class="font-mono text-[10px] text-night/60 uppercase">${escapeHtml(c.target)}</span></div><p class="text-night/75"><strong>Issue:</strong> ${escapeHtml(c.flaw)}</p><p class="text-night font-medium"><strong>Fix:</strong> ${escapeHtml(c.verified_fix)}</p></div>`).join('')}
        </div>
      </div>
    </div>
  `;

  document.getElementById('sheet-02-container').innerHTML = `
    <div class="border border-night bg-white print-avoid-break">
      <div class="px-6 py-3 bg-night text-white flex flex-wrap items-center justify-between gap-2">
        <div class="flex items-center gap-2.5"><img src="assets/logo-mark.png" alt="FL" class="h-5 w-auto" /><span class="font-mono text-[10.5px] uppercase tracking-wider">SHEET 02 // 16 SPECIALIST RESEARCH BLUEPRINT</span></div>
        <span class="font-mono text-[10px] text-laserlime">1 DEDICATED AGENT PER PILLAR</span>
      </div>
      <div class="p-6"><h2 class="font-bold text-2xl text-night">${escapeHtml(fd.q4_company)} — 16-Pillar Strategic Dossier</h2><p class="text-xs text-night/70 mt-1">Each research pillar is produced independently and cross-verified by AUDIT-01.</p></div>
    </div>
    <div class="grid grid-cols-1 lg:grid-cols-2 gap-5">
      ${(researchAgents || []).map(r => `
        <div class="border border-border bg-white p-5 space-y-3 text-xs print-avoid-break">
          <div class="flex items-start justify-between gap-2 border-b border-border pb-2.5">
            <div><span class="font-mono text-[10px] font-bold text-ultraviolet">${escapeHtml(r.code)}</span><h3 class="font-bold text-sm text-night mt-0.5">${escapeHtml(r.name)}</h3></div>
            <span class="px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase shrink-0 ${badgeClass(r.data_status)}">${escapeHtml(r.data_status || 'ESTIMATE')}</span>
          </div>
          <p class="text-night/90 leading-relaxed">${escapeHtml(r.executive_finding)}</p>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div class="p-2.5 bg-surface border border-border"><strong class="font-mono text-[9px] uppercase text-night/60 block">DOMESTIC</strong><p class="mt-0.5 text-night/85">${escapeHtml(r.pakistan_specifics)}</p></div>
            <div class="p-2.5 bg-surface border border-border"><strong class="font-mono text-[9px] uppercase text-night/60 block">GLOBAL / EXPORT</strong><p class="mt-0.5 text-night/85">${escapeHtml(r.global_specifics)}</p></div>
          </div>
          ${(r.action_steps && r.action_steps.length) ? `<div><strong class="font-mono text-[9.5px] uppercase text-night/60 block mb-1">EXECUTION STEPS</strong><ul class="list-disc pl-4 space-y-0.5 text-night/85">${r.action_steps.map(s => `<li>${escapeHtml(s)}</li>`).join('')}</ul></div>` : ''}
          <div class="pt-2 border-t border-border flex flex-wrap items-center justify-between gap-2 font-mono text-[10px] text-night/65">
            <span>METRIC: <strong class="text-night">${escapeHtml(r.key_metrics_or_numbers || 'See notes')}</strong></span>
            ${(r.references?.websites?.length) ? `<span class="text-ultraviolet">${r.references.websites.map(w => escapeHtml(w && w.name)).filter(Boolean).join(' • ')}</span>` : ''}
          </div>
        </div>
      `).join('')}
    </div>
    <div class="border border-night bg-white print-avoid-break">
      <div class="px-5 py-3 bg-night text-white"><span class="font-mono text-[10px] uppercase tracking-widest text-laserlime">14-DAY PRIORITY EXECUTION SPRINT</span></div>
      <div class="divide-y divide-border text-xs">
        ${(audit?.sprint_14_days || []).map((s, i) => `<div class="px-5 py-3 grid grid-cols-1 md:grid-cols-12 gap-2 ${i % 2 === 1 ? 'bg-surface/50' : 'bg-white'}"><div class="md:col-span-2 font-mono font-bold text-ultraviolet">${escapeHtml(s.window)}</div><div class="md:col-span-6 font-medium text-night">${escapeHtml(s.action)}</div><div class="md:col-span-4 font-mono text-[10.5px] text-night/70">${escapeHtml(s.output)}</div></div>`).join('')}
      </div>
      <div class="p-4 border-t border-border bg-surface text-xs"><strong class="font-mono text-[10px] uppercase text-ultraviolet block mb-1">WHAT TO AVOID</strong><ul class="list-disc pl-4 space-y-1 text-night/85">${(audit?.what_to_avoid || []).map(w => `<li>${escapeHtml(w)}</li>`).join('')}</ul></div>
    </div>
  `;

  const refDir = refs || FL_AGENTS.collectAllReferences(evalAgents, researchAgents, audit);
  document.getElementById('sheet-03-container').innerHTML = `
    <div class="border border-night bg-white print-avoid-break">
      <div class="px-6 py-3 bg-night text-white flex flex-wrap items-center justify-between gap-2">
        <div class="flex items-center gap-2.5"><img src="assets/logo-mark.png" alt="FL" class="h-5 w-auto" /><span class="font-mono text-[10.5px] uppercase tracking-wider">SHEET 03 // SOURCES, PORTALS &amp; SOFTWARE DIRECTORY</span></div>
        <span class="font-mono text-[10px] text-laserlime">${refDir.websites.length} PORTALS • ${refDir.softwares.length} TOOLS • ${refDir.resources.length} SOURCES</span>
      </div>
      <div class="p-6"><h2 class="font-bold text-2xl text-night">Complete Evidence &amp; Tooling Register — ${escapeHtml(fd.q4_company)}</h2><p class="text-xs text-night/75 mt-1">Traceable directory of every portal, software tool, and report referenced across all 32 agents.</p></div>
    </div>
    <div class="border border-border bg-white print-avoid-break">
      <div class="px-5 py-3 bg-surface border-b border-border"><div class="font-mono text-[10px] uppercase text-ultraviolet font-bold">01 // VERIFIED PORTALS (${refDir.websites.length})</div></div>
      <div class="overflow-x-auto"><table class="w-full text-left border-collapse text-xs"><thead><tr class="border-b border-border font-mono text-[9.5px] uppercase text-night/60"><th class="p-3">Portal</th><th class="p-3">URL</th><th class="p-3">Purpose</th><th class="p-3">Agent</th></tr></thead><tbody class="divide-y divide-border">${refDir.websites.map((w, i) => { const u = safeUrl(w.url); return `<tr class="${i % 2 === 1 ? 'bg-surface/40' : 'bg-white'}"><td class="p-2.5 font-semibold text-night">${escapeHtml(w.name)}</td><td class="p-2.5 font-mono text-[11px]">${u ? `<a href="${escapeHtml(u)}" target="_blank" rel="noopener noreferrer" class="text-ultraviolet hover:underline break-all">${escapeHtml(u)}</a>` : '—'}</td><td class="p-2.5 text-night/80">${escapeHtml(w.purpose)}</td><td class="p-2.5 font-mono text-[10px] text-night/65">${escapeHtml(w.agent)}</td></tr>`; }).join('') || '<tr><td colspan="4" class="p-4 text-night/50">No external portals cited.</td></tr>'}</tbody></table></div>
    </div>
    <div class="border border-border bg-white print-avoid-break">
      <div class="px-5 py-3 bg-surface border-b border-border"><div class="font-mono text-[10px] uppercase text-ultraviolet font-bold">02 // SOFTWARE &amp; STACK (${refDir.softwares.length})</div></div>
      <div class="overflow-x-auto"><table class="w-full text-left border-collapse text-xs"><thead><tr class="border-b border-border font-mono text-[9.5px] uppercase text-night/60"><th class="p-3">Tool</th><th class="p-3">Category</th><th class="p-3">Tier</th><th class="p-3">Role</th><th class="p-3">Agent</th></tr></thead><tbody class="divide-y divide-border">${refDir.softwares.map((s, i) => { const u = safeUrl(s.url); return `<tr class="${i % 2 === 1 ? 'bg-surface/40' : 'bg-white'}"><td class="p-2.5 font-semibold text-night">${u ? `<a href="${escapeHtml(u)}" target="_blank" rel="noopener noreferrer" class="text-ultraviolet hover:underline">${escapeHtml(s.name)}</a>` : escapeHtml(s.name)}</td><td class="p-2.5 text-night/75">${escapeHtml(s.category)}</td><td class="p-2.5 font-mono text-[10.5px] text-emerald-700 font-semibold">${escapeHtml(s.cost)}</td><td class="p-2.5 text-night/80">${escapeHtml(s.usedFor)}</td><td class="p-2.5 font-mono text-[10px] text-night/65">${escapeHtml(s.agent)}</td></tr>`; }).join('') || '<tr><td colspan="5" class="p-4 text-night/50">No software tools cited.</td></tr>'}</tbody></table></div>
    </div>
  `;

  document.getElementById('sheet-04-container').innerHTML = `
    <div class="border border-night bg-white print-avoid-break">
      <div class="px-6 py-3 bg-night text-white flex items-center justify-between">
        <div class="flex items-center gap-2.5"><img src="assets/logo-mark.png" alt="FL" class="h-5 w-auto" /><span class="font-mono text-[10.5px] uppercase tracking-wider">SHEET 04 // 90-SECOND EXECUTIVE PITCH SCRIPT</span></div>
        <span class="font-mono text-[10px] text-laserlime">INVESTOR READY</span>
      </div>
      <div class="divide-y divide-border">
        ${(audit?.pitch_video_storyboard || []).map((sc, i) => `<div class="p-5 grid grid-cols-1 lg:grid-cols-12 gap-4 text-xs ${i % 2 === 1 ? 'bg-surface/40' : 'bg-white'}"><div class="lg:col-span-2"><span class="inline-block px-2 py-0.5 bg-night text-laserlime font-mono text-[10px] font-bold">${escapeHtml(sc.timestamp)}</span><div class="font-bold text-sm text-night mt-1.5">${escapeHtml(sc.scene_title)}</div></div><div class="lg:col-span-5"><div class="font-mono text-[9.5px] uppercase text-night/55 mb-1">NARRATION</div><p class="text-sm text-night font-medium leading-relaxed">“${escapeHtml(sc.voiceover)}”</p></div><div class="lg:col-span-3"><div class="font-mono text-[9.5px] uppercase text-ultraviolet font-bold mb-1">VISUAL DIRECTION</div><p class="text-night/80">${escapeHtml(sc.on_screen_visual)}</p></div><div class="lg:col-span-2"><div class="font-mono text-[9.5px] uppercase text-night/55 mb-1">PROOF</div><p class="font-mono font-semibold text-night">${escapeHtml(sc.proof_point)}</p></div></div>`).join('')}
      </div>
    </div>
  `;

  switchReportSheet(FL_STATE.reportSheet || 'sheet1');
}

function inspectCaseStudy(key) {
  const cs = FL_CASE_STUDIES[key];
  if (!cs) return;
  FL_STATE.activeReport = cs;
  syncMonitorFromReport(cs);
  renderReport(cs);
  if (!FL_AUTH.getSession()) {
    // Allow guests to preview sample case studies directly in the report viewer without breaking auth
    ['home', 'how', 'cases', 'pricing', 'auth', 'admin'].forEach(p => {
      const s = document.getElementById(`page-${p}`);
      if (s) s.classList.add('hidden');
    });
    document.getElementById('page-user').classList.remove('hidden');
    ['dashboard', 'intake', 'pipeline', 'account'].forEach(v => {
      const el = document.getElementById(`user-view-${v}`);
      if (el) el.classList.add('hidden');
    });
    document.getElementById('user-view-report').classList.remove('hidden');
    switchReportSheet('sheet1');
    pushNotification('Sample Case Loaded', `${cs.formData.q4_company} — Sign in to run your own venture.`, 'info');
    return;
  }
  openUserPanel('report');
  switchReportSheet('sheet1');
  pushNotification('Audited Case Loaded', `${cs.formData.q4_company} — 4-sheet report ready.`, 'info');
}

function exportBoardroomPDF() {
  const prev = FL_STATE.reportSheet;
  switchReportSheet('all');
  setTimeout(() => { window.print(); switchReportSheet(prev); }, 200);
}

function downloadFile(filename, content, mime) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = filename;
  document.body.appendChild(a); a.click(); a.remove();
  URL.revokeObjectURL(url);
}

function downloadJsonReport() {
  if (!FL_STATE.activeReport) return;
  const slug = (FL_STATE.activeReport.formData.q4_company || 'venture').toLowerCase().replace(/[^a-z0-9]+/g, '_');
  downloadFile(`founderslens_${slug}_32agents.json`, JSON.stringify(FL_STATE.activeReport, null, 2), 'application/json');
  pushNotification('JSON Exported', `Saved founderslens_${slug}_32agents.json`, 'success');
}

function downloadMarkdownReport() {
  const r = FL_STATE.activeReport;
  if (!r) return;
  const slug = (r.formData.q4_company || 'venture').toLowerCase().replace(/[^a-z0-9]+/g, '_');
  const score = FL_AGENTS.computeWeightedScore(r.evalAgents, 'audited_score');
  const refs = r.referencesDirectory || FL_AGENTS.collectAllReferences(r.evalAgents, r.researchAgents, r.audit);
  const md = `# FOUNDERSLENS — 32-AGENT EXECUTIVE REPORT
**Venture:** ${r.formData.q4_company} | **Founder:** ${r.formData.q1_name} | **Capital:** ${r.formData.q17_budget}
**Verdict:** ${r.audit?.final_verdict} | **Audited Score:** ${score}/100 | **Domestic:** ${r.audit?.audited_pakistan_score}/100 | **Global:** ${r.audit?.audited_global_score}/100

## 1. 15 Evaluation Specialist Agents
${(r.evalAgents || []).map(e => `- **${e.code} ${e.name} (${e.weight}%)**: ${e.audited_score}/10 — ${e.key_finding}`).join('\n')}

## 2. 16 Research Specialist Agents
${(r.researchAgents || []).map(x => `### ${x.code} — ${x.name}\n${x.executive_finding}\n- **Domestic:** ${x.pakistan_specifics}\n- **Global:** ${x.global_specifics}\n`).join('\n')}

## 3. Portals, Tools & Sources
${refs.websites.map(w => `- **${w.name}** (${w.url}) — ${w.purpose} [${w.agent}]`).join('\n')}
${refs.softwares.map(s => `- **${s.name}** (${s.category} | ${s.cost}) — ${s.usedFor} [${s.agent}]`).join('\n')}

## 4. Red-Team Corrections & 14-Day Sprint
${(r.audit?.corrections_log || []).map(c => `- **[${c.severity}] (${c.target})** ${c.flaw} → ${c.verified_fix}`).join('\n')}
${(r.audit?.sprint_14_days || []).map(s => `- **${s.window}:** ${s.action} _(Output: ${s.output})_`).join('\n')}
`;
  downloadFile(`founderslens_${slug}_dossier.md`, md, 'text/markdown');
  pushNotification('Markdown Exported', `Saved founderslens_${slug}_dossier.md`, 'success');
}

// ============================================================================
// ROLE-SCOPED SAVED ARCHIVE (USER SEES OWN ONLY; ADMIN SEES ALL)
// ============================================================================
function getAllRawReports() {
  try { return JSON.parse(localStorage.getItem(FL_CONFIG.STORAGE_KEYS.REPORTS) || '[]'); } catch (_) { return []; }
}

function getScopedReports(allowAdminAll = true) {
  const user = FL_AUTH.getSession();
  if (!user) return [];
  const all = getAllRawReports();
  if (allowAdminAll && user.role === 'admin') return all;
  return all.filter(r => r.userId === user.id || r.userEmail === user.email);
}

function saveReportToHistory(rep) {
  const list = getAllRawReports();
  list.unshift(rep);
  try { localStorage.setItem(FL_CONFIG.STORAGE_KEYS.REPORTS, JSON.stringify(list.slice(0, 40))); } catch (_) {}
  updateSavedReportsBadge();
}

function updateSavedReportsBadge() {
  const b = document.getElementById('saved-count-badge');
  if (b) b.textContent = getScopedReports(true).length;
}

function openHistoryDrawer() {
  const user = FL_AUTH.getSession();
  if (!user) { openAuthPage('login'); return; }
  const isAdm = user.role === 'admin';
  const lbl = document.getElementById('archive-drawer-role');
  if (lbl) lbl.textContent = isAdm ? 'GLOBAL ADMIN ARCHIVE (ALL USERS)' : 'MY PERSONAL ARCHIVE';
  const list = getScopedReports(true);
  const box = document.getElementById('history-list');
  if (!list.length) {
    box.innerHTML = '<div class="p-6 text-center text-xs text-night/60 border border-border bg-white">No saved audits yet.</div>';
  } else {
    box.innerHTML = list.map(rep => {
      const sc = FL_AGENTS.computeWeightedScore(rep.evalAgents || [], 'audited_score');
      return `
        <div class="p-4 bg-white border border-border space-y-2 rounded-sm">
          <div class="flex items-start justify-between gap-2">
            <div>
              <div class="font-bold text-sm text-night">${escapeHtml(rep.formData?.q4_company || 'Untitled')}</div>
              <div class="font-mono text-[10px] text-night/55">${escapeHtml(rep.userEmail || rep.formData?.q1_name || '')} • ${new Date(rep.createdAt).toLocaleDateString()}</div>
            </div>
            <span class="px-2 py-0.5 bg-laserlime border border-night font-mono text-xs font-bold">${sc}/100</span>
          </div>
          <div class="flex gap-2 pt-2 border-t border-border">
            <button onclick="loadSavedReport('${escapeHtml(rep.id)}')" class="flex-1 py-1.5 bg-night text-white font-mono text-[10px] uppercase font-semibold rounded-sm">OPEN</button>
            <button onclick="deleteSavedReport('${escapeHtml(rep.id)}')" class="px-3 py-1.5 border border-border text-night font-mono text-[10px] uppercase rounded-sm">DELETE</button>
          </div>
        </div>
      `;
    }).join('');
  }
  document.getElementById('history-drawer').classList.remove('hidden');
}

function closeHistoryDrawer() {
  const d = document.getElementById('history-drawer');
  if (d) d.classList.add('hidden');
}

function loadSavedReport(id) {
  const rep = getScopedReports(true).find(r => r.id === id);
  if (!rep) return;
  FL_STATE.activeReport = rep;
  syncMonitorFromReport(rep);
  renderReport(rep);
  closeHistoryDrawer();
  openUserPanel('report');
}

function deleteSavedReport(id) {
  const user = FL_AUTH.getSession();
  if (!user) return;
  const filtered = getAllRawReports().filter(r => {
    if (r.id !== id) return true;
    return !(user.role === 'admin' || r.userId === user.id);
  });
  try { localStorage.setItem(FL_CONFIG.STORAGE_KEYS.REPORTS, JSON.stringify(filtered)); } catch (_) {}
  updateSavedReportsBadge();
  openHistoryDrawer();
  if (FL_STATE.page === 'user') refreshUserDashboard();
  if (FL_STATE.page === 'admin') renderAdminTelemetry();
}
