const { nanoid } = require('nanoid');
const { createTokenRequest } = require('./ablyService'); // Your service from earlier

app.get('/api/chat/start', async (req, res) => {
    try {
        const clientId = req.user.id; // From JWT middleware
        const recipientId = req.query.to; // The ID of the person they want to chat with

        // 1. Check MySQL: Do these two already have a conversation?
        let roomId = await db.findExistingConversation(clientId, recipientId);

        // 2. If NO existing conversation, CREATE one
        if (!roomId) {
            roomId = nanoid(); // Generate the secure NanoID
            await db.createNewConversation(roomId, clientId, recipientId);
        }

        // 3. Generate the token LOCKED to this specific NanoID
        const tokenRequest = await createTokenRequest(clientId, roomId);

        // 4. Send EVERYTHING the frontend needs to connect
        res.json({
            tokenRequest,
            roomId, // Frontend uses this to join the channel
            chatWith: recipientId
        });

    } catch (err) {
        console.error(err);
        res.status(500).send("Failed to initialize chat");
    }
});