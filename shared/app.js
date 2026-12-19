import "@fontsource-variable/manrope/index.css";
import "@fontsource-variable/fraunces/index.css";
import "@fontsource/barlow-condensed/latin-700.css";
import "./style.css";
import {
  createIcons,
  Search,
  Bookmark,
  Heart,
  ArrowRight,
  ArrowLeft,
  ArrowUpRight,
  Activity,
  Mountain,
  Zap,
  X,
  ChevronRight,
  Menu,
  Share2,
  UserRound,
  Trash2,
  Clock3,
  ChevronLeft,
} from "lucide";
import {
  onAuthStateChanged,
  sendEmailVerification,
  updateProfile,
} from "firebase/auth";
import {
  getDocs,
  getDoc,
  collection,
  doc,
  query,
  where,
  orderBy,
  limit,
  setDoc,
  addDoc,
  deleteDoc,
  serverTimestamp,
} from "firebase/firestore";
const icons = () =>
  createIcons({
    icons: {
      Search,
      Bookmark,
      Heart,
      ArrowRight,
      ArrowLeft,
      ArrowUpRight,
      Activity,
      Mountain,
      Zap,
      X,
      ChevronRight,
      Menu,
      Share2,
      UserRound,
      Trash2,
      Clock3,
      ChevronLeft,
    },
  });
const $ = (s) => document.querySelector(s),
  esc = (v) =>
    String(v ?? "")
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;");
const icon = (n) => '<i data-lucide="' + n + '"></i>';
export default function start(name, fb, initial) {
  const site = name.toLowerCase(),
    travel = site === "travelvista",
    sport = site === "sportzone";
  const categories = [...new Set(initial.map((s) => s.category))];
  const path = location.pathname.split("/").pop().replace(".html", "");
  const page =
    path === "index"
      ? ""
      : path === "article"
        ? "read"
        : path === "category"
          ? new URLSearchParams(location.search).get("name") || "all"
          : path;
  function links() {
    document.querySelectorAll('a[href^="#"]').forEach((a) => {
      const tag = a.getAttribute("href").slice(1);
      a.href = tag.startsWith("read/")
        ? "article.html?id=" + tag.slice(5)
        : categories.includes(tag)
          ? "category.html?name=" + tag
          : (tag || "index") + ".html";
    });
  }
  const logo = `<a class="logo" href="#">${icon(travel ? "mountain" : sport ? "zap" : "activity")}${name}</a>`;
  const read = (s) =>
    Math.ceil((s.body.length + s.summary.length) / 1100) + " min read";
  let articles = initial,
    user,
    admin = false,
    library = {},
    slide = 0,
    timer,
    loaded = false;
  const staticPage = $("main").innerHTML;
  $("footer .logo").outerHTML = logo;
  const dialog = $("dialog");
  function toast(t) {
    clearTimeout(timer);
    $("[role=status]").textContent = t;
    timer = setTimeout(() => ($("[role=status]").textContent = ""), 4500);
  }
  function error(e) {
    console.warn(e.code || e.message);
    toast(
      (e.code || "Please try again").replace("auth/", "").replaceAll("-", " "),
    );
  }
  function modal(html) {
    dialog.innerHTML = `<button class="close" aria-label="Close" data-act="close">${icon("x")}</button>${html}`;
    if (!dialog.open) dialog.showModal();
    icons();
    dialog.querySelector("input")?.focus();
  }
  function nav() {
    const links = ["Home", ...categories]
      .map(
        (c) =>
          `<a class="${page === (c === "Home" ? "" : c) ? "active" : ""}" href="#${c === "Home" ? "" : c}">${c}</a>`,
      )
      .join("");
    $("header").innerHTML =
      `${logo}<nav>${links}</nav><div class="tools"><button aria-label="Search" data-act="search">${icon("search")}</button><a href="#saved" aria-label="Saved stories">${icon("bookmark")}</a><button class="primary" data-act="${user ? "account" : "login"}">${user ? icon("user-round") + " Profile" : "Sign in"}</button><button class="menu" aria-label="Menu" data-act="menu">${icon("menu")}</button></div>`;
  }
  const bookmark = (s) =>
    `<button aria-label="Save story" aria-pressed="${!!library[s.id]?.saved}" data-act="saved" data-id="${s.id}">${icon("bookmark")}</button>`;
  function cards(rows) {
    return `<div class="cards">${rows.map((s) => `<article><a href="#read/${s.id}"><img loading="lazy" src="./${s.image}.jpg" alt=""><small>${esc(s.category)}</small><h3>${esc(s.title)}</h3><p>${esc(s.summary)}</p></a><div class="meta">${read(s)} ${bookmark(s)}</div></article>`).join("")}</div>`;
  }
  function hero() {
    const s = articles[slide % articles.length];
    return `<section class="hero"><img src="./${s.image}.jpg" alt=""><div class="copy"><small>${travel ? "Destination guide" : sport ? "Match analysis" : "Editor’s pick"} &nbsp; / &nbsp; ${esc(s.category)}</small><h1><a href="#read/${s.id}">${esc(s.title)}</a></h1><p>${esc(s.summary)}</p><a class="primary" href="#read/${s.id}">${travel ? "Explore story" : sport ? "Read analysis" : "Read story"} ${icon("arrow-right")}</a></div><div class="slides"><button data-act="prev" aria-label="Previous story">${icon("chevron-left")}</button>0${slide + 1} / 03<button data-act="next" aria-label="Next story">${icon("chevron-right")}</button></div></section>`;
  }
  function ad(slot) {
    const s = articles.findLast((a) => a.id !== articleId);
    return `<aside data-slot="${slot}"><small>Advertisement · House ad</small><a href="#read/${s.id}"><img alt="" src="./${s.image}.jpg"><strong>${esc(s.title)}</strong>${icon("arrow-up-right")}</a></aside>`;
  }
  function home() {
    const rail = articles.slice(1, 4);
    return `<div class="lead">${hero()}<section class="rail"><h2>${travel ? "Travel notes" : sport ? "Top stories" : "Trending now"}</h2>${rail.map((s, i) => `<a href="#read/${s.id}"><img src="./${s.image}.jpg" alt=""><div><small>${esc(s.category)}</small><h3>${esc(s.title)}</h3><span>${read(s)}</span></div></a>`).join("")}</section></div><section><div class="heading"><h2>${travel ? "More escapes" : sport ? "Beyond the headlines" : "Latest stories"}</h2><a href="#all">View all ${icon("arrow-right")}</a></div>${cards(articles.slice(4, 7))}</section>${ad("banner")}`;
  }
  function story(s) {
    const list = collection(fb.articles, s.id, "comments");
    getDocs(query(list, orderBy("at", "desc"), limit(50)))
      .then((r) => {
        if (articleId !== s.id) return;
        $("#comments").innerHTML =
          r.docs
            .map((d) => {
              let c = d.data();
              return `<p><b>${esc(c.author)}</b> ${c.uid === user?.uid || admin ? `<button aria-label="Remove comment" data-act="remove" data-id="${d.id}">${icon("trash-2")}</button>` : ""}<br>${esc(c.text)}</p>`;
            })
            .join("") || "Be the first to comment.";
        icons();
      })
      .catch(() => {
        if ($("#comments"))
          $("#comments").textContent = "Comments are unavailable.";
      });
    return `<div class="reading"><section><a href="#${s.category}">← ${esc(s.category)}</a><h1>${esc(s.title)}</h1><p>${esc(s.summary)}</p><div class="meta">${name} desk · ${read(s)} <div class="tools">${bookmark(s)}<button aria-label="Like" data-act="liked" data-id="${s.id}" aria-pressed="${!!library[s.id]?.liked}">${icon("heart")}</button><button aria-label="Share article" data-act="share">${icon("share-2")}</button></div></div><img src="./${s.image}.jpg" alt="">${s.body
      .split("\n\n")
      .map((p, i) => `<p>${esc(p)}</p>${i === 0 ? ad("inline") : ""}`)
      .join(
        "",
      )}<h2>Discussion</h2>${user?.emailVerified ? '<form id="comment"><textarea required maxlength="800" name="text" placeholder="Add a comment"></textarea><button class="primary">Post comment</button></form>' : `<button class="primary" data-act="${user ? "verify" : "login"}">${user ? "Verify email to comment" : "Sign in to comment"}</button>`}<div id="comments">Loading comments…</div></section><section><h2>Keep reading</h2>${cards(articles.filter((a) => a.id !== s.id).slice(0, 2))}${ad("sidebar")}</section></div>`;
  }
  function render() {
    nav();
    const id = articleId;
    let html;
    if (!page) html = home();
    else if (["signup", "login", "reset"].includes(page)) html = staticPage;
    else if (page === "profile") html = profile();
    else if (page === "admin") html = editor();
    else if (page === "read") {
      const s = articles.find((a) => a.id === id);
      html = s
        ? story(s)
        : loaded
          ? '<h2>Story unavailable</h2><a href="#">Back home</a>'
          : "Loading…";
    } else if (page === "about" || page === "privacy")
      html = `<section class="info"><h1>${page === "about" ? "About " + name : "Privacy"}</h1><p>${page === "about" ? name + " is a student publication about " + categories.join(", ") + ". Our articles are original editorial examples. Photography is from Unsplash. House ads promote stories on this site." : "Firebase Authentication manages your account. Saved stories and likes are private. Comments display your chosen profile name publicly. You can delete your own comments or remove saved items at any time. House ad counters stay in this browser."}</p></section>`;
    else {
      const privatePage = ["saved", "liked"].includes(page);
      const rows = articles.filter((s) =>
        privatePage
          ? library[s.id]?.[page]
          : page === "all" || s.category === page,
      );
      html = `<section><h1>${page === "all" ? "All stories" : privatePage ? (page === "saved" ? "Saved stories" : "Liked stories") : esc(page)}</h1>${privatePage && !user ? '<button class="primary" data-act="login">Sign in to view your library</button>' : rows.length ? cards(rows) : '<p>Nothing here yet. <a href="#">Browse stories →</a></p>'}</section>`;
    }
    if (!["login", "signup", "reset"].includes(page))
      $("main").innerHTML = html;
    links();
    icons();
    document.title = ($("main h1")?.textContent || "Home") + " | " + name;
    document.querySelectorAll("aside").forEach((a) => observer.observe(a));
  }
  function count(a, type) {
    const key = site + ":" + a.dataset.slot + ":" + type;
    try {
      localStorage.setItem(key, String(Number(localStorage.getItem(key)) + 1));
    } catch {}
  }
  const seen = new Set();
  const observer = new IntersectionObserver(
    (entries) =>
      entries.forEach((e) => {
        if (e.intersectionRatio >= 0.5) {
          if (!seen.has(e.target.dataset.slot)) {
            count(e.target, "view");
            seen.add(e.target.dataset.slot);
          }
          observer.unobserve(e.target);
        }
      }),
    { threshold: 0.5 },
  );
  function profile() {
    if (!user)
      return '<h2>Your profile</h2><a class="primary" href="login.html">Sign in</a>';
    return `<section class="auth"><h2>Your profile</h2><p>${esc(user.email)}</p><form id="profile"><label>Display name<input name="display" required maxlength="60" value="${esc(user.displayName)}"></label><button class="primary">Save changes</button></form><p><a href="saved.html">Saved stories</a> · <a href="liked.html">Liked stories</a></p>${admin ? '<a href="admin.html">Manage articles</a>' : ""}<p>${user.emailVerified ? "Email verified" : '<button data-act="verify">Send verification email</button>'}</p><button data-act="logout">Sign out</button></section>`;
  }
  function editor() {
    if (!admin)
      return "<h2>Editors only</h2><p>Sign in with an authorized editor account.</p>";
    return `<section class="info"><h2>Publish a story</h2><form id="editor"><label>Headline<input required name="title" maxlength="110"></label><label>Category<select name="category">${categories.map((c) => `<option>${c}</option>`).join("")}</select></label><label>Cover photo<select name="image">${initial.map((a) => `<option value="${a.image}">${esc(a.title)}</option>`).join("")}</select></label><label>Summary<input name="summary" required maxlength="220"></label><label>Article<textarea name="body" rows="9" required></textarea></label><button class="primary">Publish</button></form><h2>Published stories</h2>${articles.map((a) => `<p>${esc(a.title)} <button data-act="edit" data-id="${a.id}">Edit</button></p>`).join("")}</section>`;
  }
  function search() {
    modal(
      '<h2>Find a story</h2><input type="search" placeholder="Search articles" aria-label="Search articles"><div id="results"></div>',
    );
    const input = dialog.querySelector("input");
    input.oninput = () => {
      $("#results").innerHTML =
        articles
          .filter((a) =>
            (a.title + a.category + a.summary)
              .toLowerCase()
              .includes(input.value.trim().toLowerCase()),
          )
          .map((a) => `<a href="article.html?id=${a.id}">${esc(a.title)} →</a>`)
          .join("") || "No stories found.";
    };
    input.oninput();
  }
  const articleId = new URLSearchParams(location.search).get("id");
  const libraryRef = () => collection(fb.db, "users", user.uid, "library");
  document.addEventListener("click", async (e) => {
    const ad = e.target.closest("aside");
    if (ad) count(ad, "click");
    const b = e.target.closest("[data-act]");
    if (!b) return;
    const { act, id } = b.dataset;
    try {
      if (act === "menu") $("nav").classList.toggle("open");
      if (act === "google") {
        if (b.disabled) return;
        b.disabled = true;
        b.setAttribute("aria-busy", "true");
        const label = b.textContent;
        b.textContent = "Waiting for Google…";
        try {
          await fb.loginWithGoogle();
          location.replace("profile.html");
        } catch (err) {
          const messages = {
            "auth/popup-blocked": "Allow pop-ups for this site and try Google again.",
            "auth/popup-closed-by-user": "Google sign-in cancelled. You can try again.",
            "auth/cancelled-popup-request": "Please use the latest Google sign-in window.",
            "auth/unauthorized-domain": "This domain needs to be authorized in Firebase Authentication.",
            "auth/network-request-failed": "Check your connection and try Google again.",
          };
          if (messages[err.code]) toast(messages[err.code]);
          else error(err);
        } finally {
          b.disabled = false;
          b.removeAttribute("aria-busy");
          b.textContent = label;
        }
        return;
      }
      if (act === "login") location.href = "login.html";
      if (act === "account") location.href = "profile.html";
      if (act === "search") search();
      if (act === "close") dialog.close();
      if (act === "next" || act === "prev") {
        slide = (slide + (act === "next" ? 1 : 2)) % 3;
        $(".hero").outerHTML = hero();
        links();
        icons();
      }
      if (act === "logout") {
        await fb.logout();
        location.href = "index.html";
      }
      if (act === "verify") {
        await sendEmailVerification(user);
        toast("Check your email, then refresh this page.");
      }
      if (act === "share") {
        await navigator.clipboard.writeText(location.href);
        toast("Story link copied");
      }
      if (act === "saved" || act === "liked") {
        if (!user) {
          location.href = "login.html";
          return;
        }
        const value = {
          saved: false,
          liked: false,
          ...library[id],
          [act]: !library[id]?.[act],
        };
        b.disabled = true;
        await setDoc(doc(libraryRef(), id), value);
        library[id] = value;
        b.setAttribute("aria-pressed", String(value[act]));
        if (["saved", "liked"].includes(page)) render();
        toast(
          value[act]
            ? act === "saved"
              ? "Story saved"
              : "Story liked"
            : "Removed",
        );
      }
      if (act === "remove" && confirm("Remove this comment?")) {
        await deleteDoc(doc(fb.articles, articleId, "comments", id));
        render();
      }
      if (act === "edit" && admin) {
        const f = $("#editor");
        f.dataset.id = id;
        const story = articles.find((a) => a.id === id);
        for (const key of ["title", "body", "summary", "category", "image"])
          f.elements[key].value = story[key];
        f.scrollIntoView();
      }
    } catch (err) {
      error(err);
    } finally {
      b.disabled = false;
    }
  });
  document.addEventListener("submit", async (e) => {
    e.preventDefault();
    const f = e.target,
      x = Object.fromEntries(new FormData(f)),
      b = f.querySelector("button");
    b.disabled = true;
    try {
      if (f.id === "login") {
        await fb.login(x.email, x.password);
        location.href = "profile.html";
      }
      if (f.id === "signup") {
        const r = await fb.signup(x.email, x.password);
        await updateProfile(r.user, { displayName: x.display.trim() });
        await sendEmailVerification(r.user);
        location.href = "profile.html";
      }
      if (f.id === "reset") {
        await fb.resetPassword(x.email);
        toast("If registered, check your email for a reset link.");
      }
      if (f.id === "profile") {
        await updateProfile(user, { displayName: x.display.trim() });
        toast("Profile updated");
      }
      if (f.id === "comment") {
        if (!x.text.trim()) return;
        await addDoc(collection(fb.articles, articleId, "comments"), {
          uid: user.uid,
          author: (user.displayName || "Reader").slice(0, 60),
          text: x.text.trim(),
          at: serverTimestamp(),
        });
        render();
      }
      if (f.id === "editor" && admin) {
        const ref = f.dataset.id
          ? doc(fb.articles, f.dataset.id)
          : doc(fb.articles);
        await setDoc(ref, {
          ...x,
          image: Number(x.image),
          published: true,
          updated: serverTimestamp(),
        });
        location.href = "article.html?id=" + ref.id;
      }
    } catch (err) {
      error(err);
    } finally {
      b.disabled = false;
    }
  });
  async function load() {
    try {
      if (
        ["login", "signup", "reset", "profile", "about", "privacy"].includes(
          page,
        )
      )
        return;
      const rows = await getDocs(
        query(fb.articles, where("published", "==", true), limit(100)),
      );
      const updates = rows.docs
        .map((d) => ({ ...d.data(), id: d.id }))
        .filter((a) => typeof a.body === "string" && Number.isInteger(a.image))
        .sort((a, b) => b.updated?.seconds - a.updated?.seconds);
      articles = [
        ...updates.filter((d) => !initial.some((a) => a.id === d.id)),
        ...initial.map((a) => updates.find((d) => d.id === a.id) || a),
      ];
    } catch {
      toast("Offline edition · showing original stories");
    }
    loaded = true;
    if (!document.activeElement.closest("form")) render();
  }
  onAuthStateChanged(fb.auth, async (u) => {
    user = u;
    library = {};
    admin = false;
    if (user)
      try {
        const [role, items] = await Promise.all([
          getDoc(doc(fb.db, "editors", u.uid)),
          getDocs(libraryRef()),
        ]);
        if (user !== u) return;
        admin = role.exists();
        library = Object.fromEntries(items.docs.map((d) => [d.id, d.data()]));
      } catch (err) {
        error(err);
      }
    if (!document.activeElement.closest("form")) render();
  });
  render();
  load();
}

