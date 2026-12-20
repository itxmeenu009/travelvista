// AdOrbit sandbox. Render the winning image and HTTPS destination.
(() => {
  const script = document.currentScript;
  const slotId = Number(script.dataset.slot);
  const host = document.createElement("div");
  host.setAttribute("aria-label", "Advertisement");
  host.style.cssText = "max-width:728px;margin:18px auto;padding:0 12px;box-sizing:content-box";
  document.querySelector("header").after(host);
  const view = host.attachShadow({mode:"open"});
  view.innerHTML = `<style>
    .ad{display:flex;align-items:center;justify-content:space-between;min-height:72px;box-sizing:border-box;gap:12px;border-radius:14px;background:radial-gradient(circle at 84% 160%,#70dcea 0%,transparent 44%),linear-gradient(115deg,#102449,#3852bf);padding:14px 5%;font:600 clamp(13px,2vw,18px)/1.3 system-ui;color:white}
    b{font-size:1.22em;letter-spacing:-.04em}
    small{display:block;font:10px/1.6 system-ui;letter-spacing:1.5px;text-align:center;color:#718099;margin-bottom:4px}
    img{display:block;width:100%;height:clamp(66px,12vw,90px);object-fit:contain;margin:auto}
    a{display:block;overflow:hidden;border-radius:14px;background:#f4f7fc}
    a:focus-visible{outline:3px solid #2074dc;outline-offset:3px}
    a.portrait{display:flex;align-items:center;justify-content:center;gap:clamp(10px,4vw,32px);padding:12px;background:linear-gradient(120deg,#0b2038,#193959);color:white;text-decoration:none;font:600 15px/1.45 system-ui}
    a.portrait img{width:auto;max-width:55%;height:clamp(180px,38vw,286px);margin:0;border-radius:8px}
    .cta{min-width:0;overflow-wrap:anywhere}
    .cta span{display:block;border-radius:24px;padding:9px 14px;margin-top:12px;background:white;color:#133353;text-align:center;font-size:13px}
  </style><small>ADORBIT · HOUSE AD</small><div class="ad"><b>AdOrbit</b><span>Reach your audience here</span></div>`;
  const api = "https://adorbit-backend.vercel.app/ads/api/";
  const house = view.querySelector(".ad").cloneNode(true);
  const label = view.querySelector("small");
  let observer, version, expiryTimer, deadline = 0, busy = false;
  function expire() {
    clearTimeout(expiryTimer);
    if (!deadline) return;
    const left = deadline - Date.now();
    if (left > 0) {
      expiryTimer = setTimeout(expire, Math.min(left, 2147483647));
      return;
    }
    version = undefined;
    fallback();
    refresh();
  }
  const key = "adorbit-viewer-" + slotId;
  let visitor = crypto.randomUUID();
  try {
    visitor = localStorage.getItem(key) || visitor;
    localStorage.setItem(key, visitor);
  } catch {}
  function show(node, caption) {
    observer?.disconnect();
    view.querySelector(".ad, a").replaceWith(node);
    label.textContent = caption;
  }
  function fallback() { deadline = 0; clearTimeout(expiryTimer); show(house.cloneNode(true), "ADORBIT · HOUSE AD"); }
  function track(ticket, kind) {
    if (!ticket) return;
    fetch(api + "ad-events", {
      method: "POST", credentials: "omit", referrerPolicy: "no-referrer",
      keepalive: true, body: JSON.stringify({ticket, kind})
    }).catch(() => {});
  }
  async function refresh() {
    if (busy || document.hidden || !host.isConnected) return;
    busy = true;
    try {
      const options = {credentials: "omit", referrerPolicy: "no-referrer"};
      const check = await fetch(api + "ad-version?slot=" + slotId, {
        ...options, signal: AbortSignal.timeout(15000)
      });
      if (!check.ok) return;
      const state = (await check.json()).version;
      if (!state || state === version) return;
      if (state === "inactive") {
        version = state;
        fallback();
        return;
      }
      const device = innerWidth < 640 ? "Mobile" : innerWidth < 1024 ? "Tablet" : "Desktop";
      const response = await fetch(api + "ad-requests", {
        ...options, method: "POST", signal: AbortSignal.timeout(20000),
        body: JSON.stringify({slotId, device, visitor})
      });
      if (!response.ok) return;
      const {image, destination, ticket, remainingMs} = await response.json();
      version = state;
      fallback();
      if (!image || !destination || image.length > 1000100 ||
          !/^data:image\/(png|webp|jpeg);base64,/.test(image)) return;
      const end = remainingMs > 0 ? Date.now() + remainingMs : 0;
      const url = new URL(destination);
      if (url.protocol !== "https:" || url.username || url.password) return;
      const link = document.createElement("a");
      link.href = url.href;
      link.target = "_blank";
      link.rel = "noopener noreferrer sponsored";

      link.title = "Visit " + url.hostname;
      const img = new Image();
      img.alt = "Sponsored advertisement · " + url.hostname;
      img.src = image;
      await img.decode();
      link.append(img);
      if (img.naturalHeight > img.naturalWidth) {
        link.className = "portrait";
        const caption = document.createElement("div");
        caption.className = "cta";
        caption.textContent = url.hostname;
        const button = document.createElement("span");
        button.textContent = "Visit site ↗";
        caption.append(button);
        link.append(caption);
      }
      link.addEventListener("click", () => track(ticket, "click"));
      link.addEventListener("auxclick", e => {if (e.button === 1) track(ticket, "click");});
      if (end && end <= Date.now()) return;
      deadline = end;
      expire();
      show(link, "ADVERTISEMENT · " + url.hostname);
      const seen = new IntersectionObserver(entries => {
        if (entries.some(e => e.isIntersecting && e.intersectionRatio >= 0.5)) {
          seen.disconnect();
          track(ticket, "view");
        }
      }, {threshold: 0.5});
      observer = seen;
      seen.observe(link);
    } catch { /* Retry the version check on the next visible interval. */ }
    finally { busy = false; }
  }
  refresh();
  const timer = setInterval(() => host.isConnected ? refresh() : clearInterval(timer), 10000);
  document.addEventListener("visibilitychange", () => { expire(); refresh(); });
  window.addEventListener("pageshow", expire);
})();
