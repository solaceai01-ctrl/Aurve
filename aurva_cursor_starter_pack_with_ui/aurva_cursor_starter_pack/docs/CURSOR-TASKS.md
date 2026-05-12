# Cursor Task Prompts

Use these one at a time after Cursor gives a plan.

## Task 1 — Project structure

```text
Implement Phase 1 Task 1 only.

Create the project folder structure, TypeScript interfaces, mock data, placeholder services, and navigation shell.

Do not implement real APIs.
Do not implement recording yet.
Use clean modular files.
```

## Task 2 — Home mic mock workflow

```text
Implement Home screen mock mic workflow only.

Requirements:
- tap mic
- waveform recording state
- cancel button
- tick button
- tick converts mock speech into editable text
- send button sends text to mock LLM response
- keep UI minimalist
```

## Task 3 — Meeting Mode mock workflow

```text
Implement Meeting Mode mock workflow only.

Requirements:
- Record meeting
- Pause/resume
- Stop/end
- After stop: Transcribe meeting button
- After transcription: timestamped transcript with speaker labels
- After transcript: Synthesize with LLM button
- After synthesis: summary, bullet points, action items, wiki update plan
- No live transcript by default
```

## Task 4 — History timeline

```text
Implement History timeline only.

Requirements:
- date strip
- selected day recordings
- timeline by start time and duration
- tap recording opens conversation detail
- conversation detail shows audio player mock, transcript, notes, actions
```

## Task 5 — People and unidentified voices

```text
Implement People workflow only.

Requirements:
- known people list
- unidentified voices section
- tap unknown voice
- play voice sample mock UI
- enter name, relationship, context
- save person and remove from unidentified list
- person profile shows all conversations
- click conversation opens detail
```

## Task 6 — Settings

```text
Implement full Settings screen only.

Sections:
- Account
- User Profile as separate modal/page
- Connected Services
- Assistant
- Optional Voice Agent
- Preferences
- Feedback & Accessibility
- Privacy & Security
- Memory
- About
- Log Out

User Profile must not be a big form on main Settings. It must open separately and have Save button.
```

## Task 7 — Service placeholders

```text
Create service placeholders only.

Files:
- audioService.ts
- transcriptionService.ts
- llmService.ts
- wikiService.ts
- googleDriveService.ts
- googleDocsService.ts
- calendarService.ts
- tasksService.ts
- peopleService.ts
- settingsService.ts

Each service must export typed async functions with TODO comments and mock returns.
```
