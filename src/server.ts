import { buildApp } from './app.ts'
import { config } from './config.ts'
import { createPool } from './db/pool.ts'

const pool = createPool(config.databaseUrl)
const app = buildApp({ pool, logger: true })

// Close the database pool when the server stops.
app.addHook('onClose', async () => {
    await pool.end()
})

// Stop cleanly on Ctrl+C or a container stop: finish open requests, then exit.
for (const signal of ['SIGINT', 'SIGTERM']) {
    process.on(signal, async () => {
        await app.close()
        process.exit(0)
    })
}

await app.listen({ port: config.port, host: '0.0.0.0' })
