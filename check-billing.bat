@echo off
echo Checking billing status...
gcloud billing accounts list
echo.
echo If OPEN shows "True", billing is active and you can deploy!
echo If OPEN shows "False", you need to reactivate billing first.
pause