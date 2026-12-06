#!/bin/bash
# Double-click to run the site on this computer. It picks a free port (from 4300),
# installs or updates the project's packages when needed, and opens the browser.

cd "$(dirname "$0")"

fail() {
  echo
  echo "$1"
  read -r -p "Press Return to close this window. "
  exit 1
}

command -v node >/dev/null 2>&1 && command -v npm >/dev/null 2>&1 ||
  fail "Node.js is needed. Install the LTS version (24) from https://nodejs.org/ and try again."

# Payload and Next.js supported Node release lines.
node -e 'const [a,b,c]=process.versions.node.split(".").map(Number);const ok=a>=27||(a===26&&(b>13||(b===13&&c>=1)))||(a===24&&(b>22||(b===22&&c>=3)))||(a===22&&(b>23||(b===23&&c>=5)));process.exit(ok?0:1)' ||
  fail "This project needs Node.js 22.23.5+ in the 22.x line, 24.22.3+ in the 24.x line, or 26.13.1+ (you have $(node -v)). Install Node 24 LTS from https://nodejs.org/ or run nvm install from this project folder."

if [ ! -d node_modules ] || [ package-lock.json -nt node_modules/.package-lock.json ]; then
  echo "Installing the project's packages..."
  npm install || fail "Installing failed."
fi

port=${PORT:-4300}
while lsof -nP -iTCP:"$port" -sTCP:LISTEN >/dev/null 2>&1; do port=$((port + 1)); done

echo
echo "Starting the site at http://localhost:$port"
echo "Edit content at   http://localhost:$port/admin"
echo "Close this window (or press Ctrl+C) to stop it."
echo

# Open the browser once the first page has been built.
(until curl -s -o /dev/null "http://localhost:$port"; do sleep 1; done; open "http://localhost:$port") &

PORT=$port npm run dev
