# AGENTS.md — Aurva Development Instructions

Aurva is a minimalist personal AI memory assistant.

## Product identity

Aurva records conversations and meetings, transcribes them after recording ends, sends the transcript to an LLM for synthesis, and turns real-life speech into searchable memory, tasks, reminders, meeting notes, people profiles, project history, and calendar actions.

## Core product flow

1. User records audio.
2. Audio is saved safely.
3. User stops recording.
4. User clicks **Transcribe meeting**.
5. Transcript is generated with timestamps and speaker labels.
6. Transcript is sent to an LLM.
7. LLM returns summary, bullet points, tasks, people updates, and memory updates.
8. User confirms actions before Calendar/Tasks/Docs are changed.
9. Data is saved into LLM Wiki and shown in History, People, Projects, and Search.

## Design rules

- Minimalist UI: white background, black text, system fonts.
- No gradients or decorative colors.
- Functional colors only for danger/success/warnings.
- Keep onboarding simple.
- Do not force custom wake voice during onboarding.

## Architecture rules

- Use React Native + Expo + TypeScript.
- UI components must not call APIs directly.
- API/device calls go through `services/`.
- Shared state goes through stores/hooks.
- Define TypeScript interfaces for all core data.
- Start with mock data.
- Add real APIs only after Phase 1 works.

## Meeting Mode rules

No live transcript by default.

Correct flow:
Record meeting → pause/resume → stop/end → Transcribe meeting → timestamped transcript → Synthesize with LLM → summary/bullets/tasks/wiki updates.

## Home mic rules

Home chat input:
Tap mic → waveform → cancel/tick → tick converts speech to text → user reviews/edits text → user presses send → LLM analyzes.

## People rules

People tab includes:
- Known people
- Unidentified voices
- Voice sample playback UI
- Name/relationship/context fields
- Link unknown voice to person
- Person profile shows all conversations with that person
- Clicking a conversation opens conversation detail

## History rules

History shows:
Date strip → selected date → recordings by time/duration → click recording → conversation detail.

## Settings rules

Settings must include:
Account, User Profile as separate page/modal, Connected Services, Assistant, Optional Voice Agent, Preferences, Feedback & Accessibility, Privacy & Security, Memory, About, Log Out.

User Profile must not be a long form on main Settings. It opens separately and has a Save button.

## Privacy rules

- Calendar/tasks/actions require confirmation.
- Unknown speakers must be reviewable.
- User can delete conversations and memory.
- User can mark conversations private.
- Do not save sensitive conversations automatically without user control.
