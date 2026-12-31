#!/usr/bin/env node
// Cloud Runner — runs on GitHub Actions so project checks and follow-ups keep
// working even when the owner's phone / Termux is offline.
//
// What it does each run (idempotent, safe to repeat):
//   1. Verifies the live BengalAssist site: pages, 21 module routes, assets,
//      manifest, service worker, 404 handling.
//   2. Converges GitHub Pages settings for the custom domain (cname, HTTPS
//      enforcement once GitHub has issued the certificate).
//   3. Reports the status of pending free-subdomain registrations (the
//      Domain watch workflow finalizes them when upstream merges + DNS land).
//   4. Reports owner-gated blockers (Supabase repo variables, founder portrait).
//   5. Saves the result to a GitHub issue labelled "cloud-runner", the job
//      summary, and an artifact, so the next Cloud Run resumes from this state.
//
// Exit code is non-zero only when the live site check fails.

import fs from "node:fs";

const OWNER = "royk6376-eng";
const REPO = "krisnasproject";
const DOMAIN = "krisnasproject.omnexlab.site";
const SITE = `https://${DOMAIN}`;
const TOKEN = process.env.GH_TOKEN || process.env.GITHUB_TOKEN || "";
const API = "https://api.github.com";
const RUN_URL = process.env.GITHUB_SERVER_URL && process.env.GITHUB_RUN_ID
  ? `${process.env.GITHUB_SERVER_URL}/${process.env.GITHUB_REPOSITORY}/actions/runs/${process.env.GITHUB_RUN_ID}`
  : "";
const SUMMARY_FILE = process.env.GITHUB_STEP_SUMMARY || "";
const LABEL = "cloud-runner";
const ISSUE_TITLE = "Cloud Runner — KrisnasProject status";

const PENDING = [
  { key: "rweb", prRepo: "katorlys/rweb.site", prNum: 347, domain: "krisnasproject.rweb.site", pagesRepo: "krisnas-rweb" },
  { key: "foong", prRepo: "Pokymon/foo.ng", prNum: 428, domain: "krisnasproject.foo.ng", pagesRepo: "krisnas-foo-ng" },
  { key: "ownsit", prRepo: "domainsproject/register", prNum: 283, domain: "krisnasproject.owns.it.com", pagesRepo: "krisnas-owns-it-com" },
  { key: "isaceo", prRepo: "HisokaLabs/open-subdomains", prNum: 55, domain: "krisnasproject.is-a.ceo", pagesRepo: "krisnas-is-a-ceo" },
  { key: "creepers", prRepo: "creepersbs/register", prNum: 191, domain: "krisnasproject.creepers.sbs", pagesRepo: "krisnas-creepers-sbs" },
  { key: "omnexlab", prRepo: "intuinode/omnexlab-registry", prNum: 4, domain: DOMAIN, pagesRepo: REPO, dnsOnly: true },
];

const notes = [];
const actions = [];

async function api(path, opts = {}) {
  const res = await fetch(API + path, {
    ...opts,
    headers: {
      Accept: "application/vnd.github+json",
      Authorization: `Bearer ${TOKEN}`,
      "X-GitHub-Api-Version": "2022-11-28",
      "User-Agent": "krisnasproject-cloud-runner",
      ...(opts.body ? { "Content-Type": "application/json" } : {}),
      ...(opts.headers || {}),
    },
    signal: AbortSignal.timeout(20000),
  });
  let body = null;
  const text = await res.text();
  try { body = text ? JSON.parse(text) : null; } catch { body = text; }
  return { ok: res.ok, status: res.status, body };
}

function getText(url, timeoutMs = 15000) {
  return fetch(url, {
    redirect: "follow",
    signal: AbortSignal.timeout(timeoutMs),
    headers: { "User-Agent": "krisnasproject-cloud-runner" },
  });
}

async function checkUrl(url, marker) {
  try {
    const res = await getText(url);
    const text = await res.text();
    const ok = res.status === 200 && (!marker || marker.test(text));
    return { url, status: res.status, ok, len: text.length, text };
  } catch (e) {
    return { url, status: 0, ok: false, error: String(e?.message || e).slice(0, 120) };
  }
}

async function doh(name, type) {
  try {
    const res = await getText(`https://dns.google/resolve?name=${encodeURIComponent(name)}&type=${type}`, 12000);
    const j = await res.json();
    return Array.isArray(j.Answer) ? j.Answer : [];
  } catch {
    return [];
  }
}

// ---------------------------------------------------------------- live site
async function checkLive() {
  const pages = [
    ["/", /BengalAssist/],
    ["/tools/", /All services|BengalAssist/i],
    ["/assistant/", /Assistant/i],
    ["/login/", /Sign in|Welcome back/i],
    ["/about/", /BengalAssist/i],
    ["/privacy/", /Privacy/i],
    ["/terms/", /Terms/i],
    ["/contact/", /Contact/i],
    ["/manifest.webmanifest", /BengalAssist/],
    ["/sw.js", /fetch/],
    ["/sitemap.xml", /<urlset/],
    ["/images/owner-portrait.svg", /svg/],
  ];
  const results = await Promise.all(pages.map(([p, marker]) => checkUrl(SITE + p, marker)));
  const failures = results.filter((r) => !r.ok).map((r) => `${r.url.replace(SITE, "")} -> ${r.status}${r.error ? " " + r.error : ""}`);

  // 404 handling
  const notFound = await getText(SITE + "/__cloud-runner-missing-page__/").catch(() => null);
  if (!notFound || notFound.status !== 404) failures.push(`404 page -> ${notFound ? notFound.status : "request failed"}`);

  // 21 modules discovered from /tools/
  const toolsHtml = results.find((r) => r.url === SITE + "/tools/")?.text || "";
  const slugs = [...new Set([...toolsHtml.matchAll(/\/tools\/([a-z0-9-]+)\//g)].map((m) => m[1]))].sort();
  if (slugs.length !== 21) failures.push(`/tools/ lists ${slugs.length} modules (expected 21)`);
  const modResults = await Promise.all(slugs.map((s) => checkUrl(`${SITE}/tools/${s}/`, /BengalAssist/)));
  for (const r of modResults) if (!r.ok) failures.push(`${r.url.replace(SITE, "")} -> ${r.status}`);

  // static assets referenced by the home page
  const homeHtml = results.find((r) => r.url === SITE + "/")?.text || "";
  const assets = [...new Set([...homeHtml.matchAll(/\/_next\/static\/[A-Za-z0-9_./-]+\.(?:js|css)/g)].map((m) => m[0]))].slice(0, 6);
  const assetResults = await Promise.all(assets.map((a) => getText(SITE + a).then((r) => ({ a, status: r.status })).catch(() => ({ a, status: 0 }))));
  for (const r of assetResults) if (r.status !== 200) failures.push(`asset ${r.a} -> ${r.status}`);

  return {
    ok: failures.length === 0,
    checkedPages: results.length,
    moduleCount: slugs.length,
    checkedAssets: assetResults.length,
    failures,
  };
}

// ------------------------------------------------------------- pages config
async function checkPages() {
  const info = { domain: DOMAIN, ok: false, changes: [] };
  let p = await api(`/repos/${OWNER}/${REPO}/pages`);
  if (!p.ok) {
    info.error = `GET pages -> ${p.status}`;
    return info;
  }
  info.buildType = p.body.build_type;
  info.cname = p.body.cname;
  info.httpsEnforced = p.body.https_enforced;
  info.status = p.body.status;

  // Ensure custom domain (only needed if it drifted away).
  if (p.body.cname !== DOMAIN) {
    const put = await api(`/repos/${OWNER}/${REPO}/pages`, { method: "PUT", body: JSON.stringify({ cname: DOMAIN }) });
    if (put.ok) {
      actions.push(`Restored custom domain ${DOMAIN} on ${REPO}`);
      info.cname = DOMAIN;
    } else {
      notes.push(`Could not restore custom domain yet: ${put.status} ${put.body?.message || ""}`);
    }
  }

  // Enable HTTPS enforcement once GitHub has issued the certificate.
  if (!p.body.https_enforced) {
    const put = await api(`/repos/${OWNER}/${REPO}/pages`, { method: "PUT", body: JSON.stringify({ https_enforced: true }) });
    if (put.ok) {
      actions.push("Enabled HTTPS enforcement for the custom domain");
      info.httpsEnforced = true;
    } else {
      info.httpsPending = put.body?.message || `HTTP ${put.status}`;
    }
  }

  // Latest deploy workflow result.
  const runs = await api(`/repos/${OWNER}/${REPO}/actions/workflows/deploy.yml/runs?per_page=1`);
  if (runs.ok && runs.body?.workflow_runs?.length) {
    const r = runs.body.workflow_runs[0];
    info.lastDeploy = { status: r.status, conclusion: r.conclusion, updatedAt: r.updated_at, url: r.html_url };
  }

  const a = await doh(DOMAIN, "A");
  const cname = await doh(DOMAIN, "CNAME");
  info.dns = { a: a.length > 0, cname: cname.some((x) => /royk6376-eng\.github\.io/i.test(x.data || "")) };

  info.ok = info.cname === DOMAIN && info.buildType === "workflow" && !info.dns.error;
  return info;
}

// ---------------------------------------------------------- pending domains
async function checkPending() {
  const rows = [];
  for (const x of PENDING) {
    const row = { key: x.key, domain: x.domain, repo: x.pagesRepo, pr: `${x.prRepo}#${x.prNum}` };
    if (!x.dnsOnly) {
      const pr = await api(`/repos/${x.prRepo}/pulls/${x.prNum}`);
      row.prState = pr.ok ? pr.body.state : "unknown";
    } else {
      row.prState = "issue";
    }
    const cname = await doh(x.domain, "CNAME");
    const a = await doh(x.domain, "A");
    row.cnameOk = cname.some((z) => /royk6376-eng\.github\.io/i.test(z.data || ""));
    row.aRecord = a.length > 0;
    if (x.pagesRepo === REPO) {
      row.pagesCname = DOMAIN;
    } else {
      const pg = await api(`/repos/${OWNER}/${x.pagesRepo}/pages`);
      row.pagesCname = pg.ok ? pg.body.cname || "" : "";
    }
    const live = await getText(`https://${x.domain}/`).then((r) => r.status).catch(() => 0);
    row.http = live;
    row.live = live >= 200 && live < 400;
    const dnsReady = x.dnsOnly ? row.aRecord : row.prState === "MERGED" && row.cnameOk;
    row.stage = row.live ? "LIVE" : dnsReady ? "DNS ready — finalizing" : row.prState === "MERGED" ? "Merged — waiting for DNS" : row.prState === "CLOSED" ? "Closed" : "Waiting for upstream";
    rows.push(row);
  }
  return rows;
}

// ------------------------------------------------------------ owner blockers
async function checkBlockers() {
  const out = { supabaseVars: {}, varsError: null, portraitPresent: false, supabaseFiles: {} };
  const vars = await api(`/repos/${OWNER}/${REPO}/actions/variables?per_page=30`);
  if (vars.ok) {
    const names = new Set((vars.body?.variables || []).map((v) => v.name));
    for (const k of ["NEXT_PUBLIC_SUPABASE_URL", "NEXT_PUBLIC_SUPABASE_ANON_KEY", "NEXT_PUBLIC_ADMIN_EMAILS", "NEXT_PUBLIC_SITE_URL"]) {
      out.supabaseVars[k] = names.has(k);
    }
  } else {
    out.varsError = `${vars.status} ${vars.body?.message || ""}`.trim();
  }
  const portrait = await api(`/repos/${OWNER}/${REPO}/contents/public/images/owner-portrait.png`);
  out.portraitPresent = portrait.ok;
  for (const [name, path] of [["schema", "supabase/schema.sql"], ["aiFunction", "supabase/functions/ai/index.ts"], ["deployWorkflow", ".github/workflows/deploy.yml"]]) {
    const r = await api(`/repos/${OWNER}/${REPO}/contents/${path}`);
    out.supabaseFiles[name] = r.ok;
  }
  return out;
}

// -------------------------------------------------------------- status issue
function renderMarkdown(s) {
  const L = [];
  L.push(`## KrisnasProject — Cloud Runner status`);
  L.push("");
  L.push(`Updated: **${s.updatedAt}**${s.runUrl ? ` · [workflow run](${s.runUrl})` : ""} · commit \`${s.sha || "unknown"}\``);
  L.push("");
  L.push(`**Overall: ${s.overall}**`);
  L.push("");
  L.push(`### 1. Live site — BengalAssist (${SITE})`);
  L.push(s.live.ok ? `- ✅ All ${s.live.checkedPages} pages, ${s.live.moduleCount} module routes, 404 page and ${s.live.checkedAssets} sampled assets respond correctly.` : `- ❌ ${s.live.failures.length} failure(s):`);
  for (const f of s.live.failures) L.push(`  - ${f}`);
  L.push("");
  L.push(`### 2. GitHub Pages & custom domain`);
  L.push(`- build type: \`${s.pages.buildType}\` · cname: \`${s.pages.cname || "(none)"}\` · https enforced: \`${s.pages.httpsEnforced}\``);
  L.push(`- DNS: ${s.pages.dns}${s.pages.httpsPending ? ` · HTTPS enforcement pending: ${s.pages.httpsPending}` : ""}`);
  if (s.pages.lastDeploy) L.push(`- last deploy workflow: ${s.pages.lastDeploy.conclusion || s.pages.lastDeploy.status} (${s.pages.lastDeploy.updatedAt})`);
  L.push("");
  L.push(`### 3. Free subdomains`);
  L.push(`| Key | Domain | Request | State | DNS | Site |`);
  L.push(`| --- | --- | --- | --- | --- | --- |`);
  for (const r of s.pending) {
    L.push(`| ${r.key} | ${r.domain} | ${r.pr} | ${r.prState} | A:${r.aRecord ? "yes" : "no"} CNAME:${r.cnameOk ? "yes" : "no"} | ${r.http || "—"} ${r.live ? "✅" : ""} |`);
  }
  L.push("");
  L.push(`### 4. Waiting on owner action`);
  const vars = s.blockers.supabaseVars;
  const supaReady = vars.NEXT_PUBLIC_SUPABASE_URL && vars.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  L.push(`- [${supaReady ? "x" : " "}] Supabase project + Actions variables (URL + anon key) — ${supaReady ? "configured" : "not configured; site runs in demo mode"}${s.blockers.varsError ? ` (could not read variables: ${s.blockers.varsError})` : ""}`);
  L.push(`- [${s.blockers.portraitPresent ? "x" : " "}] Founder portrait at \`public/images/owner-portrait.png\` — ${s.blockers.portraitPresent ? "present" : "not present; placeholder is shown"}`);
  L.push(`- [${s.blockers.supabaseFiles.schema && s.blockers.supabaseFiles.aiFunction ? "x" : " "}] Supabase schema + \`ai\` Edge Function code committed (ready to deploy once Supabase is connected)`);
  L.push("");
  L.push(`### 5. What runs automatically`);
  L.push(`- **Domain watch** — every 20 min: checks pending free-subdomain PRs/DNS and attaches approved domains to their krisnas-* Pages repo.`);
  L.push(`- **Cloud runner** (this workflow) — every 30 min: re-checks the live site, converges Pages settings (custom domain, HTTPS when the certificate exists), refreshes this issue and artifacts.`);
  L.push(`- **Deploy BengalAssist** — builds and publishes the static export on every push to \`main\`.`);
  L.push("");
  L.push(`### Resume notes for the next Cloud Run`);
  L.push(`- Site source: \`royk6376-eng/krisnasproject\` (\`next.config.ts\` static export, \`app/\`, \`components/\`, \`lib/\`).`);
  L.push(`- Remaining owner-gated work: connect Supabase (repo Variables), deploy \`supabase/functions/ai\`, run \`supabase/schema.sql\`, promote owner to admin; add founder portrait.`);
  L.push(`- Deploy/ops guide: \`docs/DEPLOYMENT.md\`. Progress tracker: \`docs/STATUS.md\`.`);
  if (s.actions.length) {
    L.push("");
    L.push(`### Changes made by this run`);
    for (const a of s.actions) L.push(`- ${a}`);
  }
  if (s.notes.length) {
    L.push("");
    L.push(`### Notes`);
    for (const n of s.notes) L.push(`- ${n}`);
  }
  return L.join("\n");
}

async function saveIssue(md) {
  if (!TOKEN) return null;
  // Ensure label exists (ignore "already exists").
  if (!issueState.labelReady) {
    const lbl = await api(`/repos/${OWNER}/${REPO}/labels/${LABEL}`);
    if (!lbl.ok) {
      await api(`/repos/${OWNER}/${REPO}/labels`, {
        method: "POST",
        body: JSON.stringify({ name: LABEL, color: "1d76db", description: "Cloud Runner progress and live status" }),
      });
    }
    issueState.labelReady = true;
  }
  const list = await api(`/repos/${OWNER}/${REPO}/issues?labels=${LABEL}&state=all&per_page=30`);
  let issue = null;
  if (list.ok && Array.isArray(list.body)) {
    issue = list.body.find((i) => !i.pull_request && i.title === ISSUE_TITLE) || null;
  }
  if (issue) {
    const upd = await api(`/repos/${OWNER}/${REPO}/issues/${issue.number}`, { method: "PATCH", body: JSON.stringify({ body: md }) });
    return upd.ok ? issue.number : null;
  }
  const created = await api(`/repos/${OWNER}/${REPO}/issues`, {
    method: "POST",
    body: JSON.stringify({ title: ISSUE_TITLE, body: md, labels: [LABEL] }),
  });
  return created.ok ? created.body.number : null;
}
const issueState = { labelReady: false };

// --------------------------------------------------------------------- main
async function main() {
  const live = await checkLive();
  const pages = await checkPages();
  const pending = await checkPending();
  const blockers = await checkBlockers();

  // Merge notes/actions produced inside checkPages.
  const state = {
    updatedAt: new Date().toISOString(),
    runUrl: RUN_URL,
    sha: process.env.GITHUB_SHA || "",
    overall: live.ok && pages.ok ? "LIVE — no automatic action needed" : live.ok ? "LIVE — Pages settings need attention" : "ATTENTION — live site checks failing",
    live,
    pages: {
      buildType: pages.buildType,
      cname: pages.cname,
      httpsEnforced: pages.httpsEnforced,
      httpsPending: pages.httpsPending,
      status: pages.status,
      dns: pages.dns ? (pages.dns.a ? "A present" : pages.dns.cname ? "CNAME ok" : "not found") : "unknown",
      lastDeploy: pages.lastDeploy,
      error: pages.error,
    },
    pending,
    blockers,
    actions: [...actions],
    notes: [...notes],
  };

  // Recompute overall after convergence.
  state.overall = live.ok && pages.cname === DOMAIN && pages.buildType === "workflow" && pages.httpsEnforced
    ? "LIVE — no automatic action needed"
    : live.ok
      ? "LIVE — Pages settings need attention (HTTPS or build type)"
      : "ATTENTION — live site checks failing";

  const md = renderMarkdown(state);
  const issueNumber = await saveIssue(md).catch((e) => { notes.push("Issue update failed: " + String(e?.message || e)); return null; });
  state.issue = issueNumber ? `https://github.com/${OWNER}/${REPO}/issues/${issueNumber}` : null;

  fs.writeFileSync("cloud-runner-status.json", JSON.stringify(state, null, 2));
  if (SUMMARY_FILE) fs.appendFileSync(SUMMARY_FILE, md + "\n");
  console.log(md);
  console.log("\nStored cloud-runner-status.json");

  if (!live.ok) process.exitCode = 1;
}

main().catch((e) => {
  console.error("cloud-runner fatal:", e);
  process.exit(2);
});
