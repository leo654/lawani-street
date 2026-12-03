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

# Next.js needs Node 20.9+; the content editor (Payload) needs 22.23.5+ or 24.22.3+.
node -e 'const [a,b]=process.versions.node.split(".").map(Number);process.exit(a>20||(a===20&&b>=9)?0:1)' ||
  fail "This site needs Node.js 20.9 or newer (you have $(node -v)). Install the LTS version (24) from https://nodejs.org/."
node -e 'const [a,b,c]=process.versions.node.split(".").map(Number);const ok=a>=27||(a===26&&(b>13||(b===13&&c>=1)))||(a===24&&(b>22||(b===22&&c>=3)))||(a===22&&(b>23||(b===23&&c>=5)));process.exit(ok?0:1)' ||
  fail "The content editor needs Node.js 24 (you have $(node -v)). Install the LTS version from https://nodejs.org/ and try again."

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
