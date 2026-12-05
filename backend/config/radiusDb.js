import pg from 'pg';

const { Pool } = pg;

let pool = null;

export const isRadiusSqlConfigured = () => {
  return Boolean(
    process.env.RADIUS_DB_HOST ||
    process.env.RADIUS_DB_URL
  );
};

export const getRadiusPool = () => {
  if (!isRadiusSqlConfigured()) {
    return null;
  }

  if (!pool) {
    const config = process.env.RADIUS_DB_URL
      ? {
          connectionString: process.env.RADIUS_DB_URL,
          ssl: process.env.RADIUS_DB_SSL === 'true' ? { rejectUnauthorized: false } : false,
          max: 10,
          idleTimeoutMillis: 30000,
          connectionTimeoutMillis: 5000,
        }
      : {
          host: process.env.RADIUS_DB_HOST,
          port: parseInt(process.env.RADIUS_DB_PORT || '5432', 10),
          database: process.env.RADIUS_DB_NAME || 'radius_db',
          user: process.env.RADIUS_DB_USER || 'radius',
          password: process.env.RADIUS_DB_PASSWORD,
          ssl: process.env.RADIUS_DB_SSL === 'true' ? { rejectUnauthorized: false } : false,
          max: 10,
          idleTimeoutMillis: 30000,
          connectionTimeoutMillis: 5000,
        };

    pool = new Pool(config);
    pool.on('error', (err) => {
      console.error('RADIUS PostgreSQL pool error:', err.message);
    });
  }

  return pool;
};

export const checkRadiusDbHealth = async () => {
  const activePool = getRadiusPool();
  if (!activePool) {
    return {
      configured: false,
      connected: false,
      reason: 'RADIUS_DB_HOST / RADIUS_DB_URL is not configured',
    };
  }

  try {
    const start = Date.now();
    await activePool.query('SELECT 1');
    return {
      configured: true,
      connected: true,
      latencyMs: Date.now() - start,
    };
  } catch (error) {
    return {
      configured: true,
      connected: false,
      reason: error.message,
    };
  }
};
