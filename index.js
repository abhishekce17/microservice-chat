const cluster = require('cluster');
const os = require('os');
const dbModel = require('./db/model');
const db = require('./db/connection');

const numCPUs = os.cpus().length;

if (cluster.isPrimary) {
    console.log(`Primary process ${process.pid} is running`);
    console.log(`Forking ${numCPUs} workers...`);

    for (let i = 0; i < numCPUs; i++) {
        cluster.fork();
    }

    cluster.on('exit', (worker, code, signal) => {
        console.log(`Worker ${worker.process.pid} died (code: ${code}, signal: ${signal}). Restarting...`);
        setTimeout(() => cluster.fork(), 1000);
    });
} else {
    const app = require('./app');
    const port = process.env.PORT || 3000;

    const startServer = async () => {
        try {
            // Initialize Database (Create Tables)
            await dbModel.init();

            const server = app.listen(port, () => {
                console.log(`Worker ${process.pid} started. Listening on port ${port}`);
            });

            // Graceful Shutdown
            const shutdown = async () => {
                console.log(`Worker ${process.pid} shutting down...`);
                server.close(async () => {
                    console.log('HTTP server closed.');
                    try {
                        await db.end();
                        console.log('Database pool closed.');
                        process.exit(0);
                    } catch (err) {
                        console.error('Error closing database pool', err);
                        process.exit(1);
                    }
                });
            };

            process.on('SIGTERM', shutdown);
            process.on('SIGINT', shutdown);

        } catch (error) {
            console.error('Failed to start worker:', error);
            process.exit(1);
        }
    };

    startServer();
}