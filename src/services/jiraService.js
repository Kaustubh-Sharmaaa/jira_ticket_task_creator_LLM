const axios = require('axios');
const dotenv = require('dotenv');
dotenv.config();

const JIRA_BASE_URL = process.env.JIRA_BASE_URL;
const JIRA_EMAIL = process.env.JIRA_EMAIL;
const JIRA_API_TOKEN = process.env.JIRA_API_TOKEN;
const JIRA_PROJECT_KEY = process.env.JIRA_PROJECT_KEY;

const authHeader = `Basic ${Buffer.from(
    `${JIRA_EMAIL}:${JIRA_API_TOKEN}`
).toString('base64')}`;

// Helper to create simple ADF (Atlassian Document Format) or raw strings.
// Jira Cloud v3 strictly requires ADF for descriptions.
// Helper to create simple ADF (Atlassian Document Format) or raw strings.
// Jira Cloud v3 strictly requires ADF for descriptions.
function createADF(text) {
    const doc = {
        version: 1,
        type: "doc",
        content: []
    };

    const str = (text === null || text === undefined) ? '' : String(text);
    if (str.trim().length > 0) {
        doc.content.push({
            type: "paragraph",
            content: [{
                type: "text",
                text: str
            }]
        });
    } else {
        doc.content.push({
            type: "paragraph",
            content: []
        });
    }
    return doc;
}

async function createJiraTickets(plan) {
    const createdIssues = [];
    const idMap = {}; // Map temporary IDs (EPIC-1, TASK-1) to real Jira Keys

    try {
        const issuesToCreate = [];

        // 1. Prepare Epics for bulk creation
        const epics = plan.epics;
        // Jira Bulk API expects "issueUpdates" array
        const epicPayloads = epics.map(epic => ({
            fields: {
                project: { key: JIRA_PROJECT_KEY },
                summary: epic.summary,
                description: createADF(epic.description),
                issuetype: { name: 'Epic' }
            }
        }));

        if (epicPayloads.length > 0) {
            console.log(`Bulk creating ${epicPayloads.length} Epics...`);
            const epicResponse = await axios.post(
                `${JIRA_BASE_URL}/rest/api/3/issue/bulk`,
                { issueUpdates: epicPayloads },
                {
                    headers: {
                        Authorization: authHeader,
                        'Content-Type': 'application/json',
                    },
                }
            );

            // Map responses back to IDs
            // The bulk API guarantees order matches request
            epicResponse.data.issues.forEach((issue, index) => {
                const epicId = epics[index].id;
                idMap[epicId] = issue.key;
                createdIssues.push(issue.key);
                console.log(`  Created Epic ${issue.key} for ID ${epicId}`);
            });
        }

        // 2. Prepare Tasks for bulk creation
        const tasksToCreate = [];
        const taskInternalIds = []; // To track ID mapping

        for (const epic of epics) {
            if (!epic.tasks) continue;
            const epicKey = idMap[epic.id];

            for (const task of epic.tasks) {
                tasksToCreate.push({
                    fields: {
                        project: { key: JIRA_PROJECT_KEY },
                        summary: task.summary,
                        description: createADF(task.description),
                        issuetype: { name: 'Task' },
                        parent: { key: epicKey }, // Linking to Epic parent
                        // map estimates if possible, but keeping it simple for standard fields
                    }
                });
                taskInternalIds.push(task.id);
            }
        }

        if (tasksToCreate.length > 0) {
            console.log(`Bulk creating ${tasksToCreate.length} Tasks...`);
            const taskResponse = await axios.post(
                `${JIRA_BASE_URL}/rest/api/3/issue/bulk`,
                { issueUpdates: tasksToCreate },
                {
                    headers: {
                        Authorization: authHeader,
                        'Content-Type': 'application/json',
                    },
                }
            );

            taskResponse.data.issues.forEach((issue, index) => {
                const taskId = taskInternalIds[index];
                idMap[taskId] = issue.key;
                createdIssues.push(issue.key);
                console.log(`  Created Task ${issue.key} for ID ${taskId}`);
            });
        }

        // 3. Link Dependencies (Sequential)
        console.log('Linking dependencies...');
        for (const epic of epics) {
            if (!epic.tasks) continue;
            for (const task of epic.tasks) {
                if (task.dependencies && task.dependencies.length > 0) {
                    const sourceKey = idMap[task.id];
                    for (const depId of task.dependencies) {
                        const targetKey = idMap[depId];
                        if (sourceKey && targetKey) {
                            try {
                                // "Blocks" link type is common, but might vary by Jira instance.
                                // Standard is "Blocks" (outward: blocks, inward: is blocked by)
                                await axios.post(
                                    `${JIRA_BASE_URL}/rest/api/3/issueLink`,
                                    {
                                        type: { name: "Blocks" },
                                        inwardIssue: { key: targetKey },
                                        outwardIssue: { key: sourceKey }
                                    },
                                    {
                                        headers: {
                                            Authorization: authHeader,
                                            'Content-Type': 'application/json',
                                        },
                                    }
                                );
                                console.log(`  Linked: ${sourceKey} blocks ${targetKey}`);
                            } catch (linkError) {
                                console.warn(`  Failed link ${sourceKey}->${targetKey}: ${linkError.response?.data?.errorMessages || linkError.message}`);
                            }
                        }
                    }
                }
            }
        }

        return createdIssues;
    } catch (error) {
        if (error.response) {
            console.error('Jira API Error:', JSON.stringify(error.response.data, null, 2));
        } else {
            console.error('Error creating Jira tickets:', error.message);
        }
        throw new Error('Failed to create tickets in Jira.');
    }
}

module.exports = { createJiraTickets };
