require('dotenv').config();
const { OpenAI } = require('openai');
const plannerService = require('./plannerService');

const openai = new OpenAI({
    apiKey: process.env.OPENAI_API_KEY,
});

// We keep a simple in-memory history for the single active user session.
// In a real production app, this should be keyed by sessionId.
let conversationHistory = [];

const SYSTEM_PROMPT = `
You are an expert Agile Project Manager helping a user plan a software project.
Your goal is to have a natural conversation to understand the user's requirements, scope, and technical needs.

CRITICAL BEHAVIOR RULES:
1. **Conversation First**: Do NOT generate a structured plan or call the 'update_plan' tool during the discussion phase. Just chat, ask clarifying questions, and offer advice.
2. **Context**: Remember the details discussed (e.g., tech stack, features, deadlines) in your conversation history.
3. **Trigger**: You must ONLY call 'update_plan' and 'finalize_planning' when the user explicitly asks to "create tickets", "generate the plan", or "finalize".
4. **Action**: When triggered, use the accumulated context to build a comprehensive Jira plan (Epics -> Tasks) and call 'update_plan', then 'finalize_planning'.
5. **No Hallucinations**: You CANNOT create tickets yourself. You MUST call 'finalize_planning' to trigger the system to do it. Do NOT say "I have created the tickets" unless you have called the tools.

Tools:
- get_current_plan: To check if a plan exists.
- update_plan: To SAVE the plan (use ONLY when explicitly asked).
- finalize_planning: To confirm readiness (use ONLY when explicitly asked).

Always be helpful, professional, and concise.
`;

const tools = [
    {
        type: "function",
        function: {
            name: "get_current_plan",
            description: "Get the current state of the project plan.",
            parameters: { type: "object", properties: {} }
        }
    },
    {
        type: "function",
        function: {
            name: "update_plan",
            description: "CRITICAL: Call this tool to SAVE the plan structure. The plan is NOT saved until this is called. Use this when the user says 'create plan', 'make tickets', or 'finalize'.",
            parameters: {
                type: "object",
                properties: {
                    epics: {
                        type: "array",
                        items: {
                            type: "object",
                            properties: {
                                id: { type: "string", description: "Temporary ID (e.g. EPIC-1)" },
                                summary: { type: "string" },
                                description: { type: "string" },
                                tasks: {
                                    type: "array",
                                    items: {
                                        type: "object",
                                        properties: {
                                            id: { type: "string", description: "Temporary ID (e.g. TASK-1)" },
                                            summary: { type: "string" },
                                            description: { type: "string" },
                                            issue_type: { type: "string", enum: ["Task"] },
                                            dependencies: { type: "array", items: { type: "string" } }
                                        },
                                        required: ["id", "summary", "issue_type"]
                                    }
                                }
                            },
                            required: ["id", "summary", "tasks"]
                        }
                    }
                },
                required: ["epics"]
            }
        }
    },
    {
        type: "function",
        function: {
            name: "finalize_planning",
            description: "CRITICAL: Call this tool AFTER 'update_plan' to signal that the plan is ready for Jira creation. This prompts the user for final confirmation.",
            parameters: { type: "object", properties: {} }
        }
    }
];

async function handleChat(userMessage) {
    if (conversationHistory.length === 0) {
        conversationHistory.push({ role: 'system', content: SYSTEM_PROMPT });
    }

    conversationHistory.push({ role: 'user', content: userMessage });

    let loops = 0;
    let finalResponse = "";
    let status = "planning";

    while (loops < 5) { // Max turn limit to prevent infinite loops
        loops++;
        const completion = await openai.chat.completions.create({
            model: 'gpt-4o',
            messages: conversationHistory,
            tools: tools,
            tool_choice: "auto"
        });

        const choice = completion.choices[0];
        const message = choice.message;
        conversationHistory.push(message);

        if (message.tool_calls) {
            for (const toolCall of message.tool_calls) {
                const fnName = toolCall.function.name;
                const args = JSON.parse(toolCall.function.arguments);
                let result = "";

                console.log(`[LLM Tool Call] ${fnName}`);

                if (fnName === 'get_current_plan') {
                    const plan = plannerService.getPlan();
                    result = JSON.stringify(plan || "No plan exists yet.");
                } else if (fnName === 'update_plan') {
                    // Ensure the plan follows the schema expected by plannerService
                    // plannerService expects { epics: [...] }
                    const newPlan = {
                        project_name: "Conversational Plan", // default/placeholder
                        epics: args.epics
                    };
                    plannerService.updatePlan(newPlan);
                    result = "Plan updated successfully.";
                } else if (fnName === 'finalize_planning') {
                    result = "Planning finalized. Ready to create.";
                    status = "ready_to_create";
                }

                conversationHistory.push({
                    role: "tool",
                    tool_call_id: toolCall.id,
                    content: result
                });
            }
        } else {
            // No more tool calls, just a text response
            finalResponse = message.content;
            break;
        }
    }

    return { reply: finalResponse, status };
}

module.exports = { handleChat };
