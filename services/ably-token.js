const Ably = require('ably');

// Ensure ABLY_API_KEY is present
if (!process.env.ABLY_API_KEY) {
    console.warn('WARNING: ABLY_API_KEY is not set. Real-time features will fail.');
}

const rest = new Ably.Rest(process.env.ABLY_API_KEY);

const generateToken = async (clientId, capabilities) => {
    try {
        const tokenParams = {
            clientId: clientId,
            capability: JSON.stringify(capabilities),
            ttl: 3600 * 1000, // 1 hour
        };
        const tokenRequest = await rest.auth.createTokenRequest(tokenParams);
        return tokenRequest;
    } catch (error) {
        console.error('Error generating Ably token:', error);
        throw error;
    }
};

module.exports = {
    generateCustomerToken: async (customerId, roomId) => {
        const capabilities = {
            [`chat:${roomId}`]: ['publish', 'subscribe', 'presence'],
        };
        return await generateToken(customerId, capabilities);
    },

    generateSupporterToken: async (supporterId, roomIds = []) => {
        // Supporter can access assigned rooms + a global 'active-chats' channel if needed
        const capabilities = {};

        // Add specific room capabilities
        roomIds.forEach(roomId => {
            capabilities[`chat:${roomId}`] = ['publish', 'subscribe', 'presence'];
        });

        // Example: Allow supporter to subscribe to a global notifications channel
        capabilities['admin:notifications'] = ['subscribe'];

        return await generateToken(supporterId, capabilities);
    }
};