# Jira Autopilot MCP Server

This project is a local server that leverages OpenAI's GPT-4o to turn natural language project descriptions into structured Jira tickets. It acts as an intelligent autopilot for project planning, breaking down high-level ideas into Epics and Tasks, estimating effort, identifying dependencies, and creating them in Jira only after your explicit confirmation.

## Features
- **Project Decomposition**: Breaks down fuzzy ideas into concrete Epics, Tasks, and Subtasks.
- **Interactive Planning**: Asks clarifying questions to refine the plan.
- **Safety**: No tickets are created until you explicitly confirm the final plan.
- **Bulk Creation**: Efficiently creates tickets in Jira when approved.

## Prerequisites
- Node.js (v18+)
- A Jira Cloud account
- An OpenAI API Key

## Setup

1. **Clone the repository** (or download the source).
2. **Install dependencies**: The startup script will handle this, or you can run `npm install`.
3. **Configure Environment**:
   - Copy `.env.example` to `.env`.
   - Fill in the required values:

   ```bash
   OPENAI_API_KEY=sk-...
   JIRA_BASE_URL=https://your-domain.atlassian.net
   JIRA_EMAIL=your-email@example.com
   JIRA_API_TOKEN=your-jira-api-token
   JIRA_PROJECT_KEY=PROJ
   PORT=3000
   ```

   **How to get credentials:**
   - **OpenAI API Key**: https://platform.openai.com/api-keys
   - **Jira API Token**: https://id.atlassian.com/manage-profile/security/api-tokens
   - **Jira Project Key**: the prefix of your tickets (e.g., if tickets are PROJ-123, key is PROJ).

## Usage

### Start the Server
```bash
./scripts/start.sh
```

### 1. Interactive Chat Mode (Recommended)
The easiest way to plan your project is to use the interactive CLI.

1. Ensure the server is running (`./scripts/start.sh`).
2. In a NEW terminal, run:
   ```bash
   ./scripts/chat.sh
   ```
3. Type your project description, answer the AI's questions, and when you are satisfied, say "Go ahead" or "Create tickets" to trigger the Jira creation.

### 2. Manual API Usage
Alternatively, you can use `curl` commands manually.

#### Plan a Project
Send your project description. The server will return a proposed plan and specific follow-up questions.

```bash
curl -X POST http://localhost:3000/plan \
  -H "Content-Type: application/json" \
  -d '{ "description": "Build a mobile app for tracking water intake with gamification." }'
```

### 2. Refine & Confirm
Send your answers to the follow-up questions. The server will return the final ticket preview.

```bash
curl -X POST http://localhost:3000/confirm \
  -H "Content-Type: application/json" \
  -d '{ "answers": ["Team size is 2 developers", "Timeline is 4 weeks", "Flutter for frontend"] }'
```

### 3. Create Tickets
Once you are happy with the plan returned in step 2, trigger the creation.

```bash
curl -X POST http://localhost:3000/create-jira \
  -H "Content-Type: application/json" \
  -d '{ "confirmation": true }'
```

## Safety & Security
- **Local Execution**: This server runs locally on your machine.
- **Confirmation Gate**: The `create-jira` endpoint will NOT run unless you explicitly send `confirmation: true`. This prevents accidental spamming of your Jira board.
- **Environment Variables**: API keys are stored in `.env` and never committed to git.

