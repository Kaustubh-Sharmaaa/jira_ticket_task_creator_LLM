#!/bin/bash

# Check if node_modules exists
if [ ! -d "node_modules" ]; then
  echo "Node modules not found. Installing..."
  npm install
fi

# Start the server
echo "Starting Jira Autopilot Server..."
node src/server.js
