// Fetches the menu picture before the menu shows up, so Newton never pops in late.
const base = import.meta.env.BASE_URL;

export function preloadMenu(onProgress, timeout = 8000) {
  const img = new Image();
  img.src = `${base}img/newton.webp`;
  const ready = (img.decode ? img.decode() : Promise.resolve()).catch(() => {});
  onProgress(0.4);
  return Promise.race([ready, new Promise((r) => setTimeout(r, timeout))]).then(() =>
    onProgress(1),
  );
}
