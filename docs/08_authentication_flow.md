# Authentication Flow

## 1. Provider
- **Supabase Auth** (GoTrue)

## 2. User Lifecycle
- **Sign Up:** Email validation + Profile creation.
- **Verification:** Custom redirect to `/verify-success`.
- **Onboarding:** One-time profile setup wizard.

## 3. Session Management
- **Persistence:** JWT stored in Browser (LocalStorage).
- **Auto-Sync:** `AuthContext` listens for state changes and refreshes profile data.

## 4. Protected Routes
- **Frontend:** `ProtectedRoute` component gatekeeping `/app` and `/admin`.
- **Backend:** `verifyAuth` middleware for all serverless function calls.
