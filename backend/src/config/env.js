import dotenv from 'dotenv';

dotenv.config();

/**
 * Validates and normalizes required environment variables at startup
 * so misconfigurations fail fast before the server accepts traffic.
 */
function loadEnv() {
  const nodeEnv = process.env.NODE_ENV || 'development';
  const port = Number(process.env.PORT) || 5000;
  const mongodbUri = process.env.MONGODB_URI;
  const clientOrigin = process.env.CLIENT_ORIGIN || 'http://localhost:5173';
  const jwtSecret = process.env.JWT_SECRET;
  const jwtExpiresIn = process.env.JWT_EXPIRES_IN || '1d';
  const cookieName = process.env.COOKIE_NAME || 'orderflow_token';

  if (!mongodbUri) {
    throw new Error(
      'Missing required environment variable: MONGODB_URI. Copy .env.example to .env and set MONGODB_URI.'
    );
  }

  if (!jwtSecret) {
    throw new Error(
      'Missing required environment variable: JWT_SECRET. Add JWT_SECRET to backend/.env (see .env.example).'
    );
  }

  return {
    nodeEnv,
    isProduction: nodeEnv === 'production',
    port,
    mongodbUri,
    clientOrigin,
    jwtSecret,
    jwtExpiresIn,
    cookieName,
  };
}

export const env = loadEnv();
