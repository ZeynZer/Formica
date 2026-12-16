const cache='formica-v4.3'
const files=['./','index.html','game.js','style.css','font.woff2','leaf.jpg','woods.jpg','earth.jpg','height.jpg','icon-192.png','icon-512.png','manifest.webmanifest']
self.addEventListener('install',event=>event.waitUntil((async()=>{
 const store=await caches.open(cache)
 await store.addAll(files.map(path=>new Request(path,{cache:'reload'})))
 await self.skipWaiting()
})()))
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 for(const key of await caches.keys())if(key.startsWith('formica-')&&key!==cache)await caches.delete(key)
 await self.clients.claim()
})()))
self.addEventListener('fetch',event=>{
 if(event.request.method!=='GET'||!event.request.url.startsWith(self.registration.scope))return
 event.respondWith(caches.open(cache).then(async store=>await store.match(event.request,{ignoreSearch:true})||fetch(event.request)))
})
