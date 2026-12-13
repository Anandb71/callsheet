const files = ["assets/ibm-plex-mono-latin-600-normal-BIgdCK9e.woff2","assets/inter-greek-ext-wght-normal-DlzME5K_.woff2","assets/inter-cyrillic-wght-normal-DqGufNeO.woff2","assets/inter-greek-wght-normal-CkhJZR-_.woff2","assets/ibm-plex-mono-latin-500-normal-DCk7SIos.woff2","assets/inter-cyrillic-ext-wght-normal-BOeWTOD4.woff2","assets/inter-vietnamese-wght-normal-CBcvBZtf.woff2","assets/inter-latin-ext-wght-normal-DO1Apj_S.woff2","assets/inter-latin-wght-normal-Dx4kXJAl.woff2","assets/ibm-plex-mono-latin-600-normal-hF_k_r_K.woff","assets/ibm-plex-mono-latin-500-normal-DRBRHyJt.woff","assets/index-Toh6WhvB.css","assets/index-D9N7mo9g.js","assets/ort-wasm-simd-threaded.jsep-B0T3yYHD.wasm","assets/worker-BfpBgJGF.js","index.html","slate.svg","ferry.svg"]
// Vite prefixes this file with the build's relative asset names.
// Keep this site's cache separate from other apps on the same Pages origin.
const scope = self.registration.scope
const prefix = 'callsheet:' + scope + ':'
const cacheName = prefix + files.find(file => file.startsWith('assets/index-') && file.endsWith('.js'))
const urls = new Set(files.map(file => new URL(file, scope).href))

self.addEventListener('install', event => {
  event.waitUntil(caches.open(cacheName).then(cache => cache.addAll(files)))
})

self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(
    keys.filter(key => key.startsWith(prefix) && key !== cacheName).map(key => caches.delete(key))
  )))
})

self.addEventListener('fetch', event => {
  const { request } = event
  if (request.method !== 'GET') return
  const url = new URL(request.url)
  url.search = ''
  url.hash = ''
  // Always check for a new deployment when online. Fragments stay in the browser.
  if (request.mode === 'navigate' && (url.href === scope || url.href === scope + 'index.html')) {
    event.respondWith(fetch(request).catch(() => caches.match(scope + 'index.html', { cacheName })))
  } else if (urls.has(request.url)) {
    event.respondWith(caches.match(request, { cacheName }).then(hit => hit || fetch(request)))
  }
})
