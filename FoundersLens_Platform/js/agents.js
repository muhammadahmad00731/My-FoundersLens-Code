window.FL_AGENTS = (function () {
  function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }

  function clampNum(val, min, max, fallback) {
    if (typeof val === 'string') {
      const m = val.match(/-?\d+(?:\.\d+)?/);
      val = m ? parseFloat(m[0]) : NaN;
    }
    const n = Number(val);
    if (!Number.isFinite(n)) return fallback;
    return Math.min(max, Math.max(min, Math.round(n * 10) / 10));
  }

  function asText(val, fallback) {
    if (val === null || val === undefined) return fallback;
    if (typeof val === 'string') return val.trim() || fallback;
    if (typeof val === 'number' || typeof val === 'boolean') return String(val);
    return fallback;
  }

  function asArray(val, fallback) {
    if (Array.isArray(val) && val.length) return val;
    if (typeof val === 'string' && val.trim()) return [val.trim()];
    return fallback || [];
  }

  // ---- MANUAL AGENT TRAINING OVERRIDES (FROM EDITED .DOCX OR STUDIO EDITOR) ----
  function getAllOverrides() {
    try {
      return JSON.parse(localStorage.getItem(FL_CONFIG.STORAGE_KEYS.OVERRIDES) || '{}');
    } catch (_) {
      return {};
    }
  }

  function getOverride(code) {
    const map = getAllOverrides();
    return map[code] || null;
  }

  function saveOverride(code, instructions, sourceName) {
    const map = getAllOverrides();
    map[code] = {
      code,
      instructions: String(instructions || '').trim(),
      sourceName: sourceName || `${code}_Manual_Override.docx`,
      updatedAt: new Date().toISOString()
    };
    try {
      localStorage.setItem(FL_CONFIG.STORAGE_KEYS.OVERRIDES, JSON.stringify(map));
    } catch (_) {}
    return map[code];
  }

  function clearOverride(code) {
    const map = getAllOverrides();
    delete map[code];
    try {
      localStorage.setItem(FL_CONFIG.STORAGE_KEYS.OVERRIDES, JSON.stringify(map));
    } catch (_) {}
  }

  function formatOverrideBlock(code) {
    const ov = getOverride(code);
    if (!ov || !ov.instructions) return '';
    return `\n\nCRITICAL MANUAL TRAINING OVERRIDE (Source: ${ov.sourceName}):\nFollow these custom owner instructions with top priority:\n${ov.instructions}`;
  }

  // ---- STRICT NORMALIZERS (ZERO NaN / UNDEFINED GUARANTEE) ----
  function normalizeReferences(rawRefs, fallbackMeta, isEval) {
    const refs = rawRefs && typeof rawRefs === 'object' ? rawRefs : {};
    const resources = Array.isArray(refs.resources) ? refs.resources.filter(Boolean) : [];
    const websites = Array.isArray(refs.websites) ? refs.websites.filter(Boolean) : [];
    const softwares = Array.isArray(refs.softwares) ? refs.softwares.filter(Boolean) : [];

    if (!resources.length && fallbackMeta) {
      const defTitle = isEval
        ? ((fallbackMeta.defaultRefs && fallbackMeta.defaultRefs[0]) || `${fallbackMeta.shortName} Benchmark`)
        : `${fallbackMeta.name} — FoundersLens Protocol`;
      resources.push({ title: defTitle, type: 'Benchmark / Standard', note: `Applied for ${fallbackMeta.code}` });
    }
    if (!softwares.length && !isEval && fallbackMeta && Array.isArray(fallbackMeta.recommendedTools)) {
      fallbackMeta.recommendedTools.slice(0, 2).forEach(t => {
        softwares.push({ name: t, category: fallbackMeta.shortName, cost: 'Free / Freemium', used_for: fallbackMeta.shortName });
      });
    }
    return { resources, websites, softwares };
  }

  function normalizeEvalResult(raw, meta, fd, runtimeMeta) {
    const r = raw && typeof raw === 'object' ? raw : {};
    const score = clampNum(r.score_1_to_10 ?? r.score ?? r.rating, 1, 10, 6);
    const pkScore = clampNum(r.pakistan_score_1_to_10 ?? r.pakistan_score ?? r.pk_score, 1, 10, score);
    const glScore = clampNum(r.global_score_1_to_10 ?? r.global_score ?? r.gl_score, 1, 10, score);
    return {
      id: meta.id,
      code: meta.code,
      name: meta.name,
      weight: meta.weight,
      score_1_to_10: score,
      initial_score: score,
      audited_score: score,
      pakistan_score_1_to_10: pkScore,
      global_score_1_to_10: glScore,
      evidence_label: asText(r.evidence_label ?? r.status, 'ESTIMATE').toUpperCase(),
      pakistan_assessment: asText(r.pakistan_assessment ?? r.pakistan_finding, `Domestic market assessment for ${fd.q4_company || 'venture'} (${meta.shortName}).`),
      global_assessment: asText(r.global_assessment ?? r.global_finding, `Global market assessment for ${fd.q4_company || 'venture'} (${meta.shortName}).`),
      key_finding: asText(r.key_finding ?? r.summary, `${meta.shortName} scored ${score}/10.`),
      audit_note: asText(r.audit_note ?? r.key_finding, `${meta.shortName} scored ${score}/10.`),
      fatal_flaw_risk: asText(r.fatal_flaw_risk, 'None'),
      execution_method: (runtimeMeta && runtimeMeta.methodUsed) || 'Standard',
      recovered_via_deferred: Boolean(runtimeMeta && runtimeMeta.recoveredViaDeferred),
      references: normalizeReferences(r.references, meta, true)
    };
  }

  function normalizeResearchResult(raw, meta, fd, runtimeMeta) {
    const r = raw && typeof raw === 'object' ? raw : {};
    return {
      id: meta.id,
      code: meta.code,
      name: meta.name,
      executive_finding: asText(r.executive_finding ?? r.finding ?? r.summary, `Focused research completed for ${fd.q4_company || 'venture'} on ${meta.shortName}.`),
      pakistan_specifics: asText(r.pakistan_specifics ?? r.pakistan, 'Validate with direct domestic pilot buyers before scaling fixed overhead.'),
      global_specifics: asText(r.global_specifics ?? r.global, 'Expand into 1–2 high-WTP international markets via Merchant-of-Record billing.'),
      action_steps: asArray(r.action_steps, [`Execute ${meta.shortName} validation milestone within 7 days.`]).map(s => asText(s, '')).filter(Boolean),
      key_metrics_or_numbers: asText(r.key_metrics_or_numbers ?? r.metrics, 'Calibrated to founder capital & launch window'),
      data_status: asText(r.data_status ?? r.evidence_label, 'ESTIMATE').toUpperCase(),
      execution_method: (runtimeMeta && runtimeMeta.methodUsed) || 'Standard',
      recovered_via_deferred: Boolean(runtimeMeta && runtimeMeta.recoveredViaDeferred),
      references: normalizeReferences(r.references, meta, false)
    };
  }

  function normalizeAuditResult(raw, fd, evalResults, runtimeMeta) {
    const r = raw && typeof raw === 'object' ? raw : {};
    const avgPk = Math.round((evalResults.reduce((acc, e) => acc + (Number(e.pakistan_score_1_to_10 || 6) / 10) * Number(e.weight || 0), 0)) * 10) / 10;
    const avgGl = Math.round((evalResults.reduce((acc, e) => acc + (Number(e.global_score_1_to_10 || 6) / 10) * Number(e.weight || 0), 0)) * 10) / 10;
    const calList = Array.isArray(r.calibrated_scores_15) ? r.calibrated_scores_15 : [];
    const fatalObj = r.fatal_flaw_audit && typeof r.fatal_flaw_audit === 'object'
      ? {
          detected: Boolean(r.fatal_flaw_audit.detected),
          title: asText(r.fatal_flaw_audit.title, 'No Fatal Flaw Detected'),
          detail: asText(r.fatal_flaw_audit.detail, 'Proceed within stated budget guardrails.')
        }
      : { detected: false, title: 'No Fatal Flaw Detected', detail: 'Proceed within stated budget guardrails.' };

    const rc = r.reality_check && typeof r.reality_check === 'object' ? r.reality_check : {};
    const corrections = Array.isArray(r.corrections_log) && r.corrections_log.length
      ? r.corrections_log.map(c => ({
          target: asText(c && c.target, 'Cross-Agent'),
          severity: asText(c && c.severity, 'REALITY CALIBRATION'),
          flaw: asText(c && c.flaw, 'Assumptions cross-checked against market physics.'),
          verified_fix: asText(c && c.verified_fix, 'Calibrated to stated capital and timeline constraints.')
        }))
      : [{
          target: 'Cross-Agent',
          severity: 'REALITY CALIBRATION',
          flaw: 'Audited all 31 specialist outputs for budget, margin, and billing alignment.',
          verified_fix: 'Enforced lean V1 scope on zero-waste cloud infrastructure.'
        }];

    const sprint = Array.isArray(r.sprint_14_days) && r.sprint_14_days.length
      ? r.sprint_14_days.map((s, idx) => ({
          window: asText(s && s.window, `Step 0${idx + 1}`),
          action: asText(s && s.action, 'Execute priority validation milestone.'),
          output: asText(s && s.output, 'Verified milestone output')
        }))
      : [
          { window: 'Days 01–04', action: 'Interview 10 target buyers and secure 3–5 paid pilot commitments.', output: 'Committed pilot cohort' },
          { window: 'Days 05–10', action: 'Ship focused V1 core workflow on zero-cost cloud stack.', output: 'Live staging MVP' },
          { window: 'Days 11–14', action: 'Onboard founding pilots and collect initial recurring revenue.', output: 'Validated commercial proof' }
        ];

    const storyboard = Array.isArray(r.pitch_video_storyboard) && r.pitch_video_storyboard.length
      ? r.pitch_video_storyboard.map((sc, idx) => ({
          timestamp: asText(sc && sc.timestamp, `Scene 0${idx + 1}`),
          scene_title: asText(sc && sc.scene_title, `Part ${idx + 1}`),
          voiceover: asText(sc && sc.voiceover, `${fd.q4_company || 'This venture'} delivers measurable ROI.`),
          on_screen_visual: asText(sc && sc.on_screen_visual, 'Clean Swiss metric visual'),
          proof_point: asText(sc && sc.proof_point, 'Audited benchmark')
        }))
      : [
          { timestamp: '00:00–00:20', scene_title: 'The Bottleneck', voiceover: asText(fd.q7_problem, 'Eliminating an expensive recurring workflow drag.'), on_screen_visual: 'High-contrast problem metric card', proof_point: 'Verified pain' },
          { timestamp: '00:20–00:50', scene_title: 'The Architecture', voiceover: asText(fd.q6_core_idea, 'A focused, high-leverage wedge.'), on_screen_visual: 'Live product workflow demo', proof_point: 'Focused V1 wedge' },
          { timestamp: '00:50–01:30', scene_title: 'Execution Sprint', voiceover: `Launching ${fd.q4_company || 'V1'} via a disciplined 14-day pilot sprint.`, on_screen_visual: 'FoundersLens audited scorecard', proof_point: '32-agent audit' }
        ];

    return {
      audit_confidence_score: clampNum(r.audit_confidence_score, 0, 100, 90),
      final_verdict: asText(r.final_verdict, 'CONDITIONAL — VALIDATE PILOTS'),
      audit_executive_verdict: asText(r.audit_executive_verdict, `${fd.q4_company || 'Your venture'} has been cross-examined across all 31 specialist parameters.`),
      fatal_flaw_audit: fatalObj,
      audited_pakistan_score: clampNum(r.audited_pakistan_score, 0, 100, avgPk),
      audited_global_score: clampNum(r.audited_global_score, 0, 100, avgGl),
      calibrated_scores_15: calList,
      reality_check: {
        recommended_market_sequence: asText(rc.recommended_market_sequence, avgGl > avgPk + 8 ? 'Global First' : 'Domestic First -> Global'),
        sequence_rationale: asText(rc.sequence_rationale, 'Prioritizes fastest path to paying customers and highest gross margin.'),
        budget_physics: asText(rc.budget_physics, `Stated capital (${fd.q17_budget || 'Lean'}) requires zero-waste cloud tiers.`),
        timeline_physics: asText(rc.timeline_physics, `Launch window (${fd.q18_timeline || 'Short'}) requires cutting non-core V1 scope.`),
        bottleneck_unblocker: asText(rc.bottleneck_unblocker, 'Lock 3–5 paid pilot commitments before expanding scope.')
      },
      corrections_log: corrections,
      what_to_avoid: asArray(r.what_to_avoid, ['Avoid over-building before securing paying pilot commitments.']).map(x => asText(x, '')).filter(Boolean),
      sprint_14_days: sprint,
      pitch_video_storyboard: storyboard,
      execution_method: (runtimeMeta && runtimeMeta.methodUsed) || 'Standard',
      references: normalizeReferences(r.references, { code: 'AUDIT-01', shortName: 'Red-Team Audit', name: 'Red-Team Audit', defaultRefs: ['FoundersLens Red-Team Verification Standard'] }, true)
    };
  }

  function compactIntake(fd) {
    return {
      startup: fd.q4_company, founder: fd.q1_name, stage: fd.q5_stage,
      core_idea: fd.q6_core_idea, problem: fd.q7_problem, audience: fd.q8_audience,
      current_alternative: fd.q9_alternative, competitors: fd.q10_competitors,
      ideal_product: fd.q11_ideal_version, progress: fd.q12_progress,
      links_notes: fd.q13_links, clear_vs_fuzzy: fd.q14_clear_fuzzy,
      bottleneck: fd.q15_bottleneck, team: fd.q16_team, budget: fd.q17_budget,
      launch_window: fd.q18_timeline, critical_needs: fd.q19_needs,
      success_goal: fd.q20_success, scale_3yr: fd.q21_scale_goal, extra_context: fd.q22_extra
    };
  }

  function ultraCompactIntake(fd) {
    return {
      startup: fd.q4_company, stage: fd.q5_stage,
      idea: String(fd.q6_core_idea || '').slice(0, 220),
      problem: String(fd.q7_problem || '').slice(0, 220),
      audience: String(fd.q8_audience || '').slice(0, 180),
      competitors: String(fd.q10_competitors || '').slice(0, 160),
      team: fd.q16_team, budget: fd.q17_budget, window: fd.q18_timeline,
      bottleneck: String(fd.q15_bottleneck || '').slice(0, 160)
    };
  }

  function computeWeightedScore(evalResults, field = 'audited_score') {
    if (!Array.isArray(evalResults) || !evalResults.length) return 0;
    let total = 0;
    evalResults.forEach((item, idx) => {
      if (!item) return;
      const meta = FL_CONFIG.EVAL_AGENTS[idx] || {};
      const wt = Number(item.weight != null ? item.weight : (meta.weight || 0));
      const sc = clampNum(item[field] != null ? item[field] : item.score_1_to_10, 0, 10, 0);
      total += (sc / 10) * wt;
    });
    return Math.round(total * 10) / 10;
  }

  function collectAllReferences(evalResults, researchResults, auditResult) {
    const resourcesMap = new Map(), websitesMap = new Map(), softwaresMap = new Map();
    const addRef = (map, key, obj) => {
      const k = String(key || '').toLowerCase().trim();
      if (!k || k.length < 2) return;
      if (!map.has(k)) map.set(k, obj);
    };
    const harvest = (agentCode, agentName, refs) => {
      if (!refs || typeof refs !== 'object') return;
      (refs.resources || []).forEach(r => {
        const title = typeof r === 'string' ? r : asText(r && (r.title || r.name), '');
        if (!title) return;
        addRef(resourcesMap, title, { title, type: asText(r && r.type, 'Official Source'), agent: agentCode, agentName, note: asText(r && r.note, 'Parameter verification') });
      });
      (refs.websites || []).forEach(w => {
        const rawUrl = typeof w === 'string' ? w : asText(w && (w.url || w.domain), '');
        const cleanUrl = rawUrl ? (/^https?:\/\//i.test(rawUrl) ? rawUrl : `https://${rawUrl.replace(/^\/+/, '')}`) : '';
        const name = typeof w === 'string' ? rawUrl.replace(/^https?:\/\//i, '').split('/')[0] : asText(w && w.name, cleanUrl.replace(/^https?:\/\//i, '').split('/')[0]);
        if (!name && !cleanUrl) return;
        addRef(websitesMap, (cleanUrl || name), { name: name || cleanUrl, url: cleanUrl, purpose: asText(w && w.purpose, `Cited by ${agentCode}`), agent: agentCode });
      });
      (refs.softwares || []).forEach(s => {
        const name = typeof s === 'string' ? s : asText(s && (s.name || s.tool), '');
        if (!name) return;
        const rawUrl = s && s.url ? String(s.url).trim() : '';
        const cleanUrl = rawUrl && /^https?:\/\//i.test(rawUrl) ? rawUrl : '';
        addRef(softwaresMap, name, { name, category: asText(s && s.category, 'Research / Build Tool'), cost: asText(s && s.cost, 'Free / Freemium'), url: cleanUrl, usedFor: asText(s && (s.used_for || s.usedFor), agentName), agent: agentCode });
      });
    };
    (evalResults || []).forEach(ev => ev && harvest(ev.code || `EVAL-${String(ev.id).padStart(2, '0')}`, ev.name, ev.references));
    (researchResults || []).forEach(res => res && harvest(res.code || `RES-${String(res.id).padStart(2, '0')}`, res.name, res.references));
    if (auditResult && auditResult.references) harvest('AUDIT-01', 'Red-Team Auditor', auditResult.references);
    return {
      resources: Array.from(resourcesMap.values()),
      websites: Array.from(websitesMap.values()),
      softwares: Array.from(softwaresMap.values()),
      platformStack: FL_CONFIG.PLATFORM_STACK
    };
  }

  // ---- PROMPT BUILDERS (AUTOMATICALLY MERGE MANUAL .DOCX TRAINING OVERRIDES) ----
  function getDefaultTrainingPreview(code) {
    const ev = FL_CONFIG.EVAL_AGENTS.find(a => a.code === code);
    if (ev) {
      return `AGENT: ${ev.code} — ${ev.name} (Weight: ${ev.weight}%)\nTRAINING FILE: ${ev.folder}/${ev.docxFile}\n\nCORE DIRECTIVES:\n- Evaluate strictly on ${ev.name} with international institutional rigor.\n- Assess domestic and global markets separately (no blended assumptions).\n- Label evidence honestly: VERIFIED | ESTIMATE | ASSUMPTION | UNVALIDATED.\n- Cite verifiable websites, official portals, and lean software tools.`;
    }
    const rs = FL_CONFIG.RESEARCH_AGENTS.find(a => a.code === code);
    if (rs) {
      return `AGENT: ${rs.code} — ${rs.name}\nTRAINING FILE: ${rs.folder}/${rs.docxFile}\n\nCORE DIRECTIVES:\n- Execute focused research strictly on ${rs.name}.\n- Calibrate recommendations to founder budget, team, and launch window.\n- Provide separate domestic and country-specific global execution steps.\n- Cite real websites and tools (${(rs.recommendedTools || []).join(', ')}).`;
    }
    return `AGENT: AUDIT-01 — Red-Team Auditor & Executive Synthesis Director\nTRAINING FILE: ${FL_CONFIG.AUDITOR_AGENT.folder}/${FL_CONFIG.AUDITOR_AGENT.docxFile}\n\nCORE DIRECTIVES:\n- Cross-examine all 15 Evaluation Agents and 16 Research Agents.\n- Flag any Fatal Flaw explicitly regardless of weighted average.\n- Recalibrate optimistic scores and log concrete cross-agent corrections.\n- Synthesize 14-day priority sprint and 90-second executive pitch script.`;
  }

  function buildSingleEvalPrompt(agentMeta, fd) {
    const override = formatOverrideBlock(agentMeta.code);
    const system = `You are Specialist Evaluation Agent ${agentMeta.code}: "${agentMeta.name}" (Weight: ${agentMeta.weight}%).
Focus EXCLUSIVELY on this parameter. Use crisp, international-grade executive language.
Evaluate domestic market reality and global export markets separately. Label evidence honestly ("VERIFIED" | "ESTIMATE" | "ASSUMPTION" | "UNVALIDATED"). Never invent statistics.${override}

Return ONLY valid JSON:
{
  "id": ${agentMeta.id}, "code": "${agentMeta.code}", "name": "${agentMeta.name}", "weight": ${agentMeta.weight},
  "score_1_to_10": 7, "pakistan_score_1_to_10": 7, "global_score_1_to_10": 8,
  "evidence_label": "VERIFIED|ESTIMATE|ASSUMPTION|UNVALIDATED",
  "pakistan_assessment": "concise 1-2 sentence domestic market assessment",
  "global_assessment": "concise 1-2 sentence global/export assessment",
  "key_finding": "crisp 1-sentence core takeaway",
  "fatal_flaw_risk": "None or specific blocker",
  "references": {
    "resources": [{ "title": "string", "type": "Official Report|Benchmark", "note": "string" }],
    "websites": [{ "name": "string", "url": "https://...", "purpose": "string" }],
    "softwares": [{ "name": "string", "category": "string", "cost": "string", "used_for": "string" }]
  }
}`;
    return {
      system,
      user: `Evaluate ${agentMeta.code} (${agentMeta.name}) in JSON:\n${JSON.stringify(compactIntake(fd), null, 2)}`,
      compactUser: `Evaluate ${agentMeta.code} (${agentMeta.name}) in JSON:\n${JSON.stringify(ultraCompactIntake(fd))}`
    };
  }

  function buildSingleResearchPrompt(agentMeta, fd, evalSummary) {
    const override = formatOverrideBlock(agentMeta.code);
    const system = `You are Specialist Research Agent ${agentMeta.code}: "${agentMeta.name}".
Conduct concise, international-standard, budget-aware research EXCLUSIVELY on this pillar tailored to budget (${fd.q17_budget}), team (${fd.q16_team}), stage (${fd.q5_stage}), and window (${fd.q18_timeline}).
Cover domestic and specific international markets separately. Cite verifiable websites and software tools.${override}

Return ONLY valid JSON:
{
  "id": ${agentMeta.id}, "code": "${agentMeta.code}", "name": "${agentMeta.name}",
  "executive_finding": "concise 2-3 sentence actionable finding",
  "pakistan_specifics": "concrete domestic action",
  "global_specifics": "concrete country-specific global action",
  "action_steps": ["step 1", "step 2", "step 3"],
  "key_metrics_or_numbers": "defensible range or 'Unvalidated — requires pilot'",
  "data_status": "FACT|ESTIMATE|ASSUMPTION|UNVALIDATED",
  "references": {
    "resources": [{ "title": "string", "type": "Official Doc|Market Data", "note": "string" }],
    "websites": [{ "name": "string", "url": "https://...", "purpose": "string" }],
    "softwares": [{ "name": "string", "category": "string", "cost": "string", "used_for": "string" }]
  }
}`;
    return {
      system,
      user: `Research ${agentMeta.code} (${agentMeta.name}) in JSON:\n${JSON.stringify(compactIntake(fd), null, 2)}\n\nEVAL CONTEXT:\n${evalSummary}`,
      compactUser: `Research ${agentMeta.code} (${agentMeta.name}) in JSON:\n${JSON.stringify(ultraCompactIntake(fd))}`
    };
  }

  function buildBatchEvalPrompt(agentBatch, fd) {
    const listStr = agentBatch.map(a => {
      const ov = getOverride(a.code);
      return `- ${a.code} (id:${a.id}, weight:${a.weight}%): ${a.name}${ov ? ` [CUSTOM OVERRIDE: ${ov.instructions.slice(0, 160)}]` : ''}`;
    }).join('\n');
    const system = `You are a panel of ${agentBatch.length} Specialist Evaluation Agents for FoundersLens.
Produce ONE separate evaluation object for EACH specialist agent listed below using concise international executive wording.
AGENTS:\n${listStr}
Return ONLY valid JSON: {"agents":[{"id":1,"code":"EVAL-01","name":"...","weight":12,"score_1_to_10":7,"pakistan_score_1_to_10":7,"global_score_1_to_10":8,"evidence_label":"ESTIMATE","pakistan_assessment":"...","global_assessment":"...","key_finding":"...","fatal_flaw_risk":"None","references":{"resources":[],"websites":[],"softwares":[]}}]}`;
    return {
      system,
      user: `Run all ${agentBatch.length} evaluation agents in JSON:\n${JSON.stringify(compactIntake(fd), null, 2)}`,
      compactUser: `Run ${agentBatch.length} eval agents in JSON:\n${JSON.stringify(ultraCompactIntake(fd))}`
    };
  }

  function buildBatchResearchPrompt(agentBatch, fd, evalSummary) {
    const listStr = agentBatch.map(a => {
      const ov = getOverride(a.code);
      return `- ${a.code} (id:${a.id}): ${a.name}${ov ? ` [CUSTOM OVERRIDE: ${ov.instructions.slice(0, 160)}]` : ''}`;
    }).join('\n');
    const system = `You are a panel of ${agentBatch.length} Specialist Research Agents for FoundersLens.
Produce ONE separate research object for EACH specialist below calibrated to budget (${fd.q17_budget}) and timeline (${fd.q18_timeline}).
AGENTS:\n${listStr}
Return ONLY valid JSON: {"agents":[{"id":1,"code":"RES-01","name":"...","executive_finding":"...","pakistan_specifics":"...","global_specifics":"...","action_steps":["..."],"key_metrics_or_numbers":"...","data_status":"ESTIMATE","references":{"resources":[],"websites":[],"softwares":[]}}]}`;
    return {
      system,
      user: `Run all ${agentBatch.length} research agents in JSON:\n${JSON.stringify(compactIntake(fd), null, 2)}\n\nEVAL SUMMARY:\n${evalSummary}`,
      compactUser: `Run ${agentBatch.length} research agents in JSON:\n${JSON.stringify(ultraCompactIntake(fd))}`
    };
  }

  function buildRedTeamAuditPrompt(fd, evalResults, researchResults) {
    const override = formatOverrideBlock('AUDIT-01');
    const compactEval = evalResults.map(e => ({ id: e.id, code: e.code, wt: e.weight, sc: e.score_1_to_10, pk: e.pakistan_score_1_to_10, gl: e.global_score_1_to_10, ev: e.evidence_label, finding: e.key_finding, flaw: e.fatal_flaw_risk }));
    const compactRes = researchResults.map(r => ({ id: r.id, code: r.code, finding: r.executive_finding, metrics: r.key_metrics_or_numbers }));
    const system = `You are AUDIT-01 — Red-Team Auditor & Executive Synthesis Director for FoundersLens.
Cross-examine all 15 Evaluation Agents and 16 Research Agents against market physics, budget (${fd.q17_budget}), team (${fd.q16_team}), and window (${fd.q18_timeline}).
Recalibrate scores honestly, flag any Fatal Flaw explicitly, log 3-5 concrete corrections, and build the 14-day sprint + 5-scene pitch script.${override}

Return ONLY valid JSON:
{
  "audit_confidence_score": 90,
  "final_verdict": "HIGH SCALABILITY — GO",
  "audit_executive_verdict": "2-3 sentence executive synthesis",
  "fatal_flaw_audit": { "detected": false, "title": "string", "detail": "string" },
  "audited_pakistan_score": 78, "audited_global_score": 82,
  "calibrated_scores_15": [{ "id": 1, "audited_score": 8, "audit_note": "string" }],
  "reality_check": { "recommended_market_sequence": "string", "sequence_rationale": "string", "budget_physics": "string", "timeline_physics": "string", "bottleneck_unblocker": "string" },
  "corrections_log": [{ "target": "EVAL-06", "severity": "CRITICAL FIX", "flaw": "string", "verified_fix": "string" }],
  "what_to_avoid": ["string", "string"],
  "sprint_14_days": [{ "window": "Days 01–03", "action": "string", "output": "string" }],
  "pitch_video_storyboard": [{ "timestamp": "00:00–00:15", "scene_title": "string", "voiceover": "string", "on_screen_visual": "string", "proof_point": "string" }],
  "references": { "resources": [], "websites": [], "softwares": [] }
}`;
    return {
      system,
      user: `Audit all 31 outputs in JSON for "${fd.q4_company}":\nINTAKE:${JSON.stringify(ultraCompactIntake(fd))}\nEVAL:${JSON.stringify(compactEval)}\nRES:${JSON.stringify(compactRes)}`,
      compactUser: `Audit "${fd.q4_company}" in JSON:\nINTAKE:${JSON.stringify(ultraCompactIntake(fd))}\nEVAL:${JSON.stringify(compactEval.map(x => ({ id: x.id, sc: x.sc, flaw: x.flaw })))}`
    };
  }

  // ---- DETERMINISTIC CONTINUITY / SIMULATION SYNTHESIZER ----
  function generateDeterministicEval(meta, fd, methodTag) {
    const startup = fd.q4_company || 'Your Venture';
    const baseScores = [8, 8, 7, 8, 7, 6, 7, 7, 8, 8, 7, 8, 8, 6, 6];
    const sc = baseScores[meta.id - 1] || 7;
    const pk = Math.min(10, Math.max(4, sc + (meta.id % 3 === 0 ? 0 : 1)));
    const gl = Math.min(10, Math.max(4, sc + (meta.id % 2 === 0 ? 1 : 0)));
    return normalizeEvalResult({
      score_1_to_10: sc, pakistan_score_1_to_10: pk, global_score_1_to_10: gl,
      evidence_label: meta.id <= 2 || meta.id === 11 ? 'VERIFIED' : (meta.id === 3 || meta.id === 6 ? 'ASSUMPTION' : 'ESTIMATE'),
      pakistan_assessment: `Domestic market signal for ${startup} (${meta.shortName}) requires disciplined pricing calibrated to ${fd.q8_audience ? fd.q8_audience.slice(0, 75) : 'core buyers'}.`,
      global_assessment: `Global corridor offers higher USD willingness-to-pay via Merchant-of-Record checkout and targeted niche positioning.`,
      key_finding: `${meta.shortName} calibrated at ${sc}/10 against stage (${fd.q5_stage || 'Early'}) and stated capital (${fd.q17_budget || 'Lean'}).`,
      fatal_flaw_risk: 'None flagged under current lean parameters.',
      references: {
        resources: [{ title: (meta.defaultRefs && meta.defaultRefs[0]) || 'Industry Benchmark', type: 'Standard', note: meta.shortName }],
        websites: [{ name: meta.id === 14 ? 'SECP / Regulatory Docs' : (meta.id === 2 ? 'World Bank Open Data' : 'Google Trends'), url: meta.id === 14 ? 'https://www.secp.gov.pk' : (meta.id === 2 ? 'https://data.worldbank.org' : 'https://trends.google.com'), purpose: `Verification source for ${meta.code}` }],
        softwares: [{ name: meta.id === 8 ? 'Google Sheets Model' : (meta.id === 12 ? 'Vercel + Supabase Free Tier' : 'Notion Validation Tracker'), category: 'Evaluation Tool', cost: '$0 Free Tier', used_for: meta.shortName }]
      }
    }, meta, fd, { methodUsed: methodTag });
  }

  function generateDeterministicResearch(meta, fd, methodTag) {
    const startup = fd.q4_company || 'Your Venture';
    const tools = meta.recommendedTools || ['Notion', 'Google Trends'];
    const urlMap = {
      'Google Trends': 'https://trends.google.com', 'DataReportal': 'https://datareportal.com',
      'Similarweb': 'https://www.similarweb.com', 'Meta Ad Library': 'https://www.facebook.com/ads/library',
      'LemonSqueezy': 'https://www.lemonsqueezy.com', 'Paddle': 'https://www.paddle.com', 'Stripe': 'https://stripe.com',
      'Vercel': 'https://vercel.com', 'Supabase': 'https://supabase.com', 'PostHog': 'https://posthog.com',
      'Canva': 'https://www.canva.com', 'Notion': 'https://www.notion.so', 'LinkedIn Sales Navigator': 'https://www.linkedin.com',
      'Apollo.io': 'https://www.apollo.io', 'Google Scholar': 'https://scholar.google.com', 'Linear': 'https://linear.app'
    };
    const primaryTool = tools[0];
    const primaryUrl = urlMap[primaryTool] || 'https://www.google.com/search?q=' + encodeURIComponent(primaryTool);
    return normalizeResearchResult({
      executive_finding: `${meta.code} structured an execution blueprint for "${startup}" on ${meta.shortName} within ${fd.q17_budget || 'stated capital'} and ${fd.q18_timeline || 'launch window'}.`,
      pakistan_specifics: 'Domestic execution: validate with 10 direct buyer conversations and secure 3 paid pilots before fixed-cost commitments.',
      global_specifics: 'International execution: target 1–2 high-WTP countries separately via localized landing pages and MoR USD billing.',
      action_steps: [`Run lean ${meta.shortName.toLowerCase()} check for "${startup}" within 7 days.`, `Instrument real conversion metrics using ${primaryTool}.`],
      key_metrics_or_numbers: meta.id === 3 ? 'Bottom-up Year-1 SOM: 30–60 paying accounts' : 'Calibrated to 30-day milestone gate',
      data_status: meta.id === 1 || meta.id === 11 ? 'FACT' : 'ESTIMATE',
      references: {
        resources: [{ title: `${meta.name} — FoundersLens Protocol`, type: 'Research Pillar', note: `Applied to ${startup}` }],
        websites: [{ name: primaryTool, url: primaryUrl, purpose: `Execution portal for ${meta.code}` }],
        softwares: tools.slice(0, 2).map(t => ({ name: t, category: meta.shortName, cost: '$0 Free / Freemium', url: urlMap[t] || '', used_for: meta.shortName }))
      }
    }, meta, fd, { methodUsed: methodTag });
  }

  function generateDeterministicAudit(fd, evalResults, methodTag) {
    const startup = fd.q4_company || 'Your Venture';
    const calibrated = evalResults.map(e => ({
      id: e.id,
      audited_score: Math.max(4, Number(e.score_1_to_10 || 7) - (e.id === 6 || e.id === 8 ? 1 : 0)),
      audit_note: e.key_finding
    }));
    return normalizeAuditResult({
      audit_confidence_score: 90,
      final_verdict: 'CONDITIONAL — VALIDATE PAID PILOTS',
      audit_executive_verdict: `${startup} targets a credible workflow inefficiency. Validate paid willingness with 3–5 founding pilots before scaling fixed overhead or secondary features.`,
      fatal_flaw_audit: { detected: false, title: 'No Structural Blocker Detected', detail: 'Keep V1 scope sharp to preserve runway and validate recurring revenue first.' },
      audited_pakistan_score: 76, audited_global_score: 79,
      calibrated_scores_15: calibrated,
      reality_check: {
        recommended_market_sequence: 'Global-Ready Lean Pilot',
        sequence_rationale: 'Prove rapid payback with accessible pilot clients, then scale into highest-WTP international markets.',
        budget_physics: `Budget (${fd.q17_budget || 'Lean'}) mandates serverless $0 free tiers and zero paid ad burn prior to organic conversion.`,
        timeline_physics: `Window (${fd.q18_timeline || '30 days'}) requires cutting secondary features and shipping one core loop.`,
        bottleneck_unblocker: `Resolve "${(fd.q15_bottleneck || 'initial traction').slice(0, 85)}" by closing 3 manual pilot agreements this week.`
      },
      corrections_log: [
        { target: 'EVAL-06', severity: 'REALITY CALIBRATION', flaw: 'Defensibility cannot score high before proprietary usage data compounds.', verified_fix: 'Calibrated defensibility down 1 point until 50+ active accounts are onboarded.' },
        { target: 'RES-06', severity: 'GAP FILLED', flaw: 'Cross-border tax & billing friction slows global SaaS launches.', verified_fix: 'Standardized Merchant-of-Record (LemonSqueezy / Paddle) for instant global USD billing.' }
      ],
      what_to_avoid: [
        'Do not over-engineer secondary features before collecting your first 5 paid commitments.',
        'Do not fund paid acquisition before proving organic outreach conversion.'
      ],
      sprint_14_days: [
        { window: 'Days 01–03', action: 'Interview 10 target decision-makers and lock 3–5 paid pilot LOIs.', output: 'Committed pilot cohort' },
        { window: 'Days 04–07', action: 'Deploy focused V1 core workflow on zero-cost serverless stack.', output: 'Live staging MVP' },
        { window: 'Days 08–11', action: 'Onboard founding pilots and instrument measurable ROI metrics.', output: 'Live usage proof' },
        { window: 'Days 12–14', action: 'Collect recurring payments and execute Go/Pivot review gate.', output: 'First validated MRR' }
      ],
      pitch_video_storyboard: [
        { timestamp: '00:00–00:15', scene_title: 'The Friction', voiceover: `${fd.q7_problem ? fd.q7_problem.slice(0, 120) : startup + ' eliminates an expensive recurring bottleneck.'}`, on_screen_visual: 'High-contrast metric card on obsidian grid', proof_point: 'High pain urgency' },
        { timestamp: '00:15–00:35', scene_title: 'The Wedge', voiceover: `${startup} delivers ${fd.q6_core_idea ? fd.q6_core_idea.slice(0, 120) : 'a sharper automated workflow.'}`, on_screen_visual: 'Clean UI product walkthrough', proof_point: '10x faster execution' },
        { timestamp: '00:35–00:55', scene_title: 'Audited Potential', voiceover: 'Validated across 32 specialist parameters with clear domestic and global expansion math.', on_screen_visual: 'Dual-market scorecard breakdown', proof_point: '32-Agent Verified' },
        { timestamp: '00:55–01:15', scene_title: 'Lean Economics', voiceover: 'Zero-waste cloud architecture paired with global Merchant-of-Record billing.', on_screen_visual: 'Unit economics & tech stack card', proof_point: 'Capital-efficient V1' },
        { timestamp: '01:15–01:30', scene_title: '14-Day Pilot', voiceover: `Join the founding pilot cohort for ${startup} today.`, on_screen_visual: 'FoundersLens verified badge + CTA', proof_point: '14-day pilot sprint' }
      ],
      references: {
        resources: [{ title: 'FoundersLens 32-Agent Red-Team Audit Protocol', type: 'Audit Standard', note: methodTag }],
        websites: [{ name: 'Google AI Studio', url: 'https://aistudio.google.com/apikey', purpose: 'Live Gemini API key' }, { name: 'Groq Console', url: 'https://console.groq.com/keys', purpose: 'Ultra-fast failover API key' }],
        softwares: [{ name: 'LemonSqueezy MoR', category: 'Global Payments', cost: '5% + $0.50/txn', used_for: 'Global USD SaaS billing' }]
      }
    }, fd, evalResults, { methodUsed: methodTag });
  }

  // ---- SINGLE SPECIALIST RE-RUN (SUPPORTS MANUAL .DOCX OVERRIDES + 5-METHOD FAILOVER) ----
  async function runSingleSpecialist(code, fd, evalResults, researchResults, onLog) {
    const apiCfg = FL_API.getSettings();
    const isDemo = apiCfg.mode === 'demo';
    const evalMeta = FL_CONFIG.EVAL_AGENTS.find(a => a.code === code);
    if (evalMeta) {
      if (isDemo) { await sleep(180); return generateDeterministicEval(evalMeta, fd, 'Simulation Mode'); }
      const p = buildSingleEvalPrompt(evalMeta, fd);
      const res = await FL_API.callLLM(p.system, p.user, { compactUserPrompt: p.compactUser, onLog });
      return normalizeEvalResult(res.parsed, evalMeta, fd, res);
    }
    const resMeta = FL_CONFIG.RESEARCH_AGENTS.find(a => a.code === code);
    if (resMeta) {
      if (isDemo) { await sleep(180); return generateDeterministicResearch(resMeta, fd, 'Simulation Mode'); }
      const evalSummary = (evalResults || []).filter(Boolean).map(e => `${e.code}: ${e.score_1_to_10}/10 — ${e.key_finding}`).join('\n');
      const p = buildSingleResearchPrompt(resMeta, fd, evalSummary);
      const res = await FL_API.callLLM(p.system, p.user, { compactUserPrompt: p.compactUser, onLog });
      return normalizeResearchResult(res.parsed, resMeta, fd, res);
    }
    if (code === 'AUDIT-01') {
      if (isDemo) { await sleep(280); return generateDeterministicAudit(fd, evalResults, 'Simulation Mode'); }
      const p = buildRedTeamAuditPrompt(fd, evalResults, researchResults);
      const res = await FL_API.callLLM(p.system, p.user, { compactUserPrompt: p.compactUser, onLog });
      return normalizeAuditResult(res.parsed, fd, evalResults, res);
    }
    throw new Error(`Unknown specialist code: ${code}`);
  }

  // ---- MASTER SELF-HEALING PIPELINE WITH SKIP-AND-DEFERRED-RETRY QUEUE ----
  async function runFullPipeline(fd, opts) {
    const mode = opts.execMode || 'individual';
    const apiCfg = FL_API.getSettings();
    const isDemo = apiCfg.mode === 'demo';
    const allowContinuity = apiCfg.continuityFallback !== false;
    const hooks = opts.hooks || {};
    const checkStop = opts.checkStop || (() => false);
    const waitIfPaused = opts.waitIfPaused || (async () => {});

    const evalResults = opts.existingEvalResults ? opts.existingEvalResults.slice() : new Array(15).fill(null);
    const researchResults = opts.existingResearchResults ? opts.existingResearchResults.slice() : new Array(16).fill(null);
    let auditResult = opts.existingAuditResult || null;

    const deferredQueue = [];
    const resilienceLog = [];
    const det = FL_API.detectProvider(apiCfg.apiKey, apiCfg.customEndpoint, apiCfg.customModel, apiCfg.manualProvider);
    const paceMs = isDemo ? 90 : (det.id === 'groq' || det.id === 'cerebras' ? 1100 : 2100);

    const recordResilience = (code, event, detail) => {
      resilienceLog.push({ time: new Date().toLocaleTimeString([], { hour12: false }), code, event, detail });
    };

    // Helper: Execute one eval agent with automatic skip-on-persistent-fault
    const executeEvalAgent = async (meta, idx, isRecoveryPass) => {
      hooks.onAgentStart && hooks.onAgentStart(meta.code, meta.name, isRecoveryPass ? `[RECOVERY] Retrying ${meta.shortName} via alternate failover path` : meta.taskNow, 'eval', idx);
      const t0 = performance.now();
      try {
        if (isDemo) {
          await sleep(paceMs);
          evalResults[idx] = generateDeterministicEval(meta, fd, 'Simulation Mode');
        } else {
          const prompt = buildSingleEvalPrompt(meta, fd);
          const res = await FL_API.callLLM(prompt.system, isRecoveryPass ? prompt.compactUser : prompt.user, {
            compactUserPrompt: prompt.compactUser,
            preferUniversal: isRecoveryPass,
            onLog: (m, lvl) => hooks.onLog && hooks.onLog(`[${meta.code}] ${m}`, lvl)
          });
          evalResults[idx] = normalizeEvalResult(res.parsed, meta, fd, Object.assign({}, res, { recoveredViaDeferred: isRecoveryPass }));
          if (isRecoveryPass || (res.methodUsed && !res.methodUsed.startsWith('Method 1'))) {
            recordResilience(meta.code, isRecoveryPass ? 'DEFERRED RECOVERED' : 'FAILOVER RECOVERED', res.methodUsed || 'Alternate method');
          }
        }
        const sec = ((performance.now() - t0) / 1000).toFixed(1);
        hooks.onAgentDone && hooks.onAgentDone(meta.code, evalResults[idx], sec, 'eval', idx);
        return true;
      } catch (err) {
        if (!isRecoveryPass) {
          deferredQueue.push({ type: 'eval', idx, meta, lastError: err.message });
          recordResilience(meta.code, 'DEFERRED TO RECOVERY QUEUE', err.message.slice(0, 110));
          hooks.onAgentDeferred && hooks.onAgentDeferred(meta.code, meta.shortName, err.message);
        }
        return false;
      }
    };

    const executeResearchAgent = async (meta, idx, evalSummary, isRecoveryPass) => {
      hooks.onAgentStart && hooks.onAgentStart(meta.code, meta.name, isRecoveryPass ? `[RECOVERY] Retrying ${meta.shortName} via alternate failover path` : meta.taskNow, 'research', idx);
      const t0 = performance.now();
      try {
        if (isDemo) {
          await sleep(paceMs);
          researchResults[idx] = generateDeterministicResearch(meta, fd, 'Simulation Mode');
        } else {
          const prompt = buildSingleResearchPrompt(meta, fd, evalSummary);
          const res = await FL_API.callLLM(prompt.system, isRecoveryPass ? prompt.compactUser : prompt.user, {
            compactUserPrompt: prompt.compactUser,
            preferUniversal: isRecoveryPass,
            onLog: (m, lvl) => hooks.onLog && hooks.onLog(`[${meta.code}] ${m}`, lvl)
          });
          researchResults[idx] = normalizeResearchResult(res.parsed, meta, fd, Object.assign({}, res, { recoveredViaDeferred: isRecoveryPass }));
          if (isRecoveryPass || (res.methodUsed && !res.methodUsed.startsWith('Method 1'))) {
            recordResilience(meta.code, isRecoveryPass ? 'DEFERRED RECOVERED' : 'FAILOVER RECOVERED', res.methodUsed || 'Alternate method');
          }
        }
        const sec = ((performance.now() - t0) / 1000).toFixed(1);
        hooks.onAgentDone && hooks.onAgentDone(meta.code, researchResults[idx], sec, 'research', idx);
        return true;
      } catch (err) {
        if (!isRecoveryPass) {
          deferredQueue.push({ type: 'research', idx, meta, lastError: err.message });
          recordResilience(meta.code, 'DEFERRED TO RECOVERY QUEUE', err.message.slice(0, 110));
          hooks.onAgentDeferred && hooks.onAgentDeferred(meta.code, meta.shortName, err.message);
        }
        return false;
      }
    };

    // ================= PASS 1A: 15 EVALUATION SPECIALISTS =================
    hooks.onPhase && hooks.onPhase('EVALUATION (PASS 1)', 'Running 15 Evaluation Specialist Agents with 5-Method Failover...');
    if (isDemo || mode === 'individual') {
      for (let i = 0; i < FL_CONFIG.EVAL_AGENTS.length; i++) {
        if (checkStop()) throw new Error('Pipeline halted by user.');
        await waitIfPaused();
        if (evalResults[i]) continue;
        await executeEvalAgent(FL_CONFIG.EVAL_AGENTS[i], i, false);
        if (!isDemo && i < FL_CONFIG.EVAL_AGENTS.length - 1) await sleep(paceMs);
      }
    } else {
      const batches = [FL_CONFIG.EVAL_AGENTS.slice(0, 8), FL_CONFIG.EVAL_AGENTS.slice(8, 15)];
      for (const batch of batches) {
        if (checkStop()) throw new Error('Pipeline halted by user.');
        await waitIfPaused();
        if (batch.every(m => evalResults[m.id - 1])) continue;
        batch.forEach(m => hooks.onAgentStart && hooks.onAgentStart(m.code, m.name, m.taskNow, 'eval', m.id - 1));
        const t0 = performance.now();
        try {
          const prompt = buildBatchEvalPrompt(batch, fd);
          const res = await FL_API.callLLM(prompt.system, prompt.user, {
            compactUserPrompt: prompt.compactUser,
            onLog: (m, lvl) => hooks.onLog && hooks.onLog(`[EVAL-BATCH] ${m}`, lvl)
          });
          const arr = Array.isArray(res.parsed?.agents) ? res.parsed.agents : [];
          const sec = ((performance.now() - t0) / 1000).toFixed(1);
          batch.forEach((m, bIdx) => {
            const found = arr.find(x => Number(x && x.id) === m.id || (x && x.code === m.code)) || arr[bIdx] || null;
            if (found) {
              evalResults[m.id - 1] = normalizeEvalResult(found, m, fd, res);
              hooks.onAgentDone && hooks.onAgentDone(m.code, evalResults[m.id - 1], sec, 'eval', m.id - 1);
            } else {
              deferredQueue.push({ type: 'eval', idx: m.id - 1, meta: m, lastError: 'Omitted from batch payload' });
              hooks.onAgentDeferred && hooks.onAgentDeferred(m.code, m.shortName, 'Queued for dedicated single-agent recovery');
            }
          });
        } catch (err) {
          batch.forEach(m => {
            deferredQueue.push({ type: 'eval', idx: m.id - 1, meta: m, lastError: err.message });
            hooks.onAgentDeferred && hooks.onAgentDeferred(m.code, m.shortName, 'Batch failed — queued for individual recovery');
          });
          recordResilience('EVAL-BATCH', 'DEFERRED TO INDIVIDUAL RECOVERY', err.message.slice(0, 110));
        }
        await sleep(1000);
      }
    }

    const buildEvalSummary = () => evalResults.filter(Boolean).map(e => `${e.code} (${e.name}): ${e.score_1_to_10}/10 — ${e.key_finding}`).join('\n');

    // ================= PASS 1B: 16 RESEARCH SPECIALISTS =================
    hooks.onPhase && hooks.onPhase('RESEARCH (PASS 1)', 'Running 16 Research Specialist Agents with 5-Method Failover...');
    if (isDemo || mode === 'individual') {
      for (let i = 0; i < FL_CONFIG.RESEARCH_AGENTS.length; i++) {
        if (checkStop()) throw new Error('Pipeline halted by user.');
        await waitIfPaused();
        if (researchResults[i]) continue;
        await executeResearchAgent(FL_CONFIG.RESEARCH_AGENTS[i], i, buildEvalSummary(), false);
        if (!isDemo && i < FL_CONFIG.RESEARCH_AGENTS.length - 1) await sleep(paceMs);
      }
    } else {
      const batches = [FL_CONFIG.RESEARCH_AGENTS.slice(0, 8), FL_CONFIG.RESEARCH_AGENTS.slice(8, 16)];
      for (const batch of batches) {
        if (checkStop()) throw new Error('Pipeline halted by user.');
        await waitIfPaused();
        if (batch.every(m => researchResults[m.id - 1])) continue;
        batch.forEach(m => hooks.onAgentStart && hooks.onAgentStart(m.code, m.name, m.taskNow, 'research', m.id - 1));
        const t0 = performance.now();
        try {
          const prompt = buildBatchResearchPrompt(batch, fd, buildEvalSummary());
          const res = await FL_API.callLLM(prompt.system, prompt.user, {
            compactUserPrompt: prompt.compactUser,
            onLog: (m, lvl) => hooks.onLog && hooks.onLog(`[RES-BATCH] ${m}`, lvl)
          });
          const arr = Array.isArray(res.parsed?.agents) ? res.parsed.agents : [];
          const sec = ((performance.now() - t0) / 1000).toFixed(1);
          batch.forEach((m, bIdx) => {
            const found = arr.find(x => Number(x && x.id) === m.id || (x && x.code === m.code)) || arr[bIdx] || null;
            if (found) {
              researchResults[m.id - 1] = normalizeResearchResult(found, m, fd, res);
              hooks.onAgentDone && hooks.onAgentDone(m.code, researchResults[m.id - 1], sec, 'research', m.id - 1);
            } else {
              deferredQueue.push({ type: 'research', idx: m.id - 1, meta: m, lastError: 'Omitted from batch payload' });
              hooks.onAgentDeferred && hooks.onAgentDeferred(m.code, m.shortName, 'Queued for dedicated single-agent recovery');
            }
          });
        } catch (err) {
          batch.forEach(m => {
            deferredQueue.push({ type: 'research', idx: m.id - 1, meta: m, lastError: err.message });
            hooks.onAgentDeferred && hooks.onAgentDeferred(m.code, m.shortName, 'Batch failed — queued for individual recovery');
          });
          recordResilience('RES-BATCH', 'DEFERRED TO INDIVIDUAL RECOVERY', err.message.slice(0, 110));
        }
        await sleep(1000);
      }
    }

    // ================= PASS 2 & PASS 3: AUTOMATIC DEFERRED RECOVERY SWEEPS =================
    if (deferredQueue.length > 0) {
      let remaining = deferredQueue.slice();
      for (let sweep = 1; sweep <= 2 && remaining.length > 0; sweep++) {
        if (checkStop()) throw new Error('Pipeline halted by user.');
        await waitIfPaused();
        hooks.onPhase && hooks.onPhase(`RECOVERY SWEEP ${sweep}/2`, `Returning to ${remaining.length} deferred agent(s) with alternate methods & fresh cooldown...`);
        hooks.onLog && hooks.onLog(`[RECOVERY SWEEP ${sweep}] Cooling 4.5s before retrying ${remaining.map(x => x.meta.code).join(', ')}...`, 'warn');
        await sleep(4500);

        const stillFailed = [];
        for (const item of remaining) {
          if (checkStop()) throw new Error('Pipeline halted by user.');
          await waitIfPaused();
          const ok = item.type === 'eval'
            ? await executeEvalAgent(item.meta, item.idx, true)
            : await executeResearchAgent(item.meta, item.idx, buildEvalSummary(), true);
          if (!ok) stillFailed.push(item);
          await sleep(1800);
        }
        remaining = stillFailed;
      }

      // Final Continuity Guarantee (Zero-Drop Trust Chain)
      if (remaining.length > 0) {
        if (!allowContinuity) {
          throw new Error(`${remaining.length} agent(s) could not reach the API after 2 recovery sweeps (${remaining.map(x => x.meta.code).join(', ')}).`);
        }
        hooks.onLog && hooks.onLog(`[CONTINUITY GUARD] Applying deterministic continuity synthesis for ${remaining.length} unreachable agent(s) so your audit completes cleanly.`, 'warn');
        for (const item of remaining) {
          if (item.type === 'eval') {
            evalResults[item.idx] = generateDeterministicEval(item.meta, fd, 'Continuity Fallback (Retry Live Anytime)');
            hooks.onAgentDone && hooks.onAgentDone(item.meta.code, evalResults[item.idx], '0.1', 'eval', item.idx);
          } else {
            researchResults[item.idx] = generateDeterministicResearch(item.meta, fd, 'Continuity Fallback (Retry Live Anytime)');
            hooks.onAgentDone && hooks.onAgentDone(item.meta.code, researchResults[item.idx], '0.1', 'research', item.idx);
          }
          recordResilience(item.meta.code, 'CONTINUITY FALLBACK', 'Live API unreachable after 5 methods + 2 recovery sweeps; deterministic synthesis applied');
        }
      }
    }

    // ================= PASS 4: RED-TEAM AUDITOR AGENT (AUDIT-01) =================
    hooks.onPhase && hooks.onPhase('RED-TEAM AUDIT', 'AUDIT-01 cross-examining all 31 specialist outputs...');
    if (!auditResult) {
      if (checkStop()) throw new Error('Pipeline halted by user.');
      await waitIfPaused();
      hooks.onAgentStart && hooks.onAgentStart('AUDIT-01', FL_CONFIG.AUDITOR_AGENT.name, FL_CONFIG.AUDITOR_AGENT.taskNow, 'audit', 0);
      const t0 = performance.now();
      if (isDemo) {
        await sleep(320);
        auditResult = generateDeterministicAudit(fd, evalResults, 'Simulation Mode');
      } else {
        try {
          const prompt = buildRedTeamAuditPrompt(fd, evalResults, researchResults);
          const res = await FL_API.callLLM(prompt.system, prompt.user, {
            compactUserPrompt: prompt.compactUser,
            onLog: (m, lvl) => hooks.onLog && hooks.onLog(`[AUDIT-01] ${m}`, lvl)
          });
          auditResult = normalizeAuditResult(res.parsed, fd, evalResults, res);
        } catch (auditErr) {
          recordResilience('AUDIT-01', 'AUDIT RECOVERY FALLBACK', auditErr.message.slice(0, 110));
          hooks.onLog && hooks.onLog(`[AUDIT-01] Live audit failed after 5 methods; applying calibrated continuity synthesis.`, 'warn');
          auditResult = generateDeterministicAudit(fd, evalResults, 'Continuity Fallback (Retry Live Anytime)');
        }
      }
      const sec = ((performance.now() - t0) / 1000).toFixed(1);
      hooks.onAgentDone && hooks.onAgentDone('AUDIT-01', auditResult, sec, 'audit', 0);
    }

    const calMap = new Map();
    (auditResult.calibrated_scores_15 || []).forEach(c => { if (c && c.id != null) calMap.set(Number(c.id), c); });
    const mergedEval = evalResults.map(e => {
      const cal = calMap.get(Number(e.id));
      const auditedScore = cal ? clampNum(cal.audited_score, 1, 10, e.score_1_to_10) : e.score_1_to_10;
      return Object.assign({}, e, {
        initial_score: Number(e.score_1_to_10 || 0),
        audited_score: auditedScore,
        audit_note: (cal && asText(cal.audit_note, '')) || e.key_finding
      });
    });

    const referencesDirectory = collectAllReferences(mergedEval, researchResults, auditResult);

    const currentUser = (window.FL_AUTH && FL_AUTH.getSession()) || null;
    if (window.FL_API && FL_API.pushTelemetry) {
      FL_API.pushTelemetry({
        level: 'success',
        provider: isDemo ? 'Simulation Mode' : (det.label || 'Managed API'),
        event: 'AUDIT_COMPLETED',
        detail: `${fd.q4_company || 'Venture'} by ${currentUser ? currentUser.email : 'guest'} (${resilienceLog.length} recoveries)`
      });
    }

    return {
      id: 'rep_' + Date.now(),
      createdAt: new Date().toISOString(),
      userId: currentUser ? currentUser.id : 'guest',
      userEmail: currentUser ? currentUser.email : (fd.q3_email || 'guest'),
      userName: currentUser ? currentUser.name : (fd.q1_name || 'Founder'),
      isDemoRun: isDemo,
      execMode: mode,
      formData: fd,
      evalAgents: mergedEval,
      researchAgents: researchResults,
      audit: auditResult,
      resilienceLog,
      referencesDirectory
    };
  }

  return {
    getAllOverrides,
    getOverride,
    saveOverride,
    clearOverride,
    getDefaultTrainingPreview,
    computeWeightedScore,
    collectAllReferences,
    runSingleSpecialist,
    runFullPipeline
  };
})();
