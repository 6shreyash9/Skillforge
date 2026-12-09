import {readdir,readFile,writeFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
const list=async(dir)=> (await Promise.all((await readdir(dir,{withFileTypes:true})).map(e=>e.isDirectory()?list(dir+'/'+e.name):dir+'/'+e.name))).flat()
const files=(await list('dist')).filter(f=>!f.endsWith('sw.js'))
const hash=createHash('sha256')
for(const file of files)hash.update(await readFile(file))
const key='skillforge-'+hash.digest('hex').slice(0,12)
await writeFile('dist/sw.js',`const version=${JSON.stringify(key)};const files=${JSON.stringify(files.map(f=>f.slice(4)))};self.addEventListener('install',e=>e.waitUntil(caches.open(version).then(c=>c.addAll(files)).then(()=>self.skipWaiting())));self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith('skillforge-')&&k!==version).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));self.addEventListener('fetch',e=>{if(e.request.method!=='GET'||new URL(e.request.url).origin!==location.origin)return;e.respondWith(caches.open(version).then(async c=>await c.match(e.request,{ignoreVary:true})||(e.request.mode==='navigate'?await c.match('/index.html'):null)||fetch(e.request)))})`)

