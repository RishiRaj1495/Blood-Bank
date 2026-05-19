@echo off
REM dev.bat — Start both Flask API and Vite dev server on Windows
REM Usage: dev.bat

echo 🩸 BloodBank Dev Server
echo ──────────────────────────────

REM Check .env.local
if not exist ".env.local" (
  echo ⚠️  .env.local not found. Copying from .env.local.example...
  copy .env.local.example .env.local
  echo    Please edit .env.local with your credentials, then re-run.
  pause
  exit /b 1
)

REM Check service account
if not exist "api\serviceAccount.json" (
  echo ⚠️  api\serviceAccount.json not found.
  echo    Download it from Firebase Console → Project Settings → Service Accounts
  pause
  exit /b 1
)

REM Create venv if needed
if not exist "api\venv" (
  echo 📦 Creating Python virtual environment...
  cd api
  python -m venv venv
  cd ..
)

REM Start Flask in new window
echo 🐍 Starting Flask API on :5000...
start "Flask API" cmd /k "cd api && venv\Scripts\activate && pip install -r requirements.txt -q && python index.py"

timeout /t 2 /nobreak >nul

REM Start Vite in new window
echo ⚡ Starting Vite on :5173...
start "Vite Frontend" cmd /k "npm run dev"

echo.
echo ✅ Both servers starting in separate windows!
echo    Frontend : http://localhost:5173
echo    API      : http://localhost:5000/api/health
echo.
pause
