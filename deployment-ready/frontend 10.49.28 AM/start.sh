#!/bin/bash
# Plesk Startup Script for Frontend Server

# Load environment variables
if [ -f .env ]; then
    export $(cat .env | xargs)
fi

# Install dependencies if node_modules doesn't exist
if [ ! -d node_modules ]; then
    echo "Installing dependencies..."
    npm install --legacy-peer-deps
fi

# Build the application
echo "Building production bundle..."
npm run build

# If dist folder exists, start serving it
if [ -d dist ]; then
    echo "Starting frontend server on port 5173..."
    npm install -g serve 2>/dev/null || sudo npm install -g serve
    serve -s dist -l 5173
else
    echo "Error: Build failed. dist folder not found."
    exit 1
fi
