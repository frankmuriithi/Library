#!/usr/bin/env bash
set -e
cd "$(dirname "$0")"
if [ ! -d .venv ]; then
  python3 -m venv .venv
  .venv/bin/pip install -r requirements.txt
fi
source .venv/bin/activate
python manage.py migrate --noinput
python manage.py seed_keeper
echo ""
echo "Django API at http://127.0.0.1:8000/api/"
echo "Keeper login: keeper@library.local / keeper123"
echo ""
python manage.py runserver 8000
