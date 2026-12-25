#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
suite=${1:?integration, e2e or all}
shift
TEST_RUN_ID=$(node -p 'crypto.randomUUID()')
TEST_ROOT=$(cd .. && pwd -P)
export TEST_ROOT TEST_RUN_ID
# In the Dev Container Docker resolves bind mounts on the host.
if [[ -f /.dockerenv ]]; then
    TEST_ROOT=$(docker inspect --format '{{range .Mounts}}{{if eq .Destination "/workspace"}}{{.Source}}{{end}}{{end}}' "$(hostname)")
    test -n "$TEST_ROOT"
fi
compose=(docker compose --env-file /dev/null -f test/compose.yaml -p "ak-test-$TEST_RUN_ID")
case "$suite" in
    integration) ;;
    all|e2e) compose+=(--profile e2e) ;;
    *) exit 2 ;;
esac
runner="ak-test-$TEST_RUN_ID-runner"
cleanup() {
    docker rm -fv "$runner" >/dev/null 2>&1 || true
    "${compose[@]}" --profile runner down -v --timeout 3
}
trap cleanup EXIT
trap 'exit 130' INT TERM
"${compose[@]}" up -d --wait --wait-timeout 150

"${compose[@]}" run -d --no-deps -T --name "$runner" -e AK_TEST_SUITE="$suite" runner sh -ec '
    mkdir -p node_modules
    cp -a /deps/* node_modules/
    node ../node_modules/prisma/build/index.js migrate deploy
    node ../node_modules/prisma/build/index.js migrate diff --from-config-datasource --to-schema prisma/models --exit-code
    # npm may hoist Vitest to the workspace root on a clean install.
    vitest_dir=$(dirname "$(node -p "require.resolve(\"vitest/package.json\")")")
    exec node "$vitest_dir/vitest.mjs" run --no-color "$@"
' sh "$@"
docker logs -f "$runner"
status=$(docker wait "$runner")
if [[ " $* " == *" --coverage "* ]]; then
    mkdir -p coverage
    docker cp "$runner:/suite/backend/coverage/." coverage/
fi
exit "$status"
