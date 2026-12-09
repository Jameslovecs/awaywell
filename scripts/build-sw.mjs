import { readdir, readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
async function files(dir) {
  const result = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const file = dir + '/' + entry.name;
    if (entry.isDirectory()) result.push(...(await files(file)));
    else if (entry.name !== 'sw.js') result.push(file);
  }
  return result;
}
const paths = await files('dist');
const hash = createHash('sha256');
for (const p of paths) hash.update(await readFile(p));
const version = hash.digest('hex').slice(0, 12);
const manifest = paths.filter((p) => !p.endsWith('robots.txt')).map((p) => './' + p.slice(5));
await writeFile(
  'dist/sw.js',
  `/* Awaywell static-only offline cache. No trip data is stored here. */
const CACHE='awaywell-static-${version}';
const ASSETS=${JSON.stringify(manifest)};
self.addEventListener('install',event=>{event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(ASSETS)).then(()=>self.skipWaiting()));});
self.addEventListener('activate',event=>{event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('awaywell-static-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));});
self.addEventListener('fetch',event=>{
 const url=new URL(event.request.url);
 if(event.request.method!=='GET'||url.origin!==self.location.origin)return;
 if(event.request.mode==='navigate'){
  event.respondWith(fetch(event.request).then(response=>{if(response.ok){const copy=response.clone();caches.open(CACHE).then(cache=>cache.put(new URL('./index.html',self.location.href),copy));}return response;}).catch(()=>caches.match(new URL('./index.html',self.location.href))));return;
 }
 if(ASSETS.some(p=>new URL(p,self.location.href).href===url.href))event.respondWith(caches.match(event.request,{ignoreVary:true}).then(cached=>cached||fetch(event.request)));
});
`,
);
console.log('Offline shell generated:', manifest.length, 'assets, version', version);
