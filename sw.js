// 영어회화 연습 앱 — 서비스 워커 (오프라인 동작 담당)
// 화면·데이터: 캐시를 먼저 보여주고 뒤에서 새 버전을 받아 둔다(다음 실행 때 반영).
// 음성 묶음(packs/): 한 번 받으면 캐시에서만 꺼낸다(파일 이름에 내용 해시가 있어 바뀌면 이름이 달라진다).
const SHELL = 'shell-v1';
const PACKS = 'packs';
const SHELL_FILES = ['./', 'index.html', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'data/catalog.json'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(SHELL).then(c => c.addAll(SHELL_FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(self.clients.claim());
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;

  if (url.pathname.includes('/packs/')) {
    e.respondWith((async () => {
      const cache = await caches.open(PACKS);
      const hit = await cache.match(req);
      if (hit) return hit;
      const res = await fetch(req);
      if (res.ok) cache.put(req, res.clone());
      return res;
    })());
    return;
  }

  e.respondWith((async () => {
    const cache = await caches.open(SHELL);
    const hit = await cache.match(req, { ignoreSearch: true });
    const net = fetch(req).then(res => {
      if (res.ok) cache.put(req, res.clone());
      return res;
    });
    if (hit) { e.waitUntil(net.catch(() => {})); return hit; }
    return net;
  })());
});
