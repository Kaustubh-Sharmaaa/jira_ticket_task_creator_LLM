const express = require('express');
const router = express.Router();
const plannerService = require('../services/plannerService');
const jiraService = require('../services/jiraService');

router.post('/', async (req, res) => {
    try {
        const { confirmation } = req.body;
        if (confirmation !== true) {
            return res.status(400).json({ error: 'Explicit confirmation required (confirmation: true)' });
        }

        const plan = plannerService.getPlan();
        if (!plan) {
            return res.status(400).json({ error: 'No plan found. Please create and confirm a plan first.' });
        }

        console.log('Confirmed. Creating Jira tickets...');
        const issues = await jiraService.createJiraTickets(plan);
        // plannerService.clearPlan(); 
        // Optional: Keep plan in memory in case they want to see it again, or clear it. 
        // Requirement says "By the end... Watch Jira tickets appear". 
        // Cleaning up is good practice.
        plannerService.clearPlan();

        res.json({ success: true, created_issues: issues });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: error.message });
    }
});
module.exports = router;
