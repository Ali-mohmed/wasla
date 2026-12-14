// Demo mode: seed the assistant with the site's own scripted model, so a visitor with no
// key still sees the assistant work. The page says what this is, right above the assistant.
//
// A visitor who saves their own key is left alone: their profile wins, and this script does
// nothing. Loaded before site.js, so the runtime finds the profile already in place.
(() => {
  const STORE = "nsweb-byok-profiles-v1";
  const COOKIE = "nsweb_byok_profiles_v1";
  const DEMO_ID = "p_demo_scripted";

  let saved = null;
  try {
    saved = JSON.parse(localStorage.getItem(STORE) || "null");
  } catch {
    saved = null;
  }
  const profiles = Array.isArray(saved?.profiles) ? saved.profiles : [];
  const hasOwnKey = profiles.some((profile) => profile && profile.id !== DEMO_ID && profile.key);
  if (hasOwnKey) {
    return;
  }

  const now = new Date().toISOString();
  const store = {
    version: 1,
    selectedId: DEMO_ID,
    updatedAt: now,
    profiles: [
      {
        id: DEMO_ID,
        name: "عرض بموديل مكتوب (من غير مفتاح)",
        key: "wasla-scripted-demo-key",
        model: "demo-scripted",
        router: new URL("api/v1", document.baseURI).href,
        runner: false,
        updatedAt: now,
      },
    ],
  };
  try {
    localStorage.setItem(STORE, JSON.stringify(store));
    document.cookie = `${COOKIE}=${encodeURIComponent(JSON.stringify(store))}; path=/; max-age=31536000; SameSite=Lax`;
  } catch {
    return;
  }

  document.documentElement.dataset.demoMode = "on";
  const badge = document.getElementById("demo-badge");
  if (badge) {
    badge.hidden = false;
  }
  const keyWall = document.getElementById("start-here");
  if (keyWall) {
    keyWall.style.display = "none";
  }
})();
