#!/bin/bash

# Set your admin password here
export ADMIN_PASSWORD="${ADMIN_PASSWORD:-admin}"

# Optional: Set session secret for better security
export ADMIN_SESSION_SECRET="${ADMIN_SESSION_SECRET:-dev-secret-change-me}"

# Start the development server
npm run dev

