#!/bin/bash
# Standalone cleanup script to free up disk space
echo "Stopping any running processes..."
pkill -f next || true

echo "Deleting space-heavy directories..."
rm -rf .next
rm -rf node_modules
rm -rf .next/cache
rm -rf package-lock.json

echo "Cleanup complete. Your disk should now have enough space."
echo "You can now run 'npm install' to rebuild your environment."
