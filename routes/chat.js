const express = require('express');
const router = express.Router();
const dbModel = require('../db/model');
const ablyService = require('../services/ably-token');

// Middleware to mock user authentication (Replace with actual auth middleware)
// For now, we expect headers or body to contain user info for demonstration
const mockAuth = (req, res, next) => {
    // In production, decode JWT or session here
    next();
};

// 1. Initiate Chat (Customer)
router.post('/initiate', mockAuth, async (req, res) => {
    try {
        const { customerId } = req.body;
        if (!customerId) {
            return res.status(400).json({ error: 'customerId is required' });
        }

        // 1. Create DB Record (generates Room ID)
        const conversation = await dbModel.createConversation(customerId);
        const roomId = conversation.room_id;

        // 2. Generate Ably Token
        const tokenRequest = await ablyService.generateCustomerToken(customerId, roomId);

        res.status(201).json({
            roomId,
            conversation,
            tokenRequest
        });
    } catch (error) {
        console.error('Error initiating chat:', error);
        res.status(500).json({ error: 'Internal Server Error' });
    }
});

// 2. List Active Sessions (Admin/Supporter)
router.get('/active-sessions', async (req, res) => {
    try {
        const conversations = await dbModel.findActiveConversations();
        res.json(conversations);
    } catch (error) {
        console.error('Error fetching sessions:', error);
        res.status(500).json({ error: 'Internal Server Error' });
    }
});

// 3. Assign Supporter (Admin/Supporter)
router.patch('/assign', async (req, res) => {
    try {
        const { roomId, supporterId } = req.body;
        if (!roomId || !supporterId) {
            return res.status(400).json({ error: 'roomId and supporterId are required' });
        }

        const conversation = await dbModel.assignSupporter(roomId, supporterId);

        if (!conversation) {
            return res.status(404).json({ error: 'Conversation not found or already assigned' });
        }

        res.json({ message: 'Assigned successfully', conversation });
    } catch (error) {
        console.error('Error assigning supporter:', error);
        res.status(500).json({ error: 'Internal Server Error' });
    }
});

// 4. Get Supporter Token (Supporter)
// This endpoint might be called when a supporter logs in or opens the dashboard
// It needs to know WHICH rooms the supporter has access to.
router.get('/assignee-token', async (req, res) => {
    try {
        const { supporterId } = req.query; // Or from auth middleware
        if (!supporterId) {
            return res.status(400).json({ error: 'supporterId is required' });
        }

        // Find all active conversations for this supporter
        const conversations = await dbModel.findConversationsBySupporter(supporterId);
        const roomIds = conversations.map(c => c.room_id);

        const tokenRequest = await ablyService.generateSupporterToken(supporterId, roomIds);

        res.json({ tokenRequest });
    } catch (error) {
        console.error('Error generating supporter token:', error);
        res.status(500).json({ error: 'Internal Server Error' });
    }
});

// 5. Close Chat
router.post('/close', async (req, res) => {
    try {
        const { roomId } = req.body;
        if (!roomId) {
            return res.status(400).json({ error: 'roomId is required' });
        }

        const conversation = await dbModel.closeConversation(roomId);
        if (!conversation) {
            return res.status(404).json({ error: 'Conversation not found' });
        }

        res.json({ message: 'Conversation closed', conversation });
    } catch (error) {
        console.error('Error closing chat:', error);
        res.status(500).json({ error: 'Internal Server Error' });
    }
});

module.exports = router;
