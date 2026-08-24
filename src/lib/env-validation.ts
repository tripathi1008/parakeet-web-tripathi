import "server-only";

/**
 * Environment validation - runs at startup to ensure all required
 * environment variables are set with valid values.
 */

interface EnvConfig {
  NODE_ENV: string;
  DATABASE_URL: string;
  NVIDIA_API_KEY: string;
  AUTH_SECRET: string;
  NVIDIA_BASE_URL: string;
  NVIDIA_MODEL_FAST: string;
  NVIDIA_MODEL_DEEP: string;
  NVIDIA_MODEL_EMBED: string;
  STT_SIDECAR_URL: string;
}

const requiredEnvVars = [
  'NVIDIA_API_KEY',
  'AUTH_SECRET',
] as const;

const optionalEnvVars = [
  'NVIDIA_BASE_URL',
  'NVIDIA_MODEL_FAST',
  'NVIDIA_MODEL_DEEP',
  'NVIDIA_MODEL_EMBED',
  'STT_SIDECAR_URL',
  'DATABASE_URL',
] as const;

function validateEnv(): EnvConfig {
  const missing: string[] = [];
  const invalid: string[] = [];

  // Check required vars
  for (const key of requiredEnvVars) {
    const value = process.env[key];
    if (!value) {
      missing.push(key);
    } else if (key === 'AUTH_SECRET' && value.length < 32) {
      invalid.push(`${key} (must be at least 32 characters)`);
    }
  }

  // Validate optional vars if present
  if (process.env.NVIDIA_BASE_URL) {
    try {
      new URL(process.env.NVIDIA_BASE_URL);
    } catch {
      invalid.push('NVIDIA_BASE_URL (must be a valid URL)');
    }
  }

  if (process.env.DATABASE_URL && !process.env.DATABASE_URL.startsWith('file:') && !process.env.DATABASE_URL.startsWith('postgresql://')) {
    invalid.push('DATABASE_URL (must be file: or postgresql://)');
  }

  if (invalid.length > 0) {
    throw new Error(`Invalid environment variables: ${invalid.join(', ')}`);
  }

  if (missing.length > 0) {
    throw new Error(`Missing required environment variables: ${missing.join(', ')}. See .env.example`);
  }

  return {
    NODE_ENV: process.env.NODE_ENV || 'development',
    DATABASE_URL: process.env.DATABASE_URL || 'file:./dev.db',
    NVIDIA_API_KEY: process.env.NVIDIA_API_KEY!,
    AUTH_SECRET: process.env.AUTH_SECRET!,
    NVIDIA_BASE_URL: process.env.NVIDIA_BASE_URL || 'https://integrate.api.nvidia.com/v1',
    NVIDIA_MODEL_FAST: process.env.NVIDIA_MODEL_FAST || 'nvidia/nemotron-3.5-lightning-30b-a3b',
    NVIDIA_MODEL_DEEP: process.env.NVIDIA_MODEL_DEEP || 'nvidia/nemotron-3-ultra-550b-a55b',
    NVIDIA_MODEL_EMBED: process.env.NVIDIA_MODEL_EMBED || 'nvidia/nemotron-3-embed-1b',
    STT_SIDECAR_URL: process.env.STT_SIDECAR_URL || 'http://127.0.0.1:8756',
  };
}

// Validate on module load (server-side only)
let envConfig: EnvConfig | null = null;

export function getEnvConfig(): EnvConfig {
  if (!envConfig) {
    envConfig = validateEnv();
  }
  return envConfig;
}

// Re-export for convenience
export const env = getEnvConfig();