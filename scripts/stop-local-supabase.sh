#!/usr/bin/env bash
set -euo pipefail

if ! command -v supabase >/dev/null 2>&1; then
  echo "Supabase CLI is not installed." >&2
  exit 1
fi

supabase stop
echo "Local Supabase services stopped. Local database data is preserved until the next db reset."
