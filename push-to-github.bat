@echo off
echo 🚀 Pushing CodeJam to GitHub
echo ============================

set /p REPO_NAME="Enter repository name (e.g., codejam-platform): "

echo.
echo Setting up remote...
git remote remove origin 2>nul
git remote add origin https://github.com/aahantrikha/%REPO_NAME%.git

echo.
echo Pushing commits...
git push -u origin master

if %ERRORLEVEL% EQU 0 (
    echo.
    echo ✅ SUCCESS! CodeJam pushed to GitHub
    echo 🌐 Repository: https://github.com/aahantrikha/%REPO_NAME%
    echo 📊 Your commits are now visible on your GitHub profile!
    echo.
    echo 📈 Daily commits setup complete for aahantrikha19@gmail.com
) else (
    echo.
    echo ❌ Push failed. Please check:
    echo - Repository exists and is public
    echo - You have push permissions
    echo - Repository name is correct
)

pause