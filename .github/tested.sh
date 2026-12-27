#!/bin/bash
# Has a pull request already started and checked a game built from exactly these files? Then main need not start it again.
# Prints run=<id of that run> if a finished, successful CI run of a pull request in this repository left the mark tested-<tree>; prints run= if there is none or anything is in doubt.
# Needs GH_TOKEN, GITHUB_REPOSITORY and GITHUB_SHA. A tree is git's fingerprint of every file: the same tree is the same code, data, lock file and workflow.
set -uo pipefail
none() { echo "run="; echo "The game is started and checked here: $1" >&2; exit 0; }
tree=$(gh api "repos/$GITHUB_REPOSITORY/git/commits/$GITHUB_SHA" --jq .tree.sha) || none "this commit cannot be read"
[[ $tree =~ ^[0-9a-f]{40}$ ]] || none "this commit has no tree"
runs=$(gh api "repos/$GITHUB_REPOSITORY/actions/artifacts?name=tested-$tree&per_page=20" --jq '.artifacts[] | select(.expired | not) | .workflow_run | select(.repository_id == .head_repository_id) | .id') || none "the marks cannot be read"
for run in $runs; do
  gh api "repos/$GITHUB_REPOSITORY/actions/runs/$run" --jq 'select(.conclusion == "success" and .event == "pull_request" and .path == ".github/workflows/ci.yml") | .id' | grep -qx "$run" || continue
  echo "run=$run"; echo "Started and checked already in run $run, tree $tree" >&2; exit 0
done
none "no pull request has tested tree $tree"
