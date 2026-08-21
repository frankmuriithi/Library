@echo off
cd /d "%~dp0"

if not exist .venv (
  echo Creating virtual environment...
  python -m venv .venv
  if errorlevel 1 (
    echo Failed to create venv. Is Python installed and on PATH?
    pause
    exit /b 1
  )
  echo Installing dependencies...
  call .venv\Scripts\pip install -r requirements.txt
  if errorlevel 1 (
    echo pip install failed.
    pause
    exit /b 1
  )
)

call .venv\Scripts\activate.bat
python manage.py migrate --noinput
python manage.py seed_keeper

echo.
echo Django API:  http://127.0.0.1:8000/api/
echo Keeper login: keeper@library.local / keeper123
echo.
echo Keep this window open while using the app.
echo.

python manage.py runserver 8000
pause
