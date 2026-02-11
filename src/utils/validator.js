module.exports = {
    validateEnv: () => {
        const required = [
            'OPENAI_API_KEY',
            'JIRA_BASE_URL',
            'JIRA_EMAIL',
            'JIRA_API_TOKEN',
            'JIRA_PROJECT_KEY'
        ];

        const missing = required.filter(key => !process.env[key]);

        if (missing.length > 0) {
            throw new Error(`Missing required environment variables: ${missing.join(', ')}`);
        }
    }
};
