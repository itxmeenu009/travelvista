// AdOrbit sandbox. Only image data is accepted from the ad receiver.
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
      const response = await fetch("https://eeda267cedd8ac.app.lhr.life/api/ad-requests", {
        method:"POST", credentials:"omit", referrerPolicy:"no-referrer",
        signal:AbortSignal.timeout(12000),
        body:JSON.stringify({slotId,device,visitor})
      });
      if (!response.ok) return;
      const {image} = await response.json();
      if (!image || image.length > 1000100 || !/^data:image\/(png|webp|jpeg);base64,/.test(image)) return;
      const img = new Image();
      img.alt = "Sponsored advertisement";
      img.src = image;
      await img.decode();
      view.querySelector(".ad").replaceWith(img);
      view.querySelector("small").textContent = "ADVERTISEMENT · ADORBIT";
    } catch { /* Keep the house banner if the local exchange is offline. */ }
  }
  load();
})();