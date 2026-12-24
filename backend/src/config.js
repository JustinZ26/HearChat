/** Reads settings from the environment (npm scripts load them from .env). */
export function loadConfig(env = process.env) {
    if (!env.DB_PASSWORD) {
        throw new Error('DB_PASSWORD is not set. Copy .env.example to .env first.');
    }
    return {
        port: Number(env.PORT ?? 3000),
        db: {
            host: env.DB_HOST ?? 'localhost',
            port: Number(env.DB_PORT ?? 3307),
            user: env.DB_USER ?? 'hearchat',
            password: env.DB_PASSWORD,
            database: env.DB_NAME ?? 'hearchat',
        },
    };
}
