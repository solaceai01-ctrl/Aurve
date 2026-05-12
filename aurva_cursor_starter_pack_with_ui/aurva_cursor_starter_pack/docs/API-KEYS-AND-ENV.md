# API Keys and Environment Variables

## Security rule

Do not put sensitive Gemini/STT/service account keys directly in the mobile app.

Mobile app should use public Expo variables only for safe configuration.
Sensitive API calls should go through a backend.

## `.env.example`

```env
# Public mobile config
EXPO_PUBLIC_API_BASE_URL=
EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID=
EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID=
EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID=

# Backend-only secrets
GOOGLE_CLOUD_PROJECT_ID=
GOOGLE_APPLICATION_CREDENTIALS=
GEMINI_API_KEY=
GOOGLE_CLOUD_STT_API_KEY=

# Optional future services
FIREBASE_PROJECT_ID=
SUPABASE_URL=
SUPABASE_ANON_KEY=
```

## APIs needed later

Required:
- Google OAuth
- Google Cloud Speech-to-Text
- Gemini API
- Google Drive API

Productivity:
- Google Calendar API
- Google Tasks API
- Google Docs API

Later:
- Gmail API
- Text-to-Speech API
- Push notifications
- Offline STT
- Offline LLM
