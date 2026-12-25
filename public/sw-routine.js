// Pulled into the Reps service worker (sw.js) by vite.config.js.
//
// The worker that shipped before the routine page existed answers every page
// under /reps/ with the app. A browser still holding that worker opens
// /reps/routine/ and gets the app instead. The same visit fetches this newer
// worker, so the first time this one replaces an older one it reloads any tab
// sitting on a routine address, and the reload gets the real page.
//
// It does this once per browser. A note in the cache records that it is done,
// so later updates of the app never reload a routine tab in the middle of a
// video.

const DONE = '/reps/sw-routine-done';
let replacing = false;

self.addEventListener('install', () => {
  replacing = !!self.registration.active;
});

self.addEventListener('activate', (event) => {
  event.waitUntil(reloadRoutineTabsOnce());
});

async function reloadRoutineTabsOnce() {
  try {
    const notes = await caches.open('reps-routine');
    if (await notes.match(DONE)) return;
    await notes.put(DONE, new Response('1'));
    if (!replacing) return;
    await self.clients.claim();
    const tabs = await self.clients.matchAll({ type: 'window' });
    for (const tab of tabs) {
      if (!new URL(tab.url).pathname.startsWith('/reps/routine')) continue;
      // Not awaited: the reload cannot finish until this worker has finished
      // starting up, and this worker is not finished until this function returns.
      // The address goes without its #3: Safari treats a move to the same
      // address with the same # as a jump inside the page and loads nothing.
      tab.navigate(tab.url.split('#')[0]).catch(() => {});
    }
  } catch (e) {
    // Nothing to undo. The page loads correctly on the next visit either way.
  }
}
