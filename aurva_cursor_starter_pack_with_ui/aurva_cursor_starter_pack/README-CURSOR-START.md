# Aurva Cursor Starter Pack

This folder gives Cursor enough context to plan and build Aurva step by step.

## How to use

1. Create a fresh Expo app:
```bash
npx create-expo-app@latest aurva-app
cd aurva-app
```

2. Copy this package into the project root:
```text
AGENTS.md
.cursor/rules/*
docs/*
```

3. Open the project in Cursor.

4. Open Cursor Agent, switch to **Plan Mode**, and paste:
```text
docs/CURSOR-PLAN-MODE-PROMPT.md
```

5. Ask Cursor to create a plan only. Do not let it code until you approve the plan.

## Main rule

Do not ask Cursor to build the full app at once.

First milestone:
Home mock mic workflow + Meeting record/stop/transcribe/synthesize mock workflow + History timeline + People/unidentified voices + full Settings with separate Profile editor.
