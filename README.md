# Timi Precious Foundation Hub

Source export from AppDeploy project `timi-precious-foundation-hub-zrpua4` (snapshot `1796562612278`).

## Project contents
- `src/`: React application and styles
- `backend/`: API routes and realtime handlers
- Root files: Vite, TypeScript, Tailwind, PostCSS and app configuration
- `tests/tests.json`: application workflow test definitions

## Runtime notes
This project was exported from AppDeploy. The frontend imports `@appdeploy/client` and the backend imports `@appdeploy/sdk`; those are platform-provided runtime packages and are not included in this source export. The backend also relies on AppDeploy-managed authentication, roles, database, storage and email services.

The source files alone do not include live database records, uploaded beneficiary photos, deployment secrets, or AppDeploy-managed authentication/team data. Those need a separate migration before running the project on another hosting provider.

## Local frontend build
Install dependencies available in your target runtime, then run `npm install` and `npm run dev`. A complete independent deployment requires replacing the AppDeploy client/SDK integrations with equivalent authentication, database, file storage and email services.
