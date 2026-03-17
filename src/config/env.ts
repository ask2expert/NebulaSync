/**
 * App environment configuration.
 *
 * For production builds, use react-native-config:
 *   npm install react-native-config
 *   Then: import Config from 'react-native-config'; and replace literals with Config.XXX
 *
 * For development, fill in the values below or set them in a .env file.
 */

const ENV = {
  // ── OpenAI ────────────────────────────────────────────────────────────────
  // Get yours at https://platform.openai.com/api-keys
  OPENAI_API_KEY: '',  // e.g. 'sk-proj-...'

  // ── ElevenLabs (optional) ─────────────────────────────────────────────────
  ELEVENLABS_API_KEY: '',

  // ── Firebase Cloud Functions ──────────────────────────────────────────────
  // Replace with your actual Firebase project region + project ID.
  // Format: https://us-central1-<YOUR_PROJECT_ID>.cloudfunctions.net/api
  // Find your project ID in Firebase Console → Project settings.
  FUNCTIONS_BASE_URL: 'https://us-central1-YOUR_FIREBASE_PROJECT_ID.cloudfunctions.net/api',

  // ── Legacy / Unused ───────────────────────────────────────────────────────
  API_BASE_URL: 'https://your-backend.com/api',
};

export default ENV;
