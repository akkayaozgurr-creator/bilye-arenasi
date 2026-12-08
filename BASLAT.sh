#!/bin/sh
cd "$(dirname "$0")" || exit 1
if [ ! -d node_modules ]; then npm install --omit=dev || exit 1; fi
node server.mjs
