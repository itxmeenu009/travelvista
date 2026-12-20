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
  </style><small>ADORBIT · HOUSE AD</small><div class="ad"><b>AdOrbit</b><span>Reach your audience here</span></div>`;
  async function load() {
    try {
      const key = "adorbit-viewer-" + slotId;
      let visitor = crypto.randomUUID();
      try {
        visitor = localStorage.getItem(key) || visitor;
        localStorage.setItem(key, visitor);
      } catch {}
      const device = innerWidth < 640 ? "Mobile" : innerWidth < 1024 ? "Tablet" : "Desktop";
      const response = await fetch("https://adorbit-backend.vercel.app/ads/api/ad-requests", {
        method:"POST", credentials:"omit", referrerPolicy:"no-referrer",
        signal:AbortSignal.timeout(20000),
        body:JSON.stringify({slotId,device,visitor})
      });
      if (!response.ok) return;
      const {image,destination} = await response.json();
      if (!image || !destination) return;
      const url = new URL(destination);
      if (url.protocol !== "https:" || url.username || url.password) return;
      const link = document.createElement("a");
      link.href = url.href;
      link.target = "_blank";
      link.rel = "noopener noreferrer sponsored";
      link.style.display = "block";
      link.title = "Visit " + url.hostname;
      if (!image || image.length > 1000100 || !/^data:image\/(png|webp|jpeg);base64,/.test(image)) return;
      const img = new Image();
      img.alt = "Sponsored advertisement";
      img.src = image;
      await img.decode();
      link.append(img);
      view.querySelector(".ad").replaceWith(link);
      view.querySelector("small").textContent = "ADVERTISEMENT · " + url.hostname;
    } catch { /* Keep the house banner if the local exchange is offline. */ }
  }
  load();
})();