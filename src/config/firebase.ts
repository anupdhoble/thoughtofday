/**
 * Firebase *web* config. These values identify the project to Google and ship in every
 * Firebase web app; they are not secrets. Access is controlled by the authorised domains
 * list and by firestore.rules. Never put a service-account key or an LLM key in this file.
 */
const env = import.meta.env;
const override = env.VITE_FIREBASE_API_KEY
  ? {
      apiKey: env.VITE_FIREBASE_API_KEY as string,
      authDomain: env.VITE_FIREBASE_AUTH_DOMAIN as string,
      projectId: env.VITE_FIREBASE_PROJECT_ID as string,
      appId: env.VITE_FIREBASE_APP_ID as string,
    }
  : null;

export const firebaseConfig = override ?? {
  apiKey: 'AIzaSyDpCbjSlT3krckIaCSnySnRyync85_H6eg',
  authDomain: 'spendwise-fb380.firebaseapp.com',
  projectId: 'spendwise-fb380',
  storageBucket: 'spendwise-fb380.firebasestorage.app',
  messagingSenderId: '114856561215',
  appId: '1:114856561215:web:4be79948ac0554b70b868a',
  measurementId: 'G-PSD0D5VE2J',
};

export const USE_EMULATORS = env.VITE_USE_EMULATORS === 'true';

/**
 * The Firebase project is shared with another app, so everything here lives under one
 * root document and cannot collide with that app's collections.
 */
export const DATA_ROOT = 'dailyThought/app';

/**
 * Whether visitors should load the owner's edits from Firestore. Off until the rules in
 * firestore.rules are published, because every request before that is refused.
 */
export const OWNER_LIBRARY = env.VITE_OWNER_LIBRARY === 'on' || USE_EMULATORS;

/**
 * "What it means" calls Gemini through Firebase AI Logic, so no Gemini key is ever in the
 * page. AI Logic requires App Check, which needs this public reCAPTCHA Enterprise site key.
 * Without it the feature is off and its buttons are not shown.
 */
export const RECAPTCHA_SITE_KEY = (env.VITE_RECAPTCHA_SITE_KEY as string | undefined) ?? '';
export const AI_ENABLED = RECAPTCHA_SITE_KEY !== '' || USE_EMULATORS;
export const GEMINI_MODEL = (env.VITE_GEMINI_MODEL as string | undefined) || 'gemini-3.5-flash-lite';
