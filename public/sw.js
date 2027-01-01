const REVISION = 'dev-revision';
const SHELL_CACHE = `wonderkids-shell-${REVISION}`;
const LESSON_CACHE = 'wonderkids-lesson-assets-v2'; // v2: corrected phonics sounds
const PICTURE_CACHE = 'wonderkids-lesson-pictures-v2';
const BUILD_ASSETS = [];
const SHELL = ['/', '/manifest.json', '/icon.svg', '/icon-192.png', '/icon-512.png', ...BUILD_ASSETS];
const managedAsset = path => /^\/(learning\/(pictures|audio)|audio\/(phonics|words|voice))\//.test(path);

/** Safari asks for sound in pieces and plays nothing unless it gets the piece it asked for. */
async function inPieces(request, response) {
  const range = /^bytes=(\d+)-(\d*)$/.exec(request.headers.get('range') ?? '');
  if (!range || response.status !== 200) return response;
  const body = await response.arrayBuffer();
  const start = Number(range[1]);
  const end = Math.min(range[2] ? Number(range[2]) : Infinity, body.byteLength - 1);
  if (start > end) return new Response('', { status: 416, headers: { 'Content-Range': `bytes */${body.byteLength}` } });
  return new Response(body.slice(start, end + 1), {
    status: 206,
    headers: {
      'Content-Type': response.headers.get('content-type') ?? 'audio/mpeg',
      'Content-Range': `bytes ${start}-${end}/${body.byteLength}`,
      'Content-Length': String(end - start + 1),
      'Accept-Ranges': 'bytes',
    },
  });
}

self.addEventListener('install', event => {
  event.waitUntil(caches.open(SHELL_CACHE).then(cache => cache.addAll(SHELL)));
});

self.addEventListener('activate', event => {
  event.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(key => (key.startsWith('wonderkids-shell-') && key !== SHELL_CACHE) || key === 'wonderkids-lesson-assets-v1').map(key => caches.delete(key))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', event => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin) return;
  if (request.mode === 'navigate') {
    event.respondWith(caches.open(SHELL_CACHE).then(async cache => (await cache.match('/', { ignoreVary: true })) ?? fetch(request)));
    return;
  }
  if (SHELL.includes(url.pathname)) {
    event.respondWith(caches.open(SHELL_CACHE).then(async cache => (await cache.match(request, { ignoreVary: true })) ?? fetch(request)));
    return;
  }
  if (!managedAsset(url.pathname)) return;
  const cacheName = url.pathname.startsWith('/learning/pictures/') ? PICTURE_CACHE : LESSON_CACHE;
  event.respondWith(caches.open(cacheName).then(async cache => {
    // Fetch a full same-origin representation so future visits can play the downloaded clip offline.
    const cached = await cache.match(url.href);
    if (cached) return inPieces(request, cached);
    try {
      const response = await fetch(url.href);
      if (response.ok && /^(image|audio)\//.test(response.headers.get('content-type') ?? '')) {
        try { await cache.put(url.href, response.clone()); } catch { /* The asset remains usable online. */ }
      }
      return inPieces(request, response);
    } catch {
      return new Response('', { status: 503 });
    }
  }));
});
