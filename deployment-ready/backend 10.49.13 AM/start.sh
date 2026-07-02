#!/bin/bash
# Plesk Startup Script for Backend Server

# Load environment variables
if [ -f .env ]; then
    export $(cat .env | xargs)
fi

# Install dependencies if node_modules doesn't exist
if [ ! -d node_modules ]; then
    echo "Installing dependencies..."
    npm install --legacy-peer-deps
fi

# Generate Prisma client
echo "Generating Prisma client..."
npm run generate

# Start the server
echo "Starting server on port ${PORT:-3001}..."
npm start
