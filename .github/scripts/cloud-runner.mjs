#!/usr/bin/env node
// Cloud Runner — runs on GitHub Actions so project checks and follow-ups keep
// working even when the owner's phone / Termux is offline.
//
// The live site krisnasproject.omnexlab.site is the original "Krishna's
// Projects" hub (legacy Pages from krisnas-omnexlab). BengalAssist code is
// preserved in this repo but is NOT auto-deployed over the hub.
//
// What it does each run (idempotent, safe to repeat):
//   1. Verifies the hub on the custom domain and on GitHub Pages project URLs.
//   2. Guards the restored Pages layout: krisnasproject = legacy hub with no
//      custom domain, krisnas-omnexlab = legacy hub holding the custom domain.
//   3. Reports the status of pending free-subdomain registrations (the
//      Domain watch workflow finalizes them when upstream merges + DNS land).
//   4. Reports owner-gated blockers for the preserved BengalAssist code.
//   5. Saves the result to a GitHub issue labelled "cloud-runner", the job
//      summary, and an artifact, so the next Cloud Run resumes from this state.
//
// Exit code is non-zero only when the live hub check fails.

import fs from "node:fs";

const OWNER = "royk6376-eng";
const REPO = "krisnasproject";
const DOMAIN_REPO = "krisnas-omnexlab";
const DOMAIN = "krisnasproject.omnexlab.site";
const SITE = `https://${DOMAIN}`;
const PROJECT_URL = `https://${OWNER}.github.io/${REPO}/`;
const DOMAIN_REPO_URL = `https://${OWNER}.github.io/${DOMAIN_REPO}/`;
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
  { key: "omnexlab", prRepo: "intuinode/omnexlab-registry", prNum: 4, domain: DOMAIN, pagesRepo: DOMAIN_REPO, dnsOnly: true },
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

async function doh(name, type) {
  try {
    const res = await getText(`https://dns.google/resolve?name=${encodeURIComponent(name)}&type=${type}`, 12000);
    const j = await res.json();
    return Array.isArray(j.Answer) ? j.Answer : [];
  } catch {
    return [];
  }
}

// ---------------------------------------------------------------- live hub
async function checkLive() {
  const checks = [
    { name: "custom domain", url: SITE + "/", markers: [/<title>Krishna's Projects<\/title>/, /OmniChat/, /SyncBeat/] },
    { name: "krisnasproject project site", url: PROJECT_URL, markers: [/<title>Krishna's Projects<\/title>/, /OmniChat/] },
    { name: "krisnas-omnexlab project site", url: DOMAIN_REPO_URL, markers: [/<title>Krishna's Projects<\/title>/] },
  ];
  const rows = [];
  const failures = [];
  for (const c of checks) {
    try {
      const res = await getText(c.url);
      const html = await res.text();
      const missing = c.markers.filter((m) => !m.test(html)).length;
      const ok = res.status === 200 && missing === 0;
      rows.push({ name: c.name, url: c.url, status: res.status, ok });
      if (!ok) failures.push(`${c.name} (${c.url}) -> HTTP ${res.status}${missing ? ", hub markers missing" : ""}`);
    } catch (e) {
      rows.push({ name: c.name, url: c.url, status: 0, ok: false });
      failures.push(`${c.name} (${c.url}) -> ${String(e?.message || e).slice(0, 100)}`);
    }
  }
  return { ok: failures.length === 0, checked: rows.length, rows, failures };
}

// ------------------------------------------------------------- pages config
async function checkPages() {
  const info = { domain: DOMAIN, ok: false };
  const proj = await api(`/repos/${OWNER}/${REPO}/pages`);
  const dom = await api(`/repos/${OWNER}/${DOMAIN_REPO}/pages`);

  if (!proj.ok) notes.push(`GET ${REPO} Pages -> ${proj.status} ${proj.body?.message || ""}`.trim());
  if (!dom.ok) notes.push(`GET ${DOMAIN_REPO} Pages -> ${dom.status} ${dom.body?.message || ""}`.trim());

  // Restore protections (only if settings drifted away from the hub layout).
  if (dom.ok && dom.body.cname !== DOMAIN) {
    const put = await api(`/repos/${OWNER}/${DOMAIN_REPO}/pages`, { method: "PUT", body: JSON.stringify({ cname: DOMAIN }) });
    if (put.ok) {
      actions.push(`Restored custom domain ${DOMAIN} on ${DOMAIN_REPO} (original hub)`);
      dom.body.cname = DOMAIN;
    } else {
      notes.push(`Could not restore custom domain on ${DOMAIN_REPO}: ${put.status} ${put.body?.message || ""}`.trim());
    }
  }
  if (proj.ok && proj.body.cname) {
    const put = await api(`/repos/${OWNER}/${REPO}/pages`, { method: "PUT", body: JSON.stringify({ cname: null }) });
    if (put.ok) {
      actions.push(`Cleared custom domain from ${REPO} (hub domain belongs to ${DOMAIN_REPO})`);
      proj.body.cname = null;
    } else {
      notes.push(`Could not clear custom domain from ${REPO}: ${put.status} ${put.body?.message || ""}`.trim());
    }
  }
  if (proj.ok && proj.body.build_type !== "legacy") {
    const put = await api(`/repos/${OWNER}/${REPO}/pages`, {
      method: "PUT",
      body: JSON.stringify({ build_type: "legacy", source: { branch: "main", path: "/" } }),
    });
    if (put.ok) {
      actions.push(`Set ${REPO} Pages back to legacy so it serves the root index.html hub`);
      proj.body.build_type = "legacy";
    } else {
      notes.push(`Could not set ${REPO} Pages to legacy: ${put.status} ${put.body?.message || ""}`.trim());
    }
  }

  info.project = proj.ok
    ? { url: proj.body.html_url, status: proj.body.status, buildType: proj.body.build_type, cname: proj.body.cname || null, httpsEnforced: proj.body.https_enforced }
    : null;
  info.domainRepo = dom.ok
    ? { url: dom.body.html_url, status: dom.body.status, buildType: dom.body.build_type, cname: dom.body.cname || null, httpsEnforced: dom.body.https_enforced }
    : null;

  const a = await doh(DOMAIN, "A");
  const cname = await doh(DOMAIN, "CNAME");
  info.dns = { a: a.length > 0, cname: cname.some((x) => /royk6376-eng\.github\.io/i.test(x.data || "")) };

  info.ok = Boolean(
    info.project &&
    info.domainRepo &&
    info.project.buildType === "legacy" &&
    !info.project.cname &&
    info.domainRepo.cname === DOMAIN
  );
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
    const pg = await api(`/repos/${OWNER}/${x.pagesRepo}/pages`);
    row.pagesCname = pg.ok ? pg.body.cname || "" : "";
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
  for (const [name, path] of [["schema", "supabase/schema.sql"], ["aiFunction", "supabase/functions/ai/index.ts"], ["hubIndex", "index.html"]]) {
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
  L.push(`### 1. Live site — Krishna's Projects hub`);
  if (s.live.ok) {
    L.push(`- ✅ Hub verified on the custom domain and both GitHub Pages project URLs (${s.live.checked}/${s.live.checked} checks).`);
  } else {
    L.push(`- ❌ ${s.live.failures.length} failure(s):`);
    for (const f of s.live.failures) L.push(`  - ${f}`);
  }
  for (const r of s.live.rows) L.push(`  - ${r.ok ? "✅" : "❌"} ${r.name}: ${r.url} (HTTP ${r.status || "—"})`);
  L.push("");
  L.push(`### 2. GitHub Pages layout (restored original hub)`);
  if (s.pages.project) L.push(`- \`${REPO}\`: build type \`${s.pages.project.buildType}\` · cname \`${s.pages.project.cname || "(none)"}\` · status \`${s.pages.project.status}\``);
  if (s.pages.domainRepo) L.push(`- \`${DOMAIN_REPO}\`: build type \`${s.pages.domainRepo.buildType}\` · cname \`${s.pages.domainRepo.cname || "(none)"}\` · https enforced \`${s.pages.domainRepo.httpsEnforced}\``);
  L.push(`- DNS for ${DOMAIN}: ${s.pages.dns.a || s.pages.dns.cname ? `${s.pages.dns.a ? "A record present" : "CNAME ok"}` : "not found"}`);
  L.push("");
  L.push(`### 3. Free subdomains`);
  L.push(`| Key | Domain | Request | State | DNS | Site |`);
  L.push(`| --- | --- | --- | --- | --- | --- |`);
  for (const r of s.pending) {
    L.push(`| ${r.key} | ${r.domain} | ${r.pr} | ${r.prState} | A:${r.aRecord ? "yes" : "no"} CNAME:${r.cnameOk ? "yes" : "no"} | ${r.http || "—"} ${r.live ? "✅" : ""} |`);
  }
  L.push("");
  L.push(`### 4. BengalAssist code (preserved in repo, NOT currently deployed over the hub)`);
  const vars = s.blockers.supabaseVars;
  const supaReady = vars.NEXT_PUBLIC_SUPABASE_URL && vars.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  L.push(`- [${supaReady ? "x" : " "}] Supabase project + Actions variables (URL + anon key) — ${supaReady ? "configured" : "not configured; BengalAssist runs in demo mode when hosted"}${s.blockers.varsError ? ` (could not read variables: ${s.blockers.varsError})` : ""}`);
  L.push(`- [${s.blockers.portraitPresent ? "x" : " "}] Founder portrait at \`public/images/owner-portrait.png\` — ${s.blockers.portraitPresent ? "present" : "not present; placeholder is used"}`);
  L.push(`- [${s.blockers.supabaseFiles.schema && s.blockers.supabaseFiles.aiFunction ? "x" : " "}] Supabase schema + \`ai\` Edge Function source committed (ready if BengalAssist is hosted elsewhere)`);
  L.push(`- Hosting BengalAssist in future: use its own repo/domain or project-site basePath; never redeploy it over ${DOMAIN}.`);
  L.push("");
  L.push(`### 5. What runs automatically`);
  L.push(`- **Domain watch** — every 20 min: checks pending free-subdomain PRs/DNS and attaches approved domains to their krisnas-* Pages repo (omnexlab entry targets \`${DOMAIN_REPO}\`, the original hub).`);
  L.push(`- **Cloud runner** (this workflow) — every 30 min: re-verifies the hub, restores the hub's Pages layout if it drifts, refreshes this issue and the status artifact.`);
  L.push(`- **Deploy BengalAssist** — manual-only workflow_dispatch; does not run on push and never auto-overwrites the hub.`);
  L.push("");
  L.push(`### Resume notes for the next Cloud Run`);
  L.push(`- Hub page: \`index.html\` in \`${REPO}\`, mirrored in \`${DOMAIN_REPO}\`; custom domain \`${DOMAIN}\` is served by \`${DOMAIN_REPO}\` (legacy Pages).`);
  L.push(`- BengalAssist source: \`app/\`, \`components/\`, \`lib/\`, \`supabase/\`; status notes in \`docs/STATUS.md\`, ops guide in \`docs/DEPLOYMENT.md\`.`);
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
  const lbl = await api(`/repos/${OWNER}/${REPO}/labels/${LABEL}`);
  if (!lbl.ok) {
    await api(`/repos/${OWNER}/${REPO}/labels`, {
      method: "POST",
      body: JSON.stringify({ name: LABEL, color: "1d76db", description: "Cloud Runner progress and live status" }),
    });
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

// --------------------------------------------------------------------- main
async function main() {
  const live = await checkLive();
  const pages = await checkPages();
  const pending = await checkPending();
  const blockers = await checkBlockers();

  const state = {
    updatedAt: new Date().toISOString(),
    runUrl: RUN_URL,
    sha: process.env.GITHUB_SHA || "",
    overall: live.ok && pages.ok ? "LIVE — original Krishna's Projects hub verified" : live.ok ? "ATTENTION — Pages layout differs from the restored hub setup" : "ATTENTION — live hub checks failing",
    live,
    pages,
    pending,
    blockers,
    actions: [...actions],
    notes: [...notes],
  };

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
