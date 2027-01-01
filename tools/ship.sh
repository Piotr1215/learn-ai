#!/usr/bin/env bash
# Publish the current commit, but only after GitHub has run every check on it.
# main is live within a minute, and the full set of checks is too heavy for somebody's laptop.
set -euo pipefail
sha=$(git rev-parse HEAD)
branch=check/$sha
candidate=(--workflow check.yml --event push --branch "$branch" --commit "$sha" --limit 1)
git push -q origin "$sha:refs/heads/$branch"
run=
for _ in {1..12}; do
    sleep 5
    run=$(gh run list "${candidate[@]}" --json databaseId --jq '.[0].databaseId // empty')
    if [[ -n "$run" ]]; then break; fi
done
if [[ -z "$run" ]]; then echo "GitHub started no check for $branch." >&2; exit 1; fi
echo "Checking $sha in GitHub Actions run $run."
if ! gh run watch "$run" --exit-status --interval 15 >/dev/null; then
    echo "The check failed, so nothing was published. Read it with: gh run view $run --log-failed" >&2
    exit 1
fi
# Do not publish if a more recent run replaced this one or the result is still pending.
passed=$(gh run list "${candidate[@]}" --json databaseId,status,conclusion \
    --jq '.[0] | select(.status == "completed" and .conclusion == "success") | .databaseId')
if [[ "$passed" != "$run" ]]; then echo "The latest candidate has not passed." >&2; exit 1; fi
git push -q origin "$sha:refs/heads/main"
echo "Published ${sha:0:7}."
