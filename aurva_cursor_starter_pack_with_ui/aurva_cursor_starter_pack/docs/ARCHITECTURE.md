# Aurva Architecture

## High-level system flow

```text
User speaks / records
        ↓
Audio recording module
        ↓
Audio file saved locally
        ↓
Audio processing pipeline
        ↓
Speech-to-text transcription
        ↓
Speaker diarization + timestamps
        ↓
Full transcript
        ↓
LLM synthesis
        ↓
Intent detection
        ↓
Tasks / Calendar / Notes / People / Memory
        ↓
LLM Wiki + Google Drive storage
        ↓
History / Search / People / Projects / Dashboard
```

## Recommended frontend

- React Native
- Expo
- TypeScript
- Expo Router or React Navigation
- Zustand for state
- SecureStore for tokens/settings
- FileSystem/Audio for local audio files

## Recommended project structure

```text
app/
  screens/
  components/
  services/
  stores/
  types/
  utils/
  data/mock/
docs/
```

## Services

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

## Rule

Screens call stores/hooks.
Stores/hooks call services.
Services handle APIs or device integrations.
