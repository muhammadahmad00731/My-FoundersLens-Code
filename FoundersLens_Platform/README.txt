FOUNDERSLENS v5.0 — ROLE-GATED MULTI-AGENT VENTURE INTELLIGENCE PLATFORM
========================================================================

1. QUICK START:
   - Modular Website: Unzip this folder and open `index.html` in any modern browser.
   - Single-File Portable App: Open `FoundersLens_Standalone.html` directly (all fonts,
     styles, logos, and scripts embedded).

2. DEFAULT DEMO ACCOUNTS (ROLE-BASED ACCESS CONTROL):
   - ADMIN CONTROL PANEL (Full API Gateway, 32 .docx Studio, User Credits, Telemetry):
       Email:    admin@founderslens.app
       Password: Admin@FL2026

   - USER PANEL (Founder Dashboard, Brief, Clean Live Progress, 4-Sheet Reports, Credits):
       Email:    founder@founderslens.app
       Password: Founder@2026

   You can also register unlimited new Founder accounts via the Sign Up tab (each new
   account automatically receives 3 free audit credits) or provision accounts in Admin -> Users.

3. v5.0 ZERO-ERROR UNIVERSAL AI API GATEWAY (ADMIN PANEL -> 02 API GATEWAY):
   - Native 2026 prefix classification:
       * AIza* & AQ.*  -> Google Gemini (probes AI Studio first, auto-fails over to
                          Vertex AI Express on 401/403, plus live /v1beta/models discovery)
       * gsk_*         -> Groq Cloud LPU (llama-3.3-70b-versatile + live /v1/models discovery)
       * sk-or-*       -> OpenRouter Universal Gateway
       * sk-ant-*      -> Anthropic Claude
       * sk-* / sk-proj-* -> OpenAI / DeepSeek with automatic cross-probe
       * xai-*, csk-*, pplx-*, hf_*, fw_*, tgp_v1_* -> Direct routing
       * Unknown prefix -> Smart Multi-Provider Auto-Probe (never blindly routes to Mistral)
   - Supports Primary Key + Backup Failover Key (Method 5) + 1-Click Key Swap.

4. MANUAL AGENT TRAINING CONTROL (32 SEPARATE AGENT FOLDERS + WORD .DOCX):
   - Located in `agents/` (15 Evaluation + 16 Research + 1 Red-Team Auditor).
   - Edit Section 7 of any `_Training.docx` in Microsoft Word and upload in:
     Admin Panel -> 03 Agent Studio (.docx) -> Upload .docx Training.
