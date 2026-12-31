// 웹에서 열어 보는 체험판을 만든다.
//   npm run demo:web
//     파일 하나(dist/web-demo.html). 글꼴과 그림까지 들어 있어 어디에 올려도 된다.
//   npm run demo:web -- https://주소/하위경로
//     일반 웹 호스팅에 올릴 폴더(dist/pages). 주소는 실제로 열릴 주소를 그대로 적는다.
import { Buffer } from 'node:buffer';
import { execFileSync } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import woff2 from 'wawoff2';

const TITLE = '랜덤 여행';
const DESCRIPTION = '날짜만 고르면 갈 곳과 밥집까지 랜덤으로 뽑아 드려요.';
const SEARCH = "랜덤 여행: 날짜만 고르면 국내 여행지와 맛집, 축제를 랜덤으로 뽑아 하루 일정을 짜 주는 휴대폰 앱의 체험판. 지역이 슬롯머신처럼 돌다가 멈추고, 마음에 안 드는 칸은 다시 뽑는다. 빨강과 노랑, 큰 카드와 주사위 그림. 여행 일정 뽑기, random trip planner app demo.";
const LOADING = { background: '#E8431F', ink: '#FFFFFF' };

const siteUrl = process.argv[2]?.replace(/\/$/, '');
const basePath = siteUrl ? new URL(siteUrl).pathname.replace(/\/$/, '') : '';

const out = mkdtempSync(join(tmpdir(), 'web-demo-'));
execFileSync('npx', ['expo', 'export', '--clear', '--platform', 'web', '--output-dir', out], {
  stdio: 'inherit',
  // EXPO_PUBLIC_ 값은 결과물에 그대로 들어가므로 인증키를 비우고 내장 데이터로 만든다.
  env: { ...process.env, CI: '1', WEB_BASE_PATH: basePath, EXPO_PUBLIC_TOUR_API_KEY: '' },
});

const scripts = [...readFileSync(join(out, 'index.html'), 'utf8').matchAll(/<script src="([^"]+)"/g)].map(
  ([, src]) => src.slice(basePath.length + 1),
);
const assets = readdirSync(join(out, 'assets'), { recursive: true })
  .map((file) => `assets/${file.replaceAll('\\', '/')}`)
  .filter((file) => /\.\w+$/.test(file));

// 한글 글꼴은 커서 압축된 형식으로 바꾼다.
const renamed = new Map();
for (const file of assets.filter((name) => name.endsWith('.ttf'))) {
  const small = file.replace(/\.ttf$/, '.woff2');
  writeFileSync(join(out, small), Buffer.from(await woff2.compress(readFileSync(join(out, file)))));
  rmSync(join(out, file));
  renamed.set(file, small);
}

const STYLE = `html, body { height: 100%; margin: 0; }
body { overflow: hidden; color-scheme: light; background: #fff; word-break: keep-all; overflow-wrap: anywhere; }
#root { display: flex; height: 100%; }
a { text-decoration: none; }`;

rmSync(siteUrl ? 'dist/pages' : 'dist/web-demo.html', { recursive: true, force: true });
mkdirSync('dist', { recursive: true });
if (siteUrl) makeFolder();
else makeSingleFile();
rmSync(out, { recursive: true, force: true });

function makeSingleFile() {
  const TYPES = { woff2: 'font/woff2', png: 'image/png', jpg: 'image/jpeg', webp: 'image/webp' };
  let code = scripts.map((src) => readFileSync(join(out, src), 'utf8')).join('\n');
  for (const file of assets) {
    const actual = renamed.get(file) ?? file;
    const type = TYPES[actual.split('.').pop()];
    if (!type || !code.includes(`/${file}`)) continue;
    code = code.replaceAll(`/${file}`, `data:${type};base64,${readFileSync(join(out, actual)).toString('base64')}`);
  }
  const html = `<!DOCTYPE html>
<html lang="ko">
<head>
<meta charset="utf-8">
<title>${TITLE} 체험판</title>
<meta name="claude:search" content="${SEARCH}">
<meta name="viewport" content="width=device-width, initial-scale=1">
<style>
${STYLE}
</style>
</head>
<body>
<div id="root"></div>
<script>
// 화면 이동은 주소가 '/'에서 시작한다고 보고 만들어졌다.
try { history.replaceState(null, '', '/'); } catch {}
</script>
<script>
${code.replaceAll('</script', '<\\/script')}
</script>
</body>
</html>
`;
  writeFileSync('dist/web-demo.html', html);
  console.log(`dist/web-demo.html (${(html.length / 1024 / 1024).toFixed(1)} MB)`);
}

function makeFolder() {
  for (const src of scripts) {
    let code = readFileSync(join(out, src), 'utf8');
    for (const [from, to] of renamed) code = code.replaceAll(from, to);
    writeFileSync(join(out, src), code);
  }
  cpSync('scripts/web-demo', out, { recursive: true });
  writeFileSync(
    join(out, 'index.html'),
    `<!DOCTYPE html>
<html lang="ko">
<head>
<meta charset="utf-8">
<title>${TITLE}</title>
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="description" content="${DESCRIPTION}">
<meta name="robots" content="noindex">
<meta property="og:type" content="website">
<meta property="og:title" content="${TITLE}">
<meta property="og:description" content="${DESCRIPTION}">
<meta property="og:url" content="${siteUrl}/">
<meta property="og:image" content="${siteUrl}/og.jpg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="theme-color" content="${LOADING.background}">
<link rel="icon" href="${basePath}/favicon.ico">
<link rel="apple-touch-icon" href="${basePath}/icon.png">
<style>
${STYLE}
.loading { flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 16px; background: ${LOADING.background}; color: ${LOADING.ink}; font: 600 16px/1.5 -apple-system, system-ui, sans-serif; }
.loading img { width: min(64vw, 300px); height: auto; }
</style>
</head>
<body>
<div id="root"><div class="loading"><img src="${basePath}/loading.webp" alt=""><span>불러오는 중이에요</span></div></div>
<noscript>자바스크립트를 켜야 볼 수 있어요.</noscript>
${scripts.map((src) => `<script src="${basePath}/${src}" defer></script>`).join('\n')}
</body>
</html>
`,
  );
  rmSync(join(out, 'metadata.json'), { force: true });
  renameSync(out, 'dist/pages');
  console.log(`dist/pages → ${siteUrl}/`);
}
