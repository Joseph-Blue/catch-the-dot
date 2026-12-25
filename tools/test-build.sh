#!/usr/bin/env bash
set -eu
node tools/publish.mjs
node tools/inspect.mjs "$@"
