const fs = require('fs');
const path = require('path');
const baseConfig = require('./app.json');

/**
 * Loads key=value pairs from .env at build/start time without requiring extra dependencies.
 */
function loadDotEnv(filePath) {
  const result = {};
  if (!fs.existsSync(filePath)) return result;
  const content = fs.readFileSync(filePath, 'utf8');
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const eqIndex = line.indexOf('=');
    if (eqIndex <= 0) continue;
    const key = line.slice(0, eqIndex).trim();
    let value = line.slice(eqIndex + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    result[key] = value;
  }
  return result;
}

const fileEnv = loadDotEnv(path.join(__dirname, '.env'));
const getEnv = (key) => (process.env[key] ?? fileEnv[key] ?? '').trim();

const supabaseUrl = getEnv('EXPO_PUBLIC_SUPABASE_URL') || getEnv('SUPABASE_URL');
const supabasePublishableKey =
  getEnv('EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY') ||
  getEnv('EXPO_PUBLIC_SUPABASE_ANON_KEY') ||
  getEnv('SUPABASE_PUBLISHABLE_KEY');
const supabaseJwksUrl =
  getEnv('EXPO_PUBLIC_SUPABASE_JWKS_URL') || getEnv('SUPABASE_JWKS_URL');

// NOTE: SUPABASE_SECRET_KEY is intentionally NEVER exposed into expo.extra or client bundles.
// Use SUPABASE_SECRET_KEY exclusively in server-side scripts / admin migrations.
module.exports = () => ({
  ...baseConfig.expo,
  extra: {
    ...(baseConfig.expo.extra || {}),
    supabaseUrl,
    supabasePublishableKey,
    supabaseJwksUrl,
  },
});

