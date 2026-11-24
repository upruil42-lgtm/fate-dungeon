// 资源加载：同一套代码既能在本地（真实 webp 文件）跑，也能在只允许文本文件的
// 托管环境（GitHub Pages 之类）跑——那里二进制资源以同名 .b64 文本存放。
const urlCache = new Map();

function b64ToDataUri(text, mime = 'image/webp') {
  return `data:${mime};base64,${text.replace(/\s+/g, '')}`;
}

// 取资源的可用 URL：先试 path + '.b64'（文本 base64），失败回退原路径
export function assetUrl(path) {
  if (urlCache.has(path)) return urlCache.get(path);
  const p = fetch(`${path}.b64`, { cache: 'force-cache' })
    .then(r => (r.ok ? r.text() : Promise.reject(new Error('no b64'))))
    .then(txt => b64ToDataUri(txt))
    .catch(() => path);
  urlCache.set(path, p);
  return p;
}

// 把界面里的 <img data-asset="assets/..."> 补上真实 src（异步）
export function hydrateAssets(root = document) {
  const imgs = root.querySelectorAll('img[data-asset]');
  for (const img of imgs) {
    if (img.dataset.hydrated) continue;
    img.dataset.hydrated = '1';
    assetUrl(img.dataset.asset).then(url => { img.src = url; });
  }
}
