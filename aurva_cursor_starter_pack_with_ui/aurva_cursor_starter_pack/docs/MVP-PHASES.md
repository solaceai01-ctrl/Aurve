# Aurva MVP Phases

## Phase 1 — UI and local mock workflows

Build:
- Expo app structure
- Navigation
- Home
- Meeting Mode
- History
- People
- Tasks
- Reminders
- Dashboard
- Projects
- Settings
- Mock data
- No real APIs

Acceptance criteria:
- App starts.
- User can navigate all screens.
- Home mic mock workflow works.
- Meeting mock flow works: record → stop → transcribe → synthesize.
- History date timeline opens conversation detail.
- People tab shows known people and unidentified voices.
- Settings has full professional sections and separate Profile page.

## Phase 2 — Real local audio

Build:
- Meeting recording
- Pause/resume
- Stop/end
- Save audio locally
- Show saved recording in History
- Playback audio in conversation detail

## Phase 3 — Transcription

Build:
- Upload audio to backend
- Transcribe audio
- Return transcript with timestamps
- Store transcript
- Show transcript in conversation detail

## Phase 4 — LLM synthesis

Build:
- Send transcript to LLM
- Return structured JSON
- Show summary, bullets, tasks, people updates, wiki update plan
- Require confirmation before actions

## Phase 5 — LLM Wiki and Google Drive

Build:
- /Aurva Wiki/ folder
- Markdown wiki pages
- Meeting pages
- People pages
- Topic pages
- Task pages
- log.md

## Phase 6 — Google productivity integrations

Build:
- Calendar create/read
- Tasks create/read
- Docs export
- Drive sync
- Gmail later

## Phase 7 — Voice agent

Build:
- Optional custom wake voice
- Voice sample enrollment
- Test wake voice
- Locked-screen spoken reply later
- Screen-open silent reply setting
