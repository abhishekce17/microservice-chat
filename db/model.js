const db = require('./connection');

// Dynamic import for nanoid (ESM-only in v4+)
let nanoid;

const init = async () => {
    // Load nanoid
    if (!nanoid) {
        const module = await import('nanoid');
        nanoid = module.nanoid;
    }

    const query = `
    CREATE TABLE IF NOT EXISTS conversations (
        room_id VARCHAR(21) PRIMARY KEY,
        customer_id VARCHAR(255) NOT NULL,
        supporter_id VARCHAR(255),
        status VARCHAR(20) DEFAULT 'pending' CHECK (status IN ('pending', 'assigned', 'active', 'closed')),
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
    );
  `;
    try {
        await db.query(query);
        console.log('Conversations table verified/created');
    } catch (err) {
        console.error('Error creating conversations table', err);
        throw err; // Re-throw so app startup can fail if DB is bad
    }
};

module.exports = {
    init,

    createConversation: async (customerId) => {
        if (!nanoid) await init(); // Safety fallback
        const roomId = nanoid();
        const query = `
      INSERT INTO conversations (room_id, customer_id)
      VALUES ($1, $2)
      RETURNING *;
    `;
        const { rows } = await db.query(query, [roomId, customerId]);
        return rows[0];
    },

    assignSupporter: async (roomId, supporterId) => {
        const query = `
      UPDATE conversations
      SET supporter_id = $1, status = 'active', updated_at = CURRENT_TIMESTAMP
      WHERE room_id = $2 AND status = 'pending'
      RETURNING *;
    `;
        const { rows } = await db.query(query, [supporterId, roomId]);
        return rows[0];
    },

    closeConversation: async (roomId) => {
        const query = `
      UPDATE conversations
      SET status = 'closed', updated_at = CURRENT_TIMESTAMP
      WHERE room_id = $1
      RETURNING *;
    `;
        const { rows } = await db.query(query, [roomId]);
        return rows[0];
    },

    findActiveConversations: async () => {
        const query = `
      SELECT * FROM conversations
      WHERE status IN ('pending', 'active')
      ORDER BY created_at ASC;
    `;
        const { rows } = await db.query(query);
        return rows;
    },

    findConversationsBySupporter: async (supporterId) => {
        const query = `
        SELECT * FROM conversations
        WHERE supporter_id = $1 AND status = 'active'
        ORDER BY updated_at DESC;
      `;
        const { rows } = await db.query(query, [supporterId]);
        return rows;
    },

    getConversation: async (roomId) => {
        const query = `SELECT * FROM conversations WHERE room_id = $1`;
        const { rows } = await db.query(query, [roomId]);
        return rows[0];
    }
};
