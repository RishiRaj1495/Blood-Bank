#!/usr/bin/env bash
# dev.sh — Start both Flask API and Vite dev server in one terminal
# Usage: chmod +x dev.sh && ./dev.sh

set -e

RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m'

echo -e "${RED}🩸 BloodBank Dev Server${NC}"
echo "──────────────────────────────"

# Check .env.local
if [ ! -f ".env.local" ]; then
  echo -e "${YELLOW}⚠️  .env.local not found. Copying from .env.local.example…${NC}"
  cp .env.local.example .env.local
  echo -e "${YELLOW}   Please edit .env.local with your credentials, then re-run.${NC}"
  exit 1
fi

# Check service account
if [ ! -f "api/serviceAccount.json" ]; then
  echo -e "${YELLOW}⚠️  api/serviceAccount.json not found.${NC}"
  echo "   Download it from Firebase Console → Project Settings → Service Accounts"
  exit 1
fi

# Check Python venv
if [ ! -d "api/venv" ]; then
  echo -e "${YELLOW}📦 Creating Python virtual environment…${NC}"
  cd api && python3 -m venv venv && cd ..
fi

# Start Flask in background
echo -e "${GREEN}🐍 Starting Flask API on :5000…${NC}"
(
  source api/venv/bin/activate 2>/dev/null || source api/venv/Scripts/activate 2>/dev/null
  pip install -r api/requirements.txt -q
  cd api
  python index.py
) &
FLASK_PID=$!

sleep 1

# Start Vite
echo -e "${GREEN}⚡ Starting Vite on :5173…${NC}"
npm run dev &
VITE_PID=$!

echo ""
echo -e "${GREEN}✅ Both servers running!${NC}"
echo -e "   Frontend : http://localhost:5173"
echo -e "   API      : http://localhost:5000/api/health"
echo ""
echo "Press Ctrl+C to stop both servers."

# Cleanup on exit
trap "kill $FLASK_PID $VITE_PID 2>/dev/null; echo 'Servers stopped.'" EXIT INT TERM

wait
