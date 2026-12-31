const OFFLINE_HTML = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>Notiva — Offline</title>
  <style>
    body{margin:0;min-height:100dvh;display:grid;place-items:center;padding:24px;background:#f9f9fb;color:#242433;font-family:system-ui,-apple-system,sans-serif}
    .card{max-width:360px;width:100%;background:#fff;border:1px solid #e4e4ec;border-radius:16px;padding:28px;text-align:center;box-shadow:0 6px 20px rgba(0,0,0,.05)}
    .logo{width:48px;height:48px;margin:0 auto 16px;border-radius:12px;background:#5b55e7;color:#fff;font-weight:700;font-size:26px;display:grid;place-items:center}
    h1{margin:0 0 8px;font-size:20px}
    p{margin:0 0 20px;font-size:14px;line-height:1.5;color:#66667a}
    button{height:40px;padding:0 18px;border:0;border-radius:10px;background:#5b55e7;color:#fff;font-size:14px;font-weight:600;cursor:pointer}
  </style>
</head>
<body>
  <div class="card">
    <div class="logo">N</div>
    <h1>You are offline</h1>
    <p>Reconnect to the internet to load and sync your Notiva notes.</p>
    <button type="button" onclick="location.reload()">Try again</button>
  </div>
</body>
</html>`;

self.addEventListener("install", () => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener("fetch", (event) => {
  const { request } = event;

  if (request.method !== "GET" || request.mode !== "navigate") {
    return;
  }

  const url = new URL(request.url);
  if (url.origin !== self.location.origin || url.pathname.startsWith("/oauth2/")) {
    return;
  }

  event.respondWith(
    fetch(request).catch(
      () =>
        new Response(OFFLINE_HTML, {
          status: 503,
          headers: { "Content-Type": "text/html; charset=utf-8" },
        }),
    ),
  );
});
