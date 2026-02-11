require('dotenv').config();
const express = require('express');
const app = express();
const validator = require('./utils/validator');

// Validate env vars
try {
    validator.validateEnv();
} catch (e) {
    console.error('Startup Error:', e.message);
    console.error('Please check your .env file.');
    process.exit(1);
}

app.use(express.json());

app.use('/plan', require('./routes/plan'));
app.use('/confirm', require('./routes/confirm'));
app.use('/create-jira', require('./routes/createJira'));
app.use('/chat', require('./routes/chat'));

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
    console.log(`
🚀 Jira Autopilot Server running on port ${PORT}
   - POST /plan
   - POST /confirm
   - POST /create-jira
    `);
});
