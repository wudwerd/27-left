// Render serves the iPhone campaign at / and the GitHub Pages home at /support.html.
// Resolve resources against the source page before moving it to either address.
import {readFileSync, writeFileSync, mkdirSync, copyFileSync, readdirSync, rmSync} from 'node:fs';
import {join, dirname, extname} from 'node:path';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';

const root = fileURLToPath(new URL('../', import.meta.url));
const dist = join(root, 'dist');
const host = process.env.RENDER_EXTERNAL_HOSTNAME;
assert.match(host || '', /^[a-z0-9-]+\.onrender\.com$/, 'Set RENDER_EXTERNAL_HOSTNAME to the Render site hostname');
const origin = 'https://' + host;
const pages = 'https://wudwerd.github.io/27-left/';
const read = name => readFileSync(join(root, name), 'utf8');
const write = (name, data) => {
  mkdirSync(dirname(join(dist,name)), {recursive:true});
  writeFileSync(join(dist,name), data);
};

// Copy public resources only. Skip build scripts, local settings and repository metadata.
const folders = new Set(['go','android','iphone','spot','kai-tak','280','concorde','concorde-flight-simulator','dubai','fly','touchdown','replay','christmas','press']);
const types = new Set(['.png','.webp','.jpg','.woff2','.css','.js','.mp4','.vtt','.zip','.gif']);
const files = new Set();
function collect(dir = '') {
  for (const entry of readdirSync(join(root,dir), {withFileTypes:true})) {
    if (entry.name.startsWith('.')) continue;
    const file = join(dir,entry.name);
    if (entry.isDirectory() && (dir || folders.has(file))) collect(file);
    if (entry.isFile() && (types.has(extname(file)) || file.endsWith('-LICENSE.txt') || file.endsWith('/index.html'))) files.add(file);
  }
}
collect();
files.add('index.html');
files.add('support.html');
files.add('privacy.html');
const output = new Map();
const attrs = /(?<=\s)(href|src|poster)\s*=\s*(["'])([^"']+)\2/gi;
function render(file) {
  const source = file === 'index.html' ? 'iphone/index.html' : file === 'support.html' ? 'index.html' : file;
  let html = read(source).replace(attrs,(whole,attr,q,raw)=>{
    if (raw.startsWith('#')) return whole;
    const url = new URL(raw,origin+'/'+source);
    if (url.origin !== origin) return whole;
    // Links back to the original home page carry support, tablet and Mac anchors.
    if (url.pathname === '/' && url.hash) url.pathname = '/support.html';
    // The games' anonymous counters and replay API only accept the GitHub Pages origin.
    const onPages = attr === 'href' && /^\/(spot|touchdown|replay)\/$/.test(url.pathname);
    const value = (onPages ? pages.slice(0,-1) : '')+url.pathname+url.search+url.hash;
    return attr+'='+q+value+q;
  });
  if (source === 'iphone/index.html') {
    html = html.replaceAll(pages+'iphone/', origin+'/iphone/')
      .replaceAll('"'+origin+'/iphone/"','"'+origin+'/"');
    for (const id of ['support','mac','ipad']) assert(html.includes('/support.html#'+id), 'Check '+id+' link on '+file);
  }
  if (file === 'replay/index.html') {
    // The API accepts replay lookups only from the original player. Keep the
    // replay code in the fragment and the destination fixed on that origin.
    html = html.replace('<script defer src="/replay/replay.js"></script>',
      '<script>location.replace("'+pages+'replay/"+location.hash)</script>');
    assert(html.includes('location.replace('), 'Check replay handoff');
  }
  if (file === 'privacy.html') {
    html = html.replace(/href="\/">((?:Player )?support)<\/a>/gi, 'href="/support.html#support">$1</a>')
      .replace('GitHub Pages hosts these pages', 'Render hosts these pages')
      .replace('https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement','https://render.com/privacy')
      .replace('GitHub’s privacy statement','Render’s privacy policy');
    assert(html.includes('Render hosts these pages') && html.includes('https://render.com/privacy') && !html.includes('GitHub Pages hosts these pages'), 'Check hosting notice');
    assert(html.includes('/support.html#support'), 'Check privacy support link');
  }
  return html;
}
for (const file of files) if (file.endsWith('.html')) output.set(file,render(file));

// Fail before publishing if a moved page, asset or section is missing.
let checked = 0;
for (const file of files) {
  if (!output.has(file) && !file.endsWith('.css')) continue;
  const text = output.get(file)?.replace(/(<script\b[^>]*>)[\s\S]*?<\/script>/gi,'$1') ?? read(file);
  const refs = Array.from(text.matchAll(attrs), m => m[3]);
  for (const m of text.matchAll(/url\(\s*['"]?([^'")\s]+)/gi)) refs.push(m[1]);
  for (const m of text.matchAll(/property="og:image" content="([^"]+)"/gi)) refs.push(m[1]);
  for (const raw of refs) {
    const u = new URL(raw, origin+'/'+file);
    if (u.origin !== origin && !u.href.startsWith(pages)) continue;
    const path = decodeURIComponent(u.origin === origin ? u.pathname.slice(1) : u.pathname.slice('/27-left/'.length));
    const target = !path || path.endsWith('/') ? path+'index.html' : path;
    assert(files.has(target), file+' references missing '+target);
    if (u.hash && output.has(target)) {
      const id = decodeURIComponent(u.hash.slice(1));
      // Practice codes in the Flight Club fragment are interpreted by fly.js.
      const code = target === 'fly/index.html' && /^27L1-(\d{2})-00000-(\d{3})-(\d{2})$/.exec(id);
      if (code) {
        const [job,score,check] = code.slice(1).map(Number);
        assert(job <= 25 && job !== 8 &&
          score > 0 && score <= 100 && (job*43+score*7)%97 === check, file+' invalid Flight Club target');
      } else assert(output.get(target).includes('id="'+id+'"'),file+' references missing '+target+'#'+id);
    }
    checked++;
  }
}
rmSync(dist,{recursive:true,force:true});
for (const file of files) {
  if (output.has(file)) write(file,output.get(file));
  else {
    mkdirSync(dirname(join(dist,file)),{recursive:true});
    copyFileSync(join(root,file),join(dist,file));
  }
}
console.log('Render build for '+host+': '+files.size+' files, '+checked+' links and assets checked');
