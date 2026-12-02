// Defaults match docker-compose.yml, so local development works without a .env file.
// Any value can be overridden with an environment variable (see .env.example).
export const config = {
    port: Number(process.env.PORT ?? 3000),
    databaseUrl: process.env.DATABASE_URL ?? 'postgres://shifts:shifts@localhost:5433/shifts',
    testDatabaseUrl:
        process.env.TEST_DATABASE_URL ?? 'postgres://shifts:shifts@localhost:5433/shifts_test',
}
