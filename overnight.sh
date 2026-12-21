#!/usr/bin/env bash
# Unattended 6+ hour run: one timestamped audit cycle per minute,
# a full crew pass every 15 cycles. Log: runs/overnight-<date>.jsonl
set -euo pipefail
cd "$(dirname "$0")"
exec node src/shift.mjs overnight --hours "${HOURS:-6.1}" --interval-min 1 "${1:-.}"
