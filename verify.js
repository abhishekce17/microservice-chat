const fetch = require('node-fetch'); // Ensure node-fetch is installed or use global fetch in Node 18+

// Helper to print step results
const printResult = (step, data) => {
    console.log(`\n--- ${step} ---`);
    console.log(JSON.stringify(data, null, 2));
};

const BASE_URL = 'http://localhost:3000/chat';

async function runVerification() {
    console.log('Starting Verification...');

    try {
        // 1. Initiate Chat
        console.log('\n1. Initiating Chat...');
        const initResponse = await fetch(`${BASE_URL}/initiate`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ customerId: 'customer-123' })
        });
        const initData = await initResponse.json();
        printResult('Initiate Chat', initData);

        if (!initData.roomId) throw new Error('Failed to create room');
        const roomId = initData.roomId;

        // 2. List Active Sessions
        console.log('\n2. Listing Active Sessions...');
        const listResponse = await fetch(`${BASE_URL}/active-sessions`);
        const listData = await listResponse.json();
        printResult('Active Sessions', listData);

        // 3. Assign Supporter
        console.log('\n3. Assigning Supporter...');
        const assignResponse = await fetch(`${BASE_URL}/assign`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ roomId, supporterId: 'supporter-999' })
        });
        const assignData = await assignResponse.json();
        printResult('Assign Supporter', assignData);

        // 4. Get Supporter Token
        console.log('\n4. Getting Supporter Token...');
        const tokenResponse = await fetch(`${BASE_URL}/assignee-token?supporterId=supporter-999`);
        const tokenData = await tokenResponse.json();
        printResult('Supporter Token', tokenData);

        // 5. Close Chat
        console.log('\n5. Closing Chat...');
        const closeResponse = await fetch(`${BASE_URL}/close`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ roomId })
        });
        const closeData = await closeResponse.json();
        printResult('Close Chat', closeData);

        console.log('\nVerification Complete!');
    } catch (error) {
        console.error('\nVerification Failed:', error);
    }
}

// Check if node-fetch is available, otherwise warn
try {
    require('node-fetch');
    runVerification();
} catch (e) {
    if (typeof fetch !== 'undefined') {
        runVerification();
    } else {
        console.error('This script requires "node-fetch" or Node.js v18+. Please install node-fetch: npm install node-fetch');
    }
}
