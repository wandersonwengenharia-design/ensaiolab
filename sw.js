// EnsaioLab · funcionamento offline. Trocar REV a cada revisão para atualizar o app instalado.
const REV = 'r09';
const CACHE = 'ensaiolab-' + REV;
const ARQS = ['./', 'index.html', 'css/app.css', 'vendor/Tone.js', 'vendor/supabase.js', 'js/nuvem.js', 'js/base.js', 'js/armazem.js', 'js/estudio.js', 'js/gravacao.js', 'js/ferramentas.js', 'fonts/jost.woff2', 'fonts/jost-ext.woff2', 'fonts/mono.woff2', 'js/afinador.js', 'js/partitura.js', 'js/cifra.js', 'js/biblioteca.js', 'vendor/osmd.js', 'vendor/jspdf.js', 'js/app.js', 'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-180.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(ARQS))); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('ensaiolab-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('message', e => { if (e.data === 'ativar') self.skipWaiting(); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(r => r || fetch(e.request).then(resp => {
    if (resp.ok) { const cp = resp.clone(); caches.open(CACHE).then(c => c.put(e.request, cp)); }
    return resp;
  }).catch(() => caches.match('index.html'))));
});
