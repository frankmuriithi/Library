# Library of Thoughts — start Django backend (Windows)
Set-Location $PSScriptRoot

if (-not (Test-Path .venv)) {
  Write-Host "Creating virtual environment..."
  python -m venv .venv
  if ($LASTEXITCODE -ne 0) {
    Write-Host "Failed. Install Python 3 from https://www.python.org/downloads/ and tick 'Add to PATH'."
    exit 1
  }
  Write-Host "Installing dependencies..."
  & .\.venv\Scripts\pip.exe install -r requirements.txt
}

& .\.venv\Scripts\Activate.ps1
python manage.py migrate --noinput
python manage.py seed_keeper

Write-Host ""
Write-Host "Django API:   http://127.0.0.1:8000/api/"
Write-Host "Keeper login: keeper@library.local / keeper123"
Write-Host ""
Write-Host "Keep this window open while using the app."
Write-Host ""

python manage.py runserver 8000
