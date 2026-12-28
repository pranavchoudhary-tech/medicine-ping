#!/bin/bash
# Runs a command together with the practice database.
# The database lives in .postgres and only this computer can reach it.
cd "$(dirname "$0")/.." || exit 1

[ -f .env ] || sed "s/^LIST_KEY=.*/LIST_KEY=\"$(openssl rand -hex 24)\"/" .env.example > .env
set -a; . ./.env; set +a
[ -n "$TEST" ] && DATABASE_URL="${DATABASE_URL%/*}/medicine_ping_test"   # tests get their own tables

export LC_ALL=en_US.UTF-8   # PostgreSQL on a Mac doesn't start without it
export PRISMA_HIDE_UPDATE_MESSAGE=yes
PATH="/opt/homebrew/opt/postgresql@16/bin:$PATH"

# Port 5478 is the practice database. With another address in .env, nothing is started or stopped here.
[[ "$DATABASE_URL" == *:5478/* ]] && PRACTICE=yes

stop() {
  trap '' HUP INT TERM   # closing a terminal sends more than one signal
  kill "$APP" 2> /dev/null
  wait "$APP" 2> /dev/null
  # Tests can run next to the app. While the app answers on port 4000, it still needs the database.
  [ -n "$PRACTICE" ] && ! nc -z 127.0.0.1 4000 2> /dev/null && pg_ctl -D .postgres -w stop > /dev/null 2>&1
}
trap stop EXIT
trap exit HUP INT TERM

if [ -n "$PRACTICE" ] && ! pg_ctl -D .postgres status > /dev/null 2>&1; then
  [ -d .postgres ] || initdb -D .postgres -U postgres --auth=trust > /dev/null || exit 1
  pg_ctl -D .postgres -l .postgres/log.txt -w \
    -o "-p 5478 -c listen_addresses=127.0.0.1 -c unix_socket_directories=''" start > /dev/null || exit 1
fi

# Adds tables that are new since the last start. Only an error is shown.
output=$(npx prisma migrate deploy 2>&1) || { echo "$output"; exit 1; }

"$@" &
APP=$!
wait "$APP"
