require('dotenv').config();
const { OpenAI } = require('openai');

const openai = new OpenAI({
    apiKey: process.env.OPENAI_API_KEY,
});

const taskPlannerPrompt = require('../prompts/taskPlannerPrompt');

async function generatePlan(projectDescription, userAnswers = []) {
    try {
        const prompt = taskPlannerPrompt
            .replace('{projectDescription}', projectDescription)
            .replace('{userAnswers}', JSON.stringify(userAnswers));

        const completion = await openai.chat.completions.create({
            messages: [{ role: 'system', content: prompt }],
            model: 'gpt-4o',
            response_format: { type: "json_object" },
        });

        const responseContent = completion.choices[0].message.content;
        return JSON.parse(responseContent);
    } catch (error) {
        console.error('Error generating plan with OpenAI:', error);
        throw new Error('Failed to generate project plan.');
    }
}

module.exports = { generatePlan };
