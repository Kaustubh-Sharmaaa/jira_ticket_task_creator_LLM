const express = require('express');
const router = express.Router();
const plannerService = require('../services/plannerService');

router.post('/', async (req, res) => {
    try {
        const { description } = req.body;
        if (!description) return res.status(400).json({ error: 'Project description is required' });

        console.log('Generating initial plan...');
        const plan = await plannerService.createInitialPlan(description);
        res.json(plan);
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: error.message });
    }
});
module.exports = router;
