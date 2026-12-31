#!/usr/bin/env bash
# Checks pending free-subdomain requests for the Krishna's Projects hub and
# attaches any approved domain to GitHub Pages. One repo per domain (GitHub
# Pages allows a single custom domain per repo). Safe to run repeatedly.
set -uo pipefail

OWNER=royk6376-eng
SITE_SRC=index.html
SUMMARY=${GITHUB_STEP_SUMMARY:-/dev/null}

if [ -z "${GH_TOKEN:-}" ]; then
  echo "GH_TOKEN secret (DOMAIN_BOT_TOKEN) is missing" >&2
  exit 1
fi

log() { echo "$*"; echo "$*" >> "$SUMMARY"; }

cname_ok() { # CNAME points at our GitHub Pages origin
  curl -s -m 15 "https://dns.google/resolve?name=$1&type=CNAME" | grep -qi "royk6376-eng.github.io"
}

a_record() { # domain has an A record (Cloudflare-proxied)
  curl -s -m 15 "https://dns.google/resolve?name=$1&type=A" | grep -q '"type":1'
}

ensure_repo() { # repo - create it with index.html via the contents API
  local repo=$1 name
  if gh api "repos/$OWNER/$repo" >/dev/null 2>&1; then return 0; fi
  gh repo create "$OWNER/$repo" --public --description "Krishna's Projects hub" >/dev/null 2>&1 || true
  name=$(gh api -X PUT "repos/$OWNER/$repo/contents/index.html" \
    -f message="Initial hub page" \
    -f content="$(base64 -w0 "$SITE_SRC")" \
    -f branch=main --jq .content.name 2>/dev/null || true)
  if [ "$name" = "index.html" ]; then
    log "$repo: created with index.html"
  else
    log "$repo: could not create yet (will retry)"
    return 1
  fi
}

ensure_pages() { # repo - enable Pages from main / if not enabled
  local repo=$1
  if ! gh api "repos/$OWNER/$repo/pages" >/dev/null 2>&1; then
    printf '{"source":{"branch":"main","path":"/"}}' | gh api -X POST "repos/$OWNER/$repo/pages" --input - >/dev/null 2>&1 || true
    log "$repo: requested Pages enable"
  fi
}

finalize() { # key pr_repo pr_num domain pages_repo
  local key=$1 prrepo=$2 prnum=$3 domain=$4 repo=$5 state cname code content fsha
  state=$(gh pr view "$prnum" --repo "$prrepo" --json state --jq .state 2>/dev/null || true)
  if [ "$state" = "MERGED" ]; then
    cname_ok "$domain" || { log "$key: PR merged, waiting for CNAME of $domain"; return 0; }
  elif [ "$key" = "omnexlab" ]; then
    a_record "$domain" || { log "$key: DNS not live yet"; return 0; }
  else
    log "$key: PR $prrepo#$prnum state=${state:-unknown}, not merged yet"
    return 0
  fi
  ensure_repo "$repo" || return 0
  ensure_pages "$repo"
  cname=$(gh api "repos/$OWNER/$repo/pages" --jq '.cname // empty' 2>/dev/null || true)
  if [ "$cname" != "$domain" ]; then
    content=$(printf '%s\n' "$domain" | base64 -w0)
    fsha=$(gh api "repos/$OWNER/$repo/contents/CNAME" --jq .sha 2>/dev/null || true)
    if [ -n "$fsha" ]; then
      gh api -X PUT "repos/$OWNER/$repo/contents/CNAME" -f message="Set CNAME for $domain" -f content="$content" -f sha="$fsha" -f branch=main >/dev/null 2>&1 || true
    else
      gh api -X PUT "repos/$OWNER/$repo/contents/CNAME" -f message="Set CNAME for $domain" -f content="$content" -f branch=main >/dev/null 2>&1 || true
    fi
    gh api -X PUT "repos/$OWNER/$repo/pages" -f cname="$domain" >/dev/null 2>&1 || true
    log "$key: set custom domain $domain on $repo"
  fi
  gh api -X PUT "repos/$OWNER/$repo/pages" -F https_enforced=true >/dev/null 2>&1 || true
  code=$(curl -s -o /dev/null -w '%{http_code}' -m 20 -L "https://$domain/")
  log "$key: https://$domain/ -> HTTP $code"
}

finalize rweb     katorlys/rweb.site          347 krisnasproject.rweb.site     krisnas-rweb
finalize foong    Pokymon/foo.ng              428 krisnasproject.foo.ng        krisnas-foo-ng
finalize ownsit   domainsproject/register     283 krisnasproject.owns.it.com   krisnas-owns-it-com
finalize isaceo   HisokaLabs/open-subdomains  55  krisnasproject.is-a.ceo      krisnas-is-a-ceo
finalize creepers creepersbs/register         191 krisnasproject.creepers.sbs  krisnas-creepers-sbs
finalize omnexlab intuinode/omnexlab-registry 4   krisnasproject.omnexlab.site krisnas-omnexlab
