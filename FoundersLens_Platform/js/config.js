window.FL_CONFIG = {
  STORAGE_KEYS: {
    DRAFT: 'founders_lens_v5_draft',
    API: 'founders_lens_v5_api',
    REPORTS: 'founders_lens_v5_reports',
    OVERRIDES: 'founders_lens_v5_agent_overrides',
    COUNTDOWN: 'founders_lens_v5_countdown_target',
    USERS: 'founders_lens_v5_users',
    SESSION: 'founders_lens_v5_session',
    TELEMETRY: 'founders_lens_v5_telemetry'
  },

  PLANS: {
    starter: { id: 'starter', name: 'Starter Trial', price: '$0', credits: 3, badge: 'TRIAL' },
    pro: { id: 'pro', name: 'Founder Pro', price: '$19/audit', credits: 15, badge: 'POPULAR' },
    accelerator: { id: 'accelerator', name: 'Accelerator Studio', price: '$79/mo', credits: 999, badge: 'UNLIMITED' }
  },

  EVAL_AGENTS: [
    {
      id: 1, code: 'EVAL-01', weight: 12,
      folder: 'agents/01_Evaluation_Agents/EVAL-01_Problem_Solution_Fit',
      docxFile: 'EVAL-01_Problem_Solution_Fit_Training.docx',
      name: 'Problem–Solution Fit & Pain-Point Severity',
      shortName: 'Problem–Solution Fit',
      taskNow: 'Measuring pain frequency, urgency, and financial cost of inaction across target markets',
      defaultRefs: ['Founder Intake Scope (Q6–Q9)', 'Customer Pain Discovery Benchmarks']
    },
    {
      id: 2, code: 'EVAL-02', weight: 10,
      folder: 'agents/01_Evaluation_Agents/EVAL-02_Market_Size_Growth',
      docxFile: 'EVAL-02_Market_Size_Growth_Training.docx',
      name: 'Market Size, Growth & Opportunity',
      shortName: 'Market Size & Growth',
      taskNow: 'Modeling bottom-up TAM, SAM, and realistic Year-1 SOM across domestic and global corridors',
      defaultRefs: ['World Bank Open Data', 'DataReportal Digital Reports', 'Statista Market Insights']
    },
    {
      id: 3, code: 'EVAL-03', weight: 10,
      folder: 'agents/01_Evaluation_Agents/EVAL-03_Customer_Demand_WTP',
      docxFile: 'EVAL-03_Customer_Demand_WTP_Training.docx',
      name: 'Customer Demand & Willingness to Pay',
      shortName: 'Demand & WTP',
      taskNow: 'Separating verified commercial proof (pilots, LOIs, revenue) from unvalidated assumptions',
      defaultRefs: ['Validation Evidence Log (Q12–Q13)', 'Domestic vs Global SaaS WTP Benchmarks']
    },
    {
      id: 4, code: 'EVAL-04', weight: 8,
      folder: 'agents/01_Evaluation_Agents/EVAL-04_Value_Proposition_PMF',
      docxFile: 'EVAL-04_Value_Proposition_PMF_Training.docx',
      name: 'Product–Market Fit & Value Proposition',
      shortName: 'Value Proposition',
      taskNow: 'Testing measurable ROI, switching friction, and repeat-retention dynamics',
      defaultRefs: ['Value Proposition Canvas', 'Product Vision Spec (Q11)']
    },
    {
      id: 5, code: 'EVAL-05', weight: 7,
      folder: 'agents/01_Evaluation_Agents/EVAL-05_Competitive_Landscape',
      docxFile: 'EVAL-05_Competitive_Landscape_Training.docx',
      name: 'Competitive Landscape & Differentiation',
      shortName: 'Competition',
      taskNow: 'Auditing funded incumbents, indirect substitutes, and informal manual workarounds',
      defaultRefs: ['G2 / Capterra / Product Hunt', 'Public Competitor Benchmarks']
    },
    {
      id: 6, code: 'EVAL-06', weight: 7,
      folder: 'agents/01_Evaluation_Agents/EVAL-06_Defensibility_Moat',
      docxFile: 'EVAL-06_Defensibility_Moat_Training.docx',
      name: 'Competitive Advantage & Defensibility',
      shortName: 'Defensibility & Moat',
      taskNow: 'Evaluating durable moats: switching costs, proprietary data, network effects, and IP',
      defaultRefs: ['7 Powers Defensibility Framework', 'Technical Architecture Review']
    },
    {
      id: 7, code: 'EVAL-07', weight: 8,
      folder: 'agents/01_Evaluation_Agents/EVAL-07_Business_Model_Revenue',
      docxFile: 'EVAL-07_Business_Model_Revenue_Training.docx',
      name: 'Business Model & Revenue Sustainability',
      shortName: 'Business Model',
      taskNow: 'Auditing payer clarity, recurring pricing structure, billing rails, and margin stability',
      defaultRefs: ['SaaS & Marketplace Pricing Benchmarks', 'Merchant-of-Record & Local Gateway Docs']
    },
    {
      id: 8, code: 'EVAL-08', weight: 10,
      folder: 'agents/01_Evaluation_Agents/EVAL-08_Financial_Unit_Economics',
      docxFile: 'EVAL-08_Financial_Unit_Economics_Training.docx',
      name: 'Financial Viability & Unit Economics',
      shortName: 'Unit Economics',
      taskNow: 'Stress-testing gross margins, CAC/LTV ratio, burn rate, break-even, and budget physics',
      defaultRefs: ['Founder Capital Constraint (Q17)', 'Cloud & Inference Cost Benchmarks']
    },
    {
      id: 9, code: 'EVAL-09', weight: 7,
      folder: 'agents/01_Evaluation_Agents/EVAL-09_Scalability_Growth',
      docxFile: 'EVAL-09_Scalability_Growth_Training.docx',
      name: 'Scalability & Growth Potential',
      shortName: 'Scalability',
      taskNow: 'Evaluating operational leverage and cross-border scaling without linear cost drag',
      defaultRefs: ['Cloud Scaling Benchmarks', 'Unit Leverage Models']
    },
    {
      id: 10, code: 'EVAL-10', weight: 5,
      folder: 'agents/01_Evaluation_Agents/EVAL-10_GTM_Customer_Acquisition',
      docxFile: 'EVAL-10_GTM_Customer_Acquisition_Training.docx',
      name: 'Go-to-Market Strategy & Customer Acquisition',
      shortName: 'GTM & Acquisition',
      taskNow: 'Auditing outbound/PLG channels, sales cycles, and realistic path to first 10 clients',
      defaultRefs: ['B2B Outbound & PLG Benchmarks', 'Meta Ad Library / LinkedIn']
    },
    {
      id: 11, code: 'EVAL-11', weight: 5,
      folder: 'agents/01_Evaluation_Agents/EVAL-11_Founding_Team_Execution',
      docxFile: 'EVAL-11_Founding_Team_Execution_Training.docx',
      name: 'Founding Team, Execution Capability & Leadership',
      shortName: 'Team & Execution',
      taskNow: 'Assessing founder–market fit, technical vs commercial balance, and execution bandwidth',
      defaultRefs: ['Team & Bottleneck Profile (Q15–Q16)', 'Early-Stage Execution Benchmarks']
    },
    {
      id: 12, code: 'EVAL-12', weight: 3,
      folder: 'agents/01_Evaluation_Agents/EVAL-12_Operational_Tech_Feasibility',
      docxFile: 'EVAL-12_Operational_Tech_Feasibility_Training.docx',
      name: 'Operational & Technical Feasibility',
      shortName: 'Tech Feasibility',
      taskNow: 'Verifying V1 buildability, cloud hosting economics, and operational reliability',
      defaultRefs: ['Vercel / Supabase / Cloudflare Docs', 'Public API SLA Benchmarks']
    },
    {
      id: 13, code: 'EVAL-13', weight: 2,
      folder: 'agents/01_Evaluation_Agents/EVAL-13_Market_Timing_Trends',
      docxFile: 'EVAL-13_Market_Timing_Trends_Training.docx',
      name: 'Market Timing & Industry Trends',
      shortName: 'Market Timing',
      taskNow: 'Checking 2026 adoption curves, macro tailwinds, and category inflection timing',
      defaultRefs: ['Google Trends (trends.google.com)', 'Industry Adoption Reports']
    },
    {
      id: 14, code: 'EVAL-14', weight: 3,
      folder: 'agents/01_Evaluation_Agents/EVAL-14_Legal_Regulatory_Compliance',
      docxFile: 'EVAL-14_Legal_Regulatory_Compliance_Training.docx',
      name: 'Legal, Regulatory & Compliance Risk',
      shortName: 'Legal & Compliance',
      taskNow: 'Reviewing entity setup, tax/export compliance, IP protection, and GDPR/PDPL privacy laws',
      defaultRefs: ['Regulatory Portals (SECP/FBR/PSEB)', 'GDPR & Global Privacy Guidelines']
    },
    {
      id: 15, code: 'EVAL-15', weight: 3,
      folder: 'agents/01_Evaluation_Agents/EVAL-15_Risk_Resilience',
      docxFile: 'EVAL-15_Risk_Resilience_Training.docx',
      name: 'Risk, Resilience & Long-Term Sustainability',
      shortName: 'Risk & Resilience',
      taskNow: 'Mapping platform lock-in, FX/macro shocks, churn exposure, and survival gates',
      defaultRefs: ['CB Insights Startup Post-Mortem Taxonomy', 'Macro Risk Frameworks']
    }
  ],

  RESEARCH_AGENTS: [
    {
      id: 1, code: 'RES-01',
      folder: 'agents/02_Research_Agents/RES-01_Problem_Alternatives',
      docxFile: 'RES-01_Problem_Alternatives_Training.docx',
      name: 'Problem Analysis, Existing Solutions & Alternatives',
      shortName: 'Problem & Alternatives',
      taskNow: 'Mapping current manual workarounds, paid tools, and customer switching triggers',
      recommendedTools: ['Google Trends', 'Reddit / Communities', 'Typeform']
    },
    {
      id: 2, code: 'RES-02',
      folder: 'agents/02_Research_Agents/RES-02_Customer_ICP_Validation',
      docxFile: 'RES-02_Customer_ICP_Validation_Training.docx',
      name: 'Customer Research, ICP & Demand Validation',
      shortName: 'Customer & ICP',
      taskNow: 'Defining Ideal Customer Profile, buyer objections, WTP tiers, and paid validation tests',
      recommendedTools: ['LinkedIn Sales Navigator', 'Tally.so', 'WhatsApp Business']
    },
    {
      id: 3, code: 'RES-03',
      folder: 'agents/02_Research_Agents/RES-03_Market_Sizing_Geo',
      docxFile: 'RES-03_Market_Sizing_Geo_Training.docx',
      name: 'Market Size (TAM/SAM/SOM) & Geographic Expansion',
      shortName: 'Market Sizing & Geo',
      taskNow: 'Calculating bottom-up TAM/SAM/SOM and ranking target launch geographies',
      recommendedTools: ['DataReportal', 'Statista', 'World Bank Open Data']
    },
    {
      id: 4, code: 'RES-04',
      folder: 'agents/02_Research_Agents/RES-04_Competitor_Intelligence',
      docxFile: 'RES-04_Competitor_Intelligence_Training.docx',
      name: 'Competitor Intelligence & Digital Footprint',
      shortName: 'Competitor Intel',
      taskNow: 'Benchmarking direct/indirect competitors, pricing tiers, reviews, and weak spots',
      recommendedTools: ['Similarweb', 'G2 / Capterra', 'Meta Ad Library', 'Product Hunt']
    },
    {
      id: 5, code: 'RES-05',
      folder: 'agents/02_Research_Agents/RES-05_Positioning_Differentiation',
      docxFile: 'RES-05_Positioning_Differentiation_Training.docx',
      name: 'Competitive Positioning & Differentiation',
      shortName: 'Positioning & Wedge',
      taskNow: 'Crafting sharp category positioning, unfair wedge, and defensible niche framing',
      recommendedTools: ['Notion', 'Figma / FigJam']
    },
    {
      id: 6, code: 'RES-06',
      folder: 'agents/02_Research_Agents/RES-06_Business_Model_Payments',
      docxFile: 'RES-06_Business_Model_Payments_Training.docx',
      name: 'Business Model, Pricing & Payment Rails',
      shortName: 'Pricing & Payments',
      taskNow: 'Designing margin-safe pricing tiers plus domestic and global Merchant-of-Record rails',
      recommendedTools: ['LemonSqueezy', 'Paddle', 'Stripe', 'PayFast / Local Rails']
    },
    {
      id: 7, code: 'RES-07',
      folder: 'agents/02_Research_Agents/RES-07_Customer_Acquisition_Sales',
      docxFile: 'RES-07_Customer_Acquisition_Sales_Training.docx',
      name: 'Customer Acquisition, Sales & Client Generation',
      shortName: 'Client Acquisition',
      taskNow: 'Mapping exact first-10-clients outreach workflow, scripts, and partner channels',
      recommendedTools: ['Apollo.io', 'LinkedIn', 'Loom', 'HubSpot Free CRM']
    },
    {
      id: 8, code: 'RES-08',
      folder: 'agents/02_Research_Agents/RES-08_Marketing_Brand_Funnel',
      docxFile: 'RES-08_Marketing_Brand_Funnel_Training.docx',
      name: 'Marketing Strategy, Branding & Funnel',
      shortName: 'Marketing & Funnel',
      taskNow: 'Building high-ROI content engine, landing conversion hook, and retention KPIs',
      recommendedTools: ['Canva', 'Google Search Console', 'PostHog', 'Brevo']
    },
    {
      id: 9, code: 'RES-09',
      folder: 'agents/02_Research_Agents/RES-09_Evidence_Source_Register',
      docxFile: 'RES-09_Evidence_Source_Register_Training.docx',
      name: 'Internet Research & Evidence Verification Register',
      shortName: 'Evidence & Sources',
      taskNow: 'Compiling traceable register separating facts, estimates, and assumptions',
      recommendedTools: ['Google Scholar', 'Official Regulatory Portals', 'Perplexity']
    },
    {
      id: 10, code: 'RES-10',
      folder: 'agents/02_Research_Agents/RES-10_Primary_Fieldwork',
      docxFile: 'RES-10_Primary_Fieldwork_Training.docx',
      name: 'Physical, On-Site & Primary Research Assessment',
      shortName: 'Primary Fieldwork',
      taskNow: 'Assessing required customer interviews, site shadowing, and pre-build field trials',
      recommendedTools: ['Google Forms', 'Field Interview Checklist']
    },
    {
      id: 11, code: 'RES-11',
      folder: 'agents/02_Research_Agents/RES-11_MVP_Tech_Stack',
      docxFile: 'RES-11_MVP_Tech_Stack_Training.docx',
      name: 'MVP Specification & Low-Cost Tech Stack',
      shortName: 'MVP & Tech Stack',
      taskNow: 'Defining strict V1 must-haves, ruthless V1 cuts, and $0/low-cost cloud stack',
      recommendedTools: ['Vercel', 'Supabase', 'Cloudflare Pages', 'GitHub Actions', 'Next.js / FastAPI']
    },
    {
      id: 12, code: 'RES-12',
      folder: 'agents/02_Research_Agents/RES-12_Financial_Feasibility',
      docxFile: 'RES-12_Financial_Feasibility_Training.docx',
      name: 'Financial Feasibility, Unit Economics & Funding',
      shortName: 'Financial Scenarios',
      taskNow: 'Modeling conservative, base, and optimistic scenarios plus non-dilutive funding options',
      recommendedTools: ['Google Sheets Financial Model', 'Wave / Zoho Books', 'Startup Grants Directory']
    },
    {
      id: 13, code: 'RES-13',
      folder: 'agents/02_Research_Agents/RES-13_Legal_Tax_IP',
      docxFile: 'RES-13_Legal_Tax_IP_Training.docx',
      name: 'Legal, Regulatory, Tax & IP Compliance',
      shortName: 'Legal, Tax & IP',
      taskNow: 'Auditing incorporation, tax/export status, trademark filing, and data privacy laws',
      recommendedTools: ['SECP / Local Registry', 'Tax Portal', 'GDPR / PDPL Checklist', 'IPO / USPTO']
    },
    {
      id: 14, code: 'RES-14',
      folder: 'agents/02_Research_Agents/RES-14_Operations_Partnerships',
      docxFile: 'RES-14_Operations_Partnerships_Training.docx',
      name: 'Operational Feasibility, Partnerships & Distribution',
      shortName: 'Ops & Partnerships',
      taskNow: 'Mapping delivery workflows, channel partners, suppliers, and automation loops',
      recommendedTools: ['Linear', 'Slack', 'n8n / Zapier']
    },
    {
      id: 15, code: 'RES-15',
      folder: 'agents/02_Research_Agents/RES-15_Risk_Register_Contingencies',
      docxFile: 'RES-15_Risk_Register_Contingencies_Training.docx',
      name: 'Risk Register, Failure Scenarios & Contingencies',
      shortName: 'Risk & Contingencies',
      taskNow: 'Identifying top failure modes, early warning triggers, and objective go/no-go gates',
      recommendedTools: ['Risk Matrix Framework', 'Sentry', 'UptimeRobot']
    },
    {
      id: 16, code: 'RES-16',
      folder: 'agents/02_Research_Agents/RES-16_Execution_Roadmap_KPI',
      docxFile: 'RES-16_Execution_Roadmap_KPI_Training.docx',
      name: '30/60/90-Day Execution Roadmap & KPI Dashboard',
      shortName: '30/60/90 Roadmap',
      taskNow: 'Converting all research into prioritized 30/60/90-day milestones and KPI dashboards',
      recommendedTools: ['Notion Roadmap', 'Google Analytics 4', 'PostHog']
    }
  ],

  AUDITOR_AGENT: {
    id: 0, code: 'AUDIT-01',
    folder: 'agents/03_Auditor_Agent/AUDIT-01_Red_Team_Auditor',
    docxFile: 'AUDIT-01_Red_Team_Auditor_Training.docx',
    name: 'Red-Team Auditor & Executive Synthesis Director',
    shortName: 'Red-Team Auditor',
    taskNow: 'Cross-examining all 31 specialist outputs for blind spots, fatal flaws, and calibration'
  },

  PLATFORM_STACK: [
    { name: 'Google AI Studio (Gemini)', category: 'Primary / Free Inference', url: 'https://aistudio.google.com/apikey', cost: '$0 Free Tier' },
    { name: 'Groq Cloud (Llama 3.3 70B)', category: 'Ultra-Fast Failover API', url: 'https://console.groq.com/keys', cost: '$0 Free Tier' },
    { name: 'OpenRouter Universal Gateway', category: 'Multi-Model Router', url: 'https://openrouter.ai/keys', cost: 'Free & Pay-as-you-go' },
    { name: 'Tailwind CSS', category: 'Design System', url: 'https://tailwindcss.com', cost: 'Open Source ($0)' },
    { name: 'FH Lecturis Typography', category: 'Brand Typeface', url: 'https://befonts.com', cost: 'Embedded Locally' },
    { name: 'FoundersLens 5-Layer Resilience Engine', category: 'Multi-Method Failover', url: '#how', cost: 'Built-in Standard' }
  ]
};
