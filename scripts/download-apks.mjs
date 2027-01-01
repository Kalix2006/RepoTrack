import fs from 'node:fs';
import path from 'node:path';

const SUPABASE_URL = (process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '').replace(/\/+$/, '');
const SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || '';
const GITHUB_TOKEN = process.env.GITHUB_TOKEN || '';
const OUT_DIR = path.resolve(process.cwd(), 'downloaded-apks');

if (!SUPABASE_URL || !SERVICE_ROLE_KEY) {
  console.error('Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY environment variables.');
  process.exit(1);
}

const ghHeaders = {
  Accept: 'application/vnd.github+json',
  'User-Agent': 'RepoTrack-APK-Downloader',
  ...(GITHUB_TOKEN ? { Authorization: `Bearer ${GITHUB_TOKEN}` } : {}),
};

function safeName(value) {
  return String(value || 'unknown')
    .replace(/[<>:"/\\|?*\x00-\x1f]/g, '_')
    .replace(/\s+/g, '_')
    .slice(0, 60);
}

async function fetchSubmissions() {
  const url = `${SUPABASE_URL}/rest/v1/submissions?select=id,repo_full_name,default_branch,teams(team_code,team_name,venue)`;
  const res = await fetch(url, {
    headers: {
      apikey: SERVICE_ROLE_KEY,
      Authorization: `Bearer ${SERVICE_ROLE_KEY}`,
    },
  });
  if (!res.ok) {
    throw new Error(`Supabase error ${res.status}: ${await res.text()}`);
  }
  return res.json();
}

async function findApksInRepo(repoFullName, branch) {
  const apks = [];
  const treeUrl = `https://api.github.com/repos/${repoFullName}/git/trees/${encodeURIComponent(branch || 'main')}?recursive=1`;
  const treeRes = await fetch(treeUrl, { headers: ghHeaders });
  if (treeRes.ok) {
    const data = await treeRes.json();
    for (const item of data.tree || []) {
      if (item.type === 'blob' && item.path.toLowerCase().endsWith('.apk')) {
        apks.push({
          name: path.basename(item.path),
          url: `https://raw.githubusercontent.com/${repoFullName}/${encodeURIComponent(branch || 'main')}/${item.path}`,
        });
      }
    }
  }

  if (apks.length === 0) {
    const relRes = await fetch(`https://api.github.com/repos/${repoFullName}/releases/latest`, {
      headers: ghHeaders,
    });
    if (relRes.ok) {
      const rel = await relRes.json();
      for (const asset of rel.assets || []) {
        if (String(asset.name || '').toLowerCase().endsWith('.apk')) {
          apks.push({ name: asset.name, url: asset.browser_download_url });
        }
      }
    }
  }

  return apks;
}

async function downloadFile(url, destPath) {
  const res = await fetch(url, { headers: GITHUB_TOKEN ? { Authorization: `Bearer ${GITHUB_TOKEN}` } : {} });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const buf = Buffer.from(await res.arrayBuffer());
  fs.mkdirSync(path.dirname(destPath), { recursive: true });
  fs.writeFileSync(destPath, buf);
  return buf.length;
}

async function main() {
  const submissions = await fetchSubmissions();
  console.log(`Found ${submissions.length} submission(s). Scanning for .apk files...\n`);

  let downloaded = 0;
  let missing = 0;

  for (const sub of submissions) {
    const teamCode = sub.teams?.team_code || 'TEAM';
    const teamName = sub.teams?.team_name || 'Unknown';
    const folder = `${safeName(teamCode)}_${safeName(teamName)}`;

    try {
      const apks = await findApksInRepo(sub.repo_full_name, sub.default_branch);
      if (apks.length === 0) {
        console.log(`- ${teamCode} (${sub.repo_full_name}): no .apk found`);
        missing++;
        continue;
      }

      for (const apk of apks) {
        const dest = path.join(OUT_DIR, folder, apk.name);
        const bytes = await downloadFile(apk.url, dest);
        console.log(`+ ${teamCode} (${sub.repo_full_name}): saved ${apk.name} (${(bytes / 1024 / 1024).toFixed(2)} MB)`);
        downloaded++;
      }
    } catch (err) {
      console.error(`! ${teamCode} (${sub.repo_full_name}): ${err.message}`);
    }
  }

  console.log(`\nDone. Downloaded ${downloaded} APK(s) into ${OUT_DIR}. (${missing} repo(s) had no .apk)`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
