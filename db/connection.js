const { Pool } = require('pg');

const pool = new Pool({
    user: process.env.PGUSER,
    host: process.env.PGHOST,
    database: process.env.PGDATABASE,
    password: process.env.PGPASSWORD,
    port: process.env.PGPORT,
});

// The pool emits an error on behalf of any idle clients it contains
// if a backend error or network partition happens
pool.on('error', (err, client) => {
    console.error('Unexpected error on idle client', err);
    process.exit(-1);
});

// For monitoring: Log when a new physical connection is established
pool.on('connect', (client) => {
    console.log('Database Pool: New client connected');
});

// For monitoring: Log when a client is removed (e.g. on pool shutdown or error)
pool.on('remove', (client) => {
    console.log('Database Pool: Client removed');
});

module.exports = {
    // pool.query is a shortcut for pool.connect() -> client.query() -> client.release()
    // This ensures the client is automatically released back to the pool after the query.
    query: (text, params) => pool.query(text, params),

    getClient: () => pool.connect(),

    // Helper to close the pool on shutdown
    end: () => pool.end(),
};
