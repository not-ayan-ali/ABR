#!/bin/sh
# Tests schema.sql on an EMPTY scratch PostgreSQL database (never your real project).
# Usage: supabase/tests/run.sh postgresql://user@localhost/scratch_db
set -eu
cd "$(dirname "$0")"
run() { psql "$1" -X -q -v ON_ERROR_STOP=1 -f "$2" -o /dev/null; }
run "$1" supabase_stub.sql
run "$1" ../schema.sql
run "$1" ../schema.sql # it must be safe to run twice
run "$1" security_test.sql
