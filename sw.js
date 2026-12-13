/* MUDA Hub · service worker (funcionamento offline no navegador).
   No APK ele não é usado: os arquivos já estão dentro do aplicativo.
   Estratégia: rede primeiro, cópia em cache como reserva. Assim, quem edita
   o código no VS Code vê as mudanças ao recarregar, e o app abre sem internet.
   A fonte e os pictogramas são arquivos locais: nada depende de outro site.
   Ao mudar a lista de arquivos, aumente a versão abaixo. */

const VERSION = 'muda-hub-v3';
const APP_CACHE = `${VERSION}-app`;

const APP_FILES = [
  './',
  './index.html',
  './pitch.html',
  './apresentacao.html',
  './css/site.css',
  './js/site.js',
  './manifest.json',
  './css/fonts.css',
  './css/tokens.css',
  './css/base.css',
  './css/components.css',
  './css/modules.css',
  './css/pitch.css',
  './js/main.js',
  './js/core/dom.js',
  './js/core/haptics.js',
  './js/core/native.js',
  './js/core/storage.js',
  './js/core/stt.js',
  './js/core/toast.js',
  './js/core/tts.js',
  './js/data/phrases.js',
  './js/data/pictograms.js',
  './js/data/profiles.js',
  './js/modules/board.js',
  './js/modules/demo.js',
  './js/modules/home.js',
  './js/modules/libras.js',
  './js/modules/radar.js',
  './js/modules/settings.js',
  './js/modules/sos.js',
  './js/modules/talk.js',
  './assets/icon.svg',
  './assets/icon-maskable.svg',
  './assets/icon-192.png',
  './assets/icon-512.png',
  './assets/icon-maskable-512.png',
  './assets/pics/1F198.svg',
  './assets/pics/1F37D.svg',
  './assets/pics/1F3E0.svg',
  './assets/pics/1F3E5.svg',
  './assets/pics/1F3E6.svg',
  './assets/pics/1F3EB.svg',
  './assets/pics/1F422.svg',
  './assets/pics/1F44D.svg',
  './assets/pics/1F44E.svg',
  './assets/pics/1F48A.svg',
  './assets/pics/1F4A5.svg',
  './assets/pics/1F4A7.svg',
  './assets/pics/1F4AA.svg',
  './assets/pics/1F4DE.svg',
  './assets/pics/1F501.svg',
  './assets/pics/1F5E3.svg',
  './assets/pics/1F600.svg',
  './assets/pics/1F620.svg',
  './assets/pics/1F622.svg',
  './assets/pics/1F628.svg',
  './assets/pics/1F634.svg',
  './assets/pics/1F64B.svg',
  './assets/pics/1F64F.svg',
  './assets/pics/1F68F.svg',
  './assets/pics/1F6AA.svg',
  './assets/pics/1F6BB.svg',
  './assets/pics/1F6D2.svg',
  './assets/pics/1F915.svg',
  './assets/pics/1F922.svg',
  './assets/pics/1F9B5.svg',
  './assets/pics/1FAB6.svg',
  './assets/pics/1FAC0.svg',
  './assets/pics/2615.svg',
  './assets/pics/2695.svg',
  './assets/pics/270B.svg',
  './assets/pics/E313.svg',
  './assets/pics/E31D.svg',
  './assets/pics/E31E.svg',
  './assets/pics/E321.svg',
];

self.addEventListener('install', (event) => {
  // Um arquivo que falte (ex.: ícone PNG ainda não gerado) não impede o resto.
  event.waitUntil(
    caches.open(APP_CACHE)
      .then((cache) => Promise.allSettled(APP_FILES.map((file) => cache.add(file))))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => !k.startsWith(VERSION)).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

async function networkFirst(request) {
  const cache = await caches.open(APP_CACHE);
  try {
    const response = await fetch(request);
    if (response.ok) cache.put(request, response.clone());
    return response;
  } catch {
    const cached = await cache.match(request, { ignoreSearch: true });
    if (cached) return cached;
    if (request.mode === 'navigate') return cache.match('./index.html');
    throw new Error('Sem conexão e sem cópia em cache.');
  }
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  if (new URL(request.url).origin === self.location.origin) event.respondWith(networkFirst(request));
});
