const openaiService = require('./openaiService');

let currentPlan = null;
let projectDescription = '';
let userAnswers = [];

module.exports = {
    async createInitialPlan(description) {
        projectDescription = description;
        userAnswers = [];
        currentPlan = await openaiService.generatePlan(projectDescription);
        return currentPlan;
    },

    async refinePlan(answers) {
        userAnswers = answers;
        // We pass the original description + new answers to get a refined plan
        // In a real app, we might maintain a conversation history.
        // For now, we regenerate the plan with the added context.
        currentPlan = await openaiService.generatePlan(projectDescription, userAnswers);
        return currentPlan;
    },

    updatePlan(newPlan) {
        currentPlan = newPlan;
        return currentPlan;
    },

    getPlan() {
        return currentPlan;
    },

    clearPlan() {
        currentPlan = null;
        projectDescription = '';
        userAnswers = [];
    }
};
