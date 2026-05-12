# Cursor Plan Mode Prompt — Start Here

Paste this into Cursor Agent in Plan Mode.

---

You are working on Aurva, a minimalist personal AI memory assistant.

Before writing any code, read these files:

- `AGENTS.md`
- `docs/PROJECT-BRIEF.md`
- `docs/ARCHITECTURE.md`
- `docs/MVP-PHASES.md`
- `docs/DATA-MODEL.md`
- `docs/LLM-WIKI-SPEC.md`
- `docs/API-KEYS-AND-ENV.md`

Your job right now is to create a detailed implementation plan for **Phase 1 only**.

Do not implement real APIs yet.
Do not add real Google, Gemini, STT, Drive, Calendar, Tasks, or Docs integrations.
Do not add secrets.
Do not build everything at once.

Phase 1 must build the app shell and mock workflows:

1. React Native + Expo + TypeScript project structure.
2. Navigation shell.
3. Home screen with ChatGPT-like mic mock workflow:
   - tap mic
   - waveform appears
   - cancel/tick buttons
   - tick converts mock speech to editable text
   - user presses send
   - mock LLM response appears
4. Meeting Mode:
   - record meeting
   - pause/resume
   - stop/end
   - after stop show Transcribe meeting
   - after transcribe show timestamped transcript
   - after transcript show Synthesize with LLM
   - after synthesis show summary, bullet points, tasks, and wiki update plan
5. History:
   - date strip
   - selected day timeline
   - recordings by time/duration
   - tap recording opens conversation detail
6. People:
   - known people
   - unidentified voices
   - tap unknown voice
   - play sample mock UI
   - enter name, relationship, context
   - save person and link voice
   - person profile shows all related conversations
   - tap conversation opens detail
7. Settings:
   - full professional sections
   - Account
   - separate User Profile page/modal with Save button
   - Connected Services
   - Assistant
   - Optional Voice Agent
   - Preferences
   - Feedback & Accessibility
   - Privacy & Security
   - Memory
   - About
   - Log Out
8. Mock stores and mock data.
9. Placeholder service layer with typed function signatures and TODOs.

Output a plan with:

- project structure
- packages to install
- screens to create
- components to create
- stores to create
- services to create
- types/interfaces
- step-by-step implementation sequence
- test/verification checklist
- risks and what NOT to do

Stop after the plan. Do not code until I approve the plan.
