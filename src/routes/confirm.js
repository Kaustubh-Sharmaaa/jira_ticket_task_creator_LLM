const express = require('express');
const router = express.Router();
const plannerService = require('../services/plannerService');

router.post('/', async (req, res) => {
    try {
        const { answers } = req.body;
        console.log('Refining plan with user answers...');
        const plan = await plannerService.refinePlan(answers || []);
        res.json(plan);
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: error.message });
    }
});
module.exports = router;
