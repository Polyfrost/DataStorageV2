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

PUBLIC_HOST="data-v2.polyfrost.org"
ENDPOINT="https://$R2_ACCOUNT_ID.r2.cloudflarestorage.com"
BUCKET="s3://$R2_BUCKET"
STAGING="$BUCKET/_staging/"
STAGE_PREFIX="_staging/${GITHUB_RUN_ID:-local}-${GITHUB_RUN_ATTEMPT:-1}/"
STAGE="$BUCKET/$STAGE_PREFIX"

# Keep the last uploaded Prism instance when Ornithe is down and it could not be generated.
PRISM_ZIP="oneclient/bundles/generated/oneclient-1.8.9-ornithe-multimc.zip"

retry() {
  local attempt
  for attempt in 1 2 3; do
    "$@" && return 0
    echo "Failed (attempt $attempt): $*" >&2
    sleep $((attempt * 10))
  done
  return 1
}

clear_staging() {
  aws s3 rm "$STAGING" --recursive --endpoint-url "$ENDPOINT" --only-show-errors \
    || echo "Warning: could not clear $STAGING" >&2
}

stage() {
  aws s3 sync "$SITE_DIR" "$STAGE" \
    --endpoint-url "$ENDPOINT" \
    --no-progress \
    --cache-control "max-age=600" \
    "$@"
}

copy_live() {
  retry aws s3api copy-object \
    --bucket "$R2_BUCKET" \
    --key "$1" \
    --copy-source "$R2_BUCKET/$STAGE_PREFIX$1" \
    --endpoint-url "$ENDPOINT" >/dev/null \
    && echo "live: $1"
}

promote() {
  (cd "$SITE_DIR" && find . -type f "$@" -printf '%P\0') \
    | xargs -0 -r -P 8 -n 1 bash -c 'copy_live "$1"' _
}

list_live() {
  aws s3api list-objects-v2 \
    --bucket "$R2_BUCKET" \
    --endpoint-url "$ENDPOINT" \
    --query 'Contents[].[Key,Size]' \
    --output text
}

remove_stale() {
  local live site missing key
  live="$(retry list_live)" || return 1
  live="$(grep $'\t' <<<"$live" | grep -v '^_staging/' | LC_ALL=C sort || true)"
  site="$(cd "$SITE_DIR" && find . -type f -printf '%P\t%s\n' | LC_ALL=C sort)"
  missing="$(LC_ALL=C comm -23 <(printf '%s\n' "$site") <(printf '%s\n' "$live") | sed '/^$/d')"
  if [ -n "$missing" ]; then
    echo "Error: these files are missing or the wrong size on the live site, so nothing was deleted:" >&2
    echo "$missing" >&2
    return 1
  fi
  while IFS= read -r key <&3; do
    [ -n "$key" ] && [ "$key" != "$PRISM_ZIP" ] || continue
    retry aws s3 rm "$BUCKET/$key" --endpoint-url "$ENDPOINT" || return 1
  done 3< <(LC_ALL=C comm -13 <(cut -f1 <<<"$site") <(cut -f1 <<<"$live"))
}

# Bundles are overwritten at the same URL, so a cached one would fail the SHA-1 in fresh metadata.
# Never fails the deploy: the files are already live and cached copies expire on their own.
purge_cache() {
  if [ -z "${CLOUDFLARE_ZONE_ID:-}" ] || [ -z "${CLOUDFLARE_PURGE_TOKEN:-}" ]; then
    echo "::warning::CLOUDFLARE_ZONE_ID or CLOUDFLARE_PURGE_TOKEN is not set, skipping the cache purge" >&2
    return 0
  fi
  if curl -fsS --retry 3 --max-time 30 -o /dev/null \
    "https://api.cloudflare.com/client/v4/zones/$CLOUDFLARE_ZONE_ID/purge_cache" \
    -H "Authorization: Bearer $CLOUDFLARE_PURGE_TOKEN" \
    --json "{\"hosts\":[\"$PUBLIC_HOST\"]}"; then
    echo "Purged the cache for $PUBLIC_HOST"
  else
    echo "::warning::Could not purge the cache for $PUBLIC_HOST, old files may be served until they expire" >&2
  fi
}

clear_staging
trap clear_staging EXIT
export -f retry copy_live
export R2_BUCKET STAGE_PREFIX ENDPOINT

if ! { retry stage --exclude "*.json" --exclude "*.md" --exclude "*.txt" \
  && retry stage --exclude "*" --include "*.txt" --content-type "text/plain; charset=utf-8" \
  && retry stage --exclude "*" --include "*.md" --content-type "text/markdown; charset=utf-8" \
  && retry stage --exclude "*" --include "*.json" --content-type "application/json; charset=utf-8"; }; then
  echo "Error: upload failed, nothing went live." >&2
  exit 1
fi

echo "Staged $SITE_DIR at $STAGE, going live"

live_ok=1
promote ! -name "*.json" || live_ok=0
promote -name "*.json" || live_ok=0
purge_cache
if [ "$live_ok" = 0 ]; then
  echo "Error: some files failed to go live, see above. Old files were kept. Run Force Deploy again." >&2
  exit 1
fi

if ! remove_stale; then
  echo "Error: removing old files failed. The new files are live. Run Force Deploy again to finish." >&2
  exit 1
fi

echo "Deployed $SITE_DIR to R2 bucket $R2_BUCKET"
