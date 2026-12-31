#!/usr/bin/env bash
# Publish the current commit, but only after GitHub has run every check on it.
# main is live within a minute, and the full set of checks is too heavy for somebody's laptop.
set -euo pipefail
sha=$(git rev-parse HEAD) branch=check/$(git rev-parse --short=12 HEAD)
git push -q origin "$sha:refs/heads/$branch"
run=
for _ in {1..12}; do
    sleep 5
    run=$(gh run list --workflow check --branch "$branch" --commit "$sha" --json databaseId --jq '.[0].databaseId // empty')
    if [[ -n "$run" ]]; then break; fi
done
if [[ -z "$run" ]]; then echo "GitHub started no check for $branch." >&2; exit 1; fi
if ! gh run watch "$run" --exit-status --interval 30 >/dev/null; then
    echo "The check failed, so nothing was published. Read it with: gh run view $run --log-failed" >&2
    exit 1
fi
git push -q origin "$sha:refs/heads/main"
git push -q origin --delete "$branch"
echo "Published ${sha:0:7}."
