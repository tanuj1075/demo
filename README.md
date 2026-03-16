# StudyFlow AI (Full MVP)

A minimal but complete full-stack MVP with:

1. User authentication (Firebase Auth: email/password + Google)
2. AI note generation (Vercel serverless API + Gemini)
3. Save generated notes (Cloud Firestore)
4. Notes history view (Firestore query by user)

## Tech Stack
- Frontend: React + TypeScript + Vite
- Auth + DB: Firebase Auth + Cloud Firestore
- Backend API: Vercel Functions (`/api/generate`)
- AI Provider: Gemini (`@google/genai`)

## Local Development
Prerequisites: Node.js 20+

```bash
npm install
npm run dev
```

For full local parity with serverless functions, use Vercel CLI (`vercel dev`) in your own environment.

## Build
```bash
npm run lint
npm run build
```

## Required Environment Variables
Set in `.env.local` (local) and Vercel project settings (deployment):

- `GEMINI_API_KEY` (required)
- `VITE_FIREBASE_API_KEY` (required)
- `VITE_FIREBASE_AUTH_DOMAIN` (required)
- `VITE_FIREBASE_PROJECT_ID` (required)
- `VITE_FIREBASE_APP_ID` (required)

## API
### `POST /api/generate`
Request body:
```json
{ "topic": "Operating Systems Scheduling" }
```
Response:
```json
{ "notes": "...generated notes..." }
```

## Deployment (Vercel)
1. Push code to GitHub.
2. Import repo in Vercel.
3. Add environment variables above.
4. Deploy (framework preset: Vite).

