#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(cd -- "$SCRIPT_DIR/.." && pwd)"
SITE_DIR="${1:-$REPO_ROOT/_site}"

for var in R2_ACCOUNT_ID R2_ACCESS_KEY_ID R2_SECRET_ACCESS_KEY R2_BUCKET; do
  if [ -z "${!var:-}" ]; then
    echo "Error: $var is not set." >&2
    exit 1
  fi
done

if ! command -v aws >/dev/null 2>&1; then
  echo "Error: the AWS CLI is required." >&2
  exit 1
fi

export AWS_ACCESS_KEY_ID="$R2_ACCESS_KEY_ID"
export AWS_SECRET_ACCESS_KEY="$R2_SECRET_ACCESS_KEY"
export AWS_DEFAULT_REGION="auto"
export AWS_REQUEST_CHECKSUM_CALCULATION="when_required"
export AWS_RESPONSE_CHECKSUM_VALIDATION="when_required"
export AWS_RETRY_MODE="adaptive"
export AWS_MAX_ATTEMPTS="10"

ENDPOINT="https://$R2_ACCOUNT_ID.r2.cloudflarestorage.com"
BUCKET="s3://$R2_BUCKET"
STAGE="_staging/${GITHUB_RUN_ID:-local}-${GITHUB_RUN_ATTEMPT:-1}"

# Keep the last uploaded Prism instance when Ornithe is down and it could not be generated.
PRISM_ZIP="oneclient/bundles/generated/oneclient-1.8.9-ornithe-multimc.zip"
KEEP=()
[ -f "$SITE_DIR/$PRISM_ZIP" ] || KEEP=(--exclude "$PRISM_ZIP")

retry() {
  local attempt
  for attempt in 1 2 3; do
    "$@" && return 0
    echo "Failed (attempt $attempt): $*" >&2
    sleep $((attempt * 10))
  done
  return 1
}

cleanup() {
  aws s3 rm "$BUCKET/$STAGE" --recursive --endpoint-url "$ENDPOINT" --only-show-errors \
    || echo "Warning: could not remove $BUCKET/$STAGE" >&2
}
trap cleanup EXIT

stage() {
  aws s3 sync "$SITE_DIR" "$BUCKET/$STAGE" \
    --endpoint-url "$ENDPOINT" \
    --no-progress \
    --cache-control "max-age=600" \
    "$@"
}

promote() {
  aws s3 sync "$BUCKET/$STAGE" "$BUCKET" \
    --endpoint-url "$ENDPOINT" \
    --no-progress \
    --copy-props metadata-directive \
    "$@" \
    --exclude "_staging/*" ${KEEP[@]+"${KEEP[@]}"}
}

if ! { retry stage --exclude "*.json" --exclude "*.md" --exclude "*.txt" \
  && retry stage --exclude "*" --include "*.txt" --content-type "text/plain; charset=utf-8" \
  && retry stage --exclude "*" --include "*.md" --content-type "text/markdown; charset=utf-8" \
  && retry stage --exclude "*" --include "*.json" --content-type "application/json; charset=utf-8"; }; then
  echo "Error: upload failed, nothing went live." >&2
  exit 1
fi

echo "Staged $SITE_DIR at $BUCKET/$STAGE, going live"

if ! { retry promote --exclude "*.json" \
  && retry promote --exclude "*" --include "*.json" \
  && retry promote --delete; }; then
  echo "Error: going live failed partway, the live site may be out of sync. Run Force Deploy again." >&2
  exit 1
fi

echo "Deployed $SITE_DIR to R2 bucket $R2_BUCKET"
