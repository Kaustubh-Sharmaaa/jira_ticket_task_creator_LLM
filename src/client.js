const readline = require('readline');
const axios = require('axios');

const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
});

const SERVER_URL = 'http://localhost:3000';

console.log(`
==================================================
   🤖 Jira Autopilot - Interactive Chat Mode 🤖
==================================================
Describe your project, ask questions, or refine the plan.
When you are ready, the AI will ask for confirmation.
Type 'exit' or 'quit' to leave.
`);

async function chatLoop() {
    rl.question('You: ', async (input) => {
        if (input.toLowerCase() === 'exit' || input.toLowerCase() === 'quit') {
            rl.close();
            return;
        }

        try {
            const response = await axios.post(`${SERVER_URL}/chat`, { message: input });
            const { reply, status } = response.data;

            console.log(`\nAI: ${reply}\n`);

            if (status === 'ready_to_create') {
                askForFinalConfirmation();
            } else {
                chatLoop();
            }
        } catch (error) {
            console.error(`\nError: ${error.response?.data?.error || error.message}\n`);
            chatLoop();
        }
    });
}

function askForFinalConfirmation() {
    rl.question('Do you want to proceed with creating these tickets in Jira? (yes/no): ', async (answer) => {
        if (answer.toLowerCase() === 'yes' || answer.toLowerCase() === 'y') {
            try {
                console.log('\nCreating tickets... please wait...\n');
                const response = await axios.post(`${SERVER_URL}/create-jira`, { confirmation: true });

                console.log('✅ Tickets created successfully!');
                if (response.data.created_issues) {
                    console.log('Created Issues:', response.data.created_issues.join(', '));
                }
            } catch (error) {
                console.error(`\n❌ Error creating tickets: ${error.response?.data?.error || error.message}\n`);
            }
            rl.close();
        } else {
            console.log('\nCreation cancelled. You can continue planning.');
            chatLoop();
        }
    });
}

// Check if server is running
axios.get(`${SERVER_URL}/plan`) // /plan expects POST, but 404 means server is up but route wrong method, distinct from ECONNREFUSED
    .catch(err => {
        // connecting to root or any route to check liveness. 
        // If ECONNREFUSED, warn user.
        if (err.code === 'ECONNREFUSED') {
            console.error(`\n⚠️  Cannot connect to server at ${SERVER_URL}. \nPlease run './scripts/start.sh' in another terminal first.\n`);
            process.exit(1);
        }
        // other errors are fine, server is up
        chatLoop();
    });
