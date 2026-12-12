// Downloads the menu video before the menu shows up, so it plays smoothly from the
// first frame instead of stuttering while it streams. Reports progress 0..1.
const base = import.meta.env.BASE_URL;
const urls = {};

function pickVideo() {
  const v = document.createElement("video");
  return v.canPlayType('video/webm; codecs="vp9"') ? "menu-loop.webm" : "menu-loop.mp4";
}

async function download(path, onBytes) {
  const res = await fetch(base + path);
  if (!res.ok || !res.body) throw new Error(res.status);
  const reader = res.body.getReader();
  const chunks = [];
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value);
    onBytes(value.length);
  }
  return new Blob(chunks, { type: res.headers.get("content-type") || "" });
}

async function sizeOf(path) {
  try {
    const res = await fetch(base + path, { method: "HEAD" });
    return Number(res.headers.get("content-length")) || 0;
  } catch {
    return 0;
  }
}

export async function preloadMenu(onProgress, timeout = 15000) {
  const files = ["video/menu-poster.jpg", "video/" + pickVideo()];
  const sizes = await Promise.all(files.map(sizeOf));
  const total = sizes.reduce((a, b) => a + b, 0) || 3e6;
  let got = 0;
  const tick = (n) => {
    got += n;
    onProgress(Math.min(1, got / total));
  };
  const all = Promise.all(
    files.map((f) =>
      download(f, tick)
        .then(
          (blob) =>
            (urls[f.startsWith("video/menu-loop") ? "video" : "poster"] =
              URL.createObjectURL(blob)),
        )
        .catch(() => {}),
    ),
  );
  // a slow connection should not keep the player staring at the loader forever
  await Promise.race([all, new Promise((r) => setTimeout(r, timeout))]);
  onProgress(1);
}

export const preloaded = (key) => urls[key];
