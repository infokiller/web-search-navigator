#!/usr/bin/env bash

# Build a temporary Safari web extension for testing on macOS.
set -euo pipefail

yarn build --env production

bin=build/safari
mkdir -p "$bin"
obj=$(mktemp -d "$bin/obj.XXXXXX")
trap 'rm -rf "$obj"' EXIT

node tools/prepare-safari.js "$obj"

# Keep entry order, timestamps and permissions stable across builds.
export LC_ALL=C TZ=UTC
chmod 644 "$obj"/*
touch -t 200001010000 "$obj"/*
zip -qXj "$obj/package.zip" "$obj"/*
mv "$obj/package.zip" "$bin/package.zip"
echo "Created $bin/package.zip"
