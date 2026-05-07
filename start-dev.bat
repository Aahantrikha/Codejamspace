@echo off
echo 🚀 Starting CodeJam Development Environment
echo ==========================================

echo.
echo 📊 Database: SQLite (file:./codejam.db)
echo 🔧 Backend: http://localhost:3001
echo 🎨 Frontend: http://localhost:5174
echo.

echo Starting backend server...
start "CodeJam Backend" cmd /k "cd app/server && npm run dev"

timeout /t 3 /nobreak > nul

echo Starting frontend server...
start "CodeJam Frontend" cmd /k "cd app && npm run dev"

echo.
echo ✅ Both servers are starting!
echo 📱 Open http://localhost:5174 in your browser
echo 🛑 Press Ctrl+C in each terminal to stop servers
echo.

pause