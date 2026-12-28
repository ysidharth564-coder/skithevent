/* ===========================================================
   SKITHEVENTS — Platform Engine (Modules 01–09)
   Zero-build modular JS backed by live Supabase Auth + RLS
   - Module 01: Curated Event Gallery + Lightbox
   - Module 02: Auth (Login, Signup, Forgot/Reset, Profile, Role Menu)
   - Module 03: Customer Dashboard + Safety Drawer
   - Module 04: Event Booking System (#/book)
   - Module 05: Interactive Smart Budget Planner (#/budget-planner)
   - Module 06: Admin Panel (#/admin) — Overview, Bookings, Inquiries, Customers, Services, Reviews
   - Module 07: Vendor Management (Directory CRUD + Event Assignment)
   - Module 08: Safety & Sustainability (Contacts, Checklist, Food Waste)
   - Module 09: Real DB Reports & Analytics + CSV Export
=========================================================== */

(() => {
  const SUPABASE_URL = "https://saewfklgakjkkrwizfwj.supabase.co";
  const SUPABASE_ANON_KEY = "sb_publishable_vNBS_utciEGNaH6sJghemQ_OOHYzPXz";
  const WHATSAPP_NUMBER = "919279269357";
  const SESSION_KEY = "skit_sb_session";
  const GUEST_BUDGET_KEY = "skit_guest_budget_v1";

  const formatINR = (n) => "₹" + Number(n || 0).toLocaleString("en-IN", { maximumFractionDigits: 0 });
  const esc = (s) =>
    String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const toast = (msg) => {
    const el = document.getElementById("toastBanner");
    if (!el) return;
    el.textContent = msg;
    el.hidden = false;
    clearTimeout(window.__skitToastTimer);
    window.__skitToastTimer = setTimeout(() => { el.hidden = true; }, 4000);
  };
  const statusClass = (s) => `status-${String(s || "pending").toLowerCase().replace(/\s+/g, "-")}`;

  /* ---------------------------
     Lightweight Supabase Client
  ---------------------------- */
  let authSession = (() => {
    try { return JSON.parse(localStorage.getItem(SESSION_KEY) || "null"); } catch { return null; }
  })();
  let currentUser = authSession?.user || null;
  let currentProfile = null;
  let pendingBookDraft = null; // passes budget planner category/budget to /book
  let postAuthRedirect = null;

  const saveSession = (sess) => {
    authSession = sess;
    currentUser = sess?.user || null;
    if (sess) localStorage.setItem(SESSION_KEY, JSON.stringify(sess));
    else localStorage.removeItem(SESSION_KEY);
  };

  const getToken = () => authSession?.access_token || SUPABASE_ANON_KEY;

  const sbFetch = async (path, opts = {}) => {
    const headers = {
      apikey: SUPABASE_ANON_KEY,
      Authorization: `Bearer ${getToken()}`,
      "Content-Type": "application/json",
      ...(opts.headers || {}),
    };
    const res = await fetch(`${SUPABASE_URL}${path}`, { ...opts, headers });
    if (res.status === 204) return null;
    const text = await res.text();
    let data = null;
    try { data = text ? JSON.parse(text) : null; } catch { data = text; }
    if (!res.ok) {
      const msg = data?.msg || data?.message || data?.error_description || data?.error || `HTTP ${res.status}`;
      throw new Error(msg);
    }
    return data;
  };

  const authApi = {
    async signUp(email, password, full_name, phone) {
      const data = await sbFetch("/auth/v1/signup", {
        method: "POST",
        headers: { Authorization: `Bearer ${SUPABASE_ANON_KEY}` },
        body: JSON.stringify({ email, password, data: { full_name, phone } }),
      });
      if (data?.access_token) saveSession(data);
      return data;
    },
    async signIn(email, password) {
      const data = await sbFetch("/auth/v1/token?grant_type=password", {
        method: "POST",
        headers: { Authorization: `Bearer ${SUPABASE_ANON_KEY}` },
        body: JSON.stringify({ email, password }),
      });
      if (data?.access_token) saveSession(data);
      await loadProfile();
      renderNavAuth();
      return data;
    },
    async signOut() {
      try {
        if (authSession?.access_token) {
          await sbFetch("/auth/v1/logout", { method: "POST" });
        }
      } catch { /* ignore */ }
      saveSession(null);
      currentProfile = null;
      renderNavAuth();
    },
    async recover(email) {
      return sbFetch("/auth/v1/recover", {
        method: "POST",
        headers: { Authorization: `Bearer ${SUPABASE_ANON_KEY}` },
        body: JSON.stringify({ email, redirect_to: `${window.location.origin}${window.location.pathname}#/reset-password` }),
      });
    },
    async updatePassword(password) {
      return sbFetch("/auth/v1/user", {
        method: "PUT",
        body: JSON.stringify({ password }),
      });
    },
  };

  const loadProfile = async () => {
    if (!currentUser?.id || !authSession?.access_token) {
      currentProfile = null;
      return null;
    }
    try {
      const rows = await sbFetch(`/rest/v1/profiles?id=eq.${currentUser.id}&select=*&limit=1`);
      currentProfile = rows?.[0] || null;
      return currentProfile;
    } catch (e) {
      console.warn("Profile load failed:", e.message);
      return null;
    }
  };

  const isAdmin = () => currentProfile?.role === "admin";

  /* ---------------------------
     Module 01: Curated Event Gallery
  ---------------------------- */
  const GALLERY_ITEMS = [
    { img: "assets/birthday/birthday-02.jpg", cat: "birthdays", label: "Birthdays", title: "Royal Butterfly & Marquee Ring", ctx: "Birthday" },
    { img: "assets/service-wedding.jpg", cat: "weddings", label: "Weddings", title: "Jaipur Courtyard Mandap", ctx: "Wedding" },
    { img: "assets/service-college.jpg", cat: "college", label: "College & Social", title: "Cultural Fest Stage Night", ctx: "College/Social" },
    { img: "assets/birthday/birthday-01.jpg", cat: "birthdays", label: "Birthdays", title: "Rose Chrome Neon Ring", ctx: "Birthday" },
    { img: "assets/why-us-showcase.jpg", cat: "anniversaries", label: "Anniversaries", title: "Candlelight Silk Archway", ctx: "Anniversary" },
    { img: "assets/birthday/birthday-04.jpg", cat: "birthdays", label: "Birthdays", title: "Royal Blue Star Marquee", ctx: "Birthday" },
    { img: "assets/service-catering.jpg", cat: "college", label: "College & Social", title: "Luxury Banquet & Catering", ctx: "Corporate" },
    { img: "assets/birthday/birthday-12.jpg", cat: "birthdays", label: "Birthdays", title: "Dreamy Starry Night Setup", ctx: "Birthday" },
  ];

  const galleryGrid = document.getElementById("eventGalleryGrid");
  const galleryFilters = document.querySelectorAll("[data-gal-filter]");
  let activeGalItems = GALLERY_ITEMS;

  const renderGallery = (filter = "all") => {
    if (!galleryGrid) return;
    activeGalItems = filter === "all" ? GALLERY_ITEMS : GALLERY_ITEMS.filter((i) => i.cat === filter);
    galleryGrid.innerHTML = activeGalItems
      .map(
        (g, idx) => `
      <article class="gallery-item" data-gal-idx="${idx}" tabindex="0" role="button" aria-label="View ${esc(g.title)}">
        <img src="${g.img}" alt="${esc(g.title)}" loading="lazy" />
        <div class="gallery-caption">
          <span class="gallery-caption-cat">${esc(g.label)}</span>
          <strong class="gallery-caption-title">${esc(g.title)}</strong>
        </div>
      </article>`
      )
      .join("");

    galleryGrid.querySelectorAll("[data-gal-idx]").forEach((card) => {
      const open = () => openGalleryLightbox(Number(card.dataset.galIdx));
      card.addEventListener("click", open);
      card.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); open(); } });
    });
  };

  const openGalleryLightbox = (idx) => {
    const lb = document.getElementById("imageLightbox");
    const item = activeGalItems[idx];
    if (!lb || !item) return;
    document.getElementById("lightboxImg").src = item.img;
    document.getElementById("lightboxImg").alt = item.title;
    document.getElementById("lightboxPrice").textContent = item.label;
    document.getElementById("lightboxTitle").textContent = item.title;
    document.getElementById("lightboxDesc").textContent = "Custom crafted in Jaipur by SKITHEVENTS.";
    const waBtn = document.getElementById("lightboxWhatsAppBtn");
    waBtn.href = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(`Hi SKITHEVENTS! I would like to book a setup similar to "${item.title}".`)}`;
    const selBtn = document.getElementById("lightboxSelectBtn");
    selBtn.querySelector("span").textContent = "Book a Similar Setup";
    selBtn.onclick = () => {
      lb.hidden = true;
      document.body.style.overflow = "";
      pendingBookDraft = { category: item.cat === "weddings" ? "Wedding" : item.cat === "anniversaries" ? "Anniversary" : item.cat === "college" ? "College Fest / Social" : "Birthday", budget: "" };
      navigate("#/book");
    };
    lb.hidden = false;
    document.body.style.overflow = "hidden";
  };

  galleryFilters.forEach((btn) => {
    btn.addEventListener("click", () => {
      galleryFilters.forEach((b) => b.classList.toggle("active", b === btn));
      renderGallery(btn.dataset.galFilter);
    });
  });
  renderGallery("all");

  /* ---------------------------
     Navbar Auth Mount
  ---------------------------- */
  const renderNavAuth = () => {
    const mount = document.getElementById("navAuthMount");
    const mobileAuth = document.getElementById("mobileAuthLink");
    if (!mount) return;
    if (!currentUser) {
      mount.innerHTML = `<a href="#/login" class="btn btn-outline btn-sm nav-login-btn">Login</a>`;
      if (mobileAuth) { mobileAuth.textContent = "Login"; mobileAuth.href = "#/login"; }
      return;
    }
    const name = currentProfile?.full_name || currentUser.email?.split("@")[0] || "Account";
    const init = name.slice(0, 1).toUpperCase();
    mount.innerHTML = `
      <button type="button" class="user-menu-trigger" id="userMenuBtn" aria-expanded="false">
        <span class="user-avatar-dot">${esc(init)}</span>
        <span>${esc(name.split(" ")[0])}</span>
        <span aria-hidden="true">▾</span>
      </button>
      <div class="user-dropdown" id="userDropdown" hidden>
        <a href="#/dashboard">Dashboard</a>
        <a href="#/budget-planner">Budget Planner</a>
        <a href="#/book">Book New Event</a>
        <a href="#/profile">Profile</a>
        ${isAdmin() ? `<a href="#/admin" class="admin-link">Admin Panel ★</a>` : ""}
        <button type="button" id="navLogoutBtn" class="logout-link">Logout</button>
      </div>`;
    if (mobileAuth) { mobileAuth.textContent = `Account (${name.split(" ")[0]})`; mobileAuth.href = "#/dashboard"; }
    const btn = document.getElementById("userMenuBtn");
    const dd = document.getElementById("userDropdown");
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      dd.hidden = !dd.hidden;
      btn.setAttribute("aria-expanded", String(!dd.hidden));
    });
    document.getElementById("navLogoutBtn").addEventListener("click", async () => {
      await authApi.signOut();
      toast("Logged out successfully");
      closePlatformView();
    });
  };
  document.addEventListener("click", () => {
    const dd = document.getElementById("userDropdown");
    if (dd) dd.hidden = true;
  });

  /* ---------------------------
     SPA Hash Router
  ---------------------------- */
  const view = document.getElementById("platformView");
  const navigate = (hash) => { window.location.hash = hash; };
  const closePlatformView = () => {
    if (!view) return;
    view.hidden = true;
    view.innerHTML = "";
    document.body.style.overflow = "";
    if (window.location.hash.startsWith("#/")) {
      history.replaceState(null, "", window.location.pathname + "#home");
    }
  };

  const topbar = (title) => `
    <div class="platform-topbar">
      <div class="container platform-topbar-inner">
        <a href="#home" class="brand-logo" id="pBackHomeBtn">
          <span class="logo-mark-wrap logo-mark-sm"><img src="assets/logo.png" alt="SKITHEVENTS" class="logo-mark-img" /><span class="logo-sheen"></span></span>
          <span class="brand-wordmark">
            <span class="brand-name" style="font-size:1.05rem">SKITHEVENTS</span>
            <span class="brand-tagline">${esc(title)}</span>
          </span>
        </a>
        <div class="platform-back-links">
          <a href="#home" class="btn btn-outline btn-sm">← Website</a>
          <a href="#/budget-planner" class="btn btn-outline btn-sm">Budget Planner</a>
          ${currentUser ? `<a href="#/dashboard" class="btn btn-outline btn-sm">Dashboard</a><a href="#/book" class="btn btn-gold btn-sm">+ Book Event</a>` : `<a href="#/login" class="btn btn-gold btn-sm">Login</a>`}
          ${isAdmin() ? `<a href="#/admin" class="btn btn-outline btn-sm">Admin</a>` : ""}
        </div>
      </div>
    </div>`;

  const openShell = (title, bodyHtml) => {
    view.innerHTML = `${topbar(title)}<div class="container">${bodyHtml}</div>`;
    view.hidden = false;
    document.body.style.overflow = "hidden";
    view.scrollTop = 0;
  };

  /* ---------------------------
     Module 02: Auth Views
  ---------------------------- */
  const renderLogin = () => {
    openShell("CUSTOMER LOGIN", `
      <div class="auth-shell p-card p-card-gold">
        <h1 class="auth-title">Welcome Back</h1>
        <p class="auth-sub">Sign in to manage your bookings, safety plans, and saved budgets.</p>
        <form id="pLoginForm" class="inquiry-form">
          <div class="form-group"><label>Email</label><input type="email" id="lEmail" required placeholder="you@example.com" /></div>
          <div class="form-group" style="margin-top:0.9rem"><label>Password</label><input type="password" id="lPass" required placeholder="••••••••" /></div>
          <div class="form-error" id="lErr"></div>
          <button type="submit" class="btn btn-gold btn-full"><span>Login</span></button>
        </form>
        <div class="auth-links">
          <a href="#/signup">Create an account →</a>
          <a href="#/forgot-password">Forgot password?</a>
        </div>
      </div>`);
    document.getElementById("pLoginForm").addEventListener("submit", async (e) => {
      e.preventDefault();
      const err = document.getElementById("lErr");
      err.textContent = "";
      const btn = e.target.querySelector("button");
      btn.disabled = true;
      try {
        await authApi.signIn(document.getElementById("lEmail").value.trim(), document.getElementById("lPass").value);
        toast("Welcome back to SKITHEVENTS!");
        const dest = postAuthRedirect || (isAdmin() ? "#/admin" : "#/dashboard");
        postAuthRedirect = null;
        navigate(dest);
      } catch (ex) { err.textContent = ex.message; }
      finally { btn.disabled = false; }
    });
  };

  const renderSignup = () => {
    openShell("CREATE ACCOUNT", `
      <div class="auth-shell p-card p-card-gold">
        <h1 class="auth-title">Create Your Account</h1>
        <p class="auth-sub">Book events faster, track budgets, and access safety plans in one place.</p>
        <form id="pSignupForm" class="inquiry-form">
          <div class="form-group"><label>Full Name *</label><input type="text" id="sName" required placeholder="Rahul Sharma" /></div>
          <div class="form-group" style="margin-top:0.8rem"><label>Phone Number *</label><input type="tel" id="sPhone" required placeholder="+91 98765 43210" /></div>
          <div class="form-group" style="margin-top:0.8rem"><label>Email *</label><input type="email" id="sEmail" required placeholder="you@example.com" /></div>
          <div class="form-group" style="margin-top:0.8rem"><label>Password * (min 6 chars)</label><input type="password" id="sPass" minlength="6" required placeholder="Create password" /></div>
          <div class="form-error" id="sErr"></div>
          <button type="submit" class="btn btn-gold btn-full"><span>Create Account</span></button>
        </form>
        <div class="auth-links"><a href="#/login">← Already have an account? Login</a></div>
      </div>`);
    document.getElementById("pSignupForm").addEventListener("submit", async (e) => {
      e.preventDefault();
      const err = document.getElementById("sErr"); err.textContent = "";
      const name = document.getElementById("sName").value.trim();
      const phone = document.getElementById("sPhone").value.trim();
      const email = document.getElementById("sEmail").value.trim();
      const pass = document.getElementById("sPass").value;
      if (phone.replace(/\D/g, "").length < 10) { err.textContent = "Please enter a valid 10-digit phone number."; return; }
      try {
        const res = await authApi.signUp(email, pass, name, phone);
        await subscribeEmailForOffers({ email, full_name: name, marketing_consent: true, source: "register" });
        if (res?.access_token) {
          await loadProfile(); renderNavAuth();
          toast("Account created successfully!");
          navigate(postAuthRedirect || "#/dashboard");
          postAuthRedirect = null;
        } else {
          toast("Verification email sent! Please check your inbox.");
          navigate("#/login");
        }
      } catch (ex) { err.textContent = ex.message; }
    });
  };

  const renderForgot = () => {
    openShell("RESET PASSWORD", `
      <div class="auth-shell p-card p-card-gold">
        <h1 class="auth-title">Forgot Password</h1>
        <p class="auth-sub">Enter your registered email and we will send a password reset link.</p>
        <form id="pForgotForm" class="inquiry-form">
          <div class="form-group"><label>Email</label><input type="email" id="fEmail" required placeholder="you@example.com" /></div>
          <div class="form-error" id="fErr"></div>
          <button type="submit" class="btn btn-gold btn-full">Send Reset Link</button>
        </form>
        <div class="auth-links"><a href="#/login">← Back to Login</a></div>
      </div>`);
    document.getElementById("pForgotForm").addEventListener("submit", async (e) => {
      e.preventDefault();
      const err = document.getElementById("fErr"); err.textContent = "";
      try {
        await authApi.recover(document.getElementById("fEmail").value.trim());
        toast("Password reset link sent to your email!");
      } catch (ex) { err.textContent = ex.message; }
    });
  };

  const renderResetPassword = () => {
    openShell("SET NEW PASSWORD", `
      <div class="auth-shell p-card p-card-gold">
        <h1 class="auth-title">Set New Password</h1>
        <form id="pResetForm" class="inquiry-form">
          <div class="form-group"><label>New Password</label><input type="password" id="rPass" minlength="6" required /></div>
          <div class="form-error" id="rErr"></div>
          <button type="submit" class="btn btn-gold btn-full">Update Password</button>
        </form>
      </div>`);
    document.getElementById("pResetForm").addEventListener("submit", async (e) => {
      e.preventDefault();
      const err = document.getElementById("rErr"); err.textContent = "";
      try {
        await authApi.updatePassword(document.getElementById("rPass").value);
        toast("Password updated!");
        navigate("#/dashboard");
      } catch (ex) { err.textContent = ex.message; }
    });
  };

  const renderProfile = async () => {
    if (!currentUser) { postAuthRedirect = "#/profile"; return navigate("#/login"); }
    await loadProfile();
    openShell("MY PROFILE", `
      <div class="auth-shell p-card p-card-gold">
        <h1 class="auth-title">Profile Settings</h1>
        <p class="auth-sub">Account Email: <strong>${esc(currentUser.email)}</strong> • Role: <span class="status-pill status-confirmed">${esc(currentProfile?.role || "customer")}</span></p>
        <form id="pProfileForm" class="inquiry-form">
          <div class="form-group"><label>Full Name</label><input type="text" id="prName" value="${esc(currentProfile?.full_name || "")}" required /></div>
          <div class="form-group" style="margin-top:0.85rem"><label>Phone Number</label><input type="tel" id="prPhone" value="${esc(currentProfile?.phone || "")}" required /></div>
          <label class="consent-check"><input type="checkbox" id="prConsent" ${currentProfile?.marketing_consent ? "checked" : ""} /><span>Send me exclusive offers, festive discounts &amp; event deals via email.</span></label>
          <div class="form-error" id="prErr"></div>
          <button type="submit" class="btn btn-gold btn-full">Save Profile</button>
        </form>
        <div class="auth-links"><a href="#/dashboard">← Back to Dashboard</a><button type="button" id="prLogout" style="color:#f87171">Logout</button></div>
      </div>`);
    document.getElementById("pProfileForm").addEventListener("submit", async (e) => {
      e.preventDefault();
      try {
        await sbFetch(`/rest/v1/profiles?id=eq.${currentUser.id}`, {
          method: "PATCH",
          headers: { Prefer: "return=minimal" },
          body: JSON.stringify({
            full_name: document.getElementById("prName").value.trim(),
            phone: document.getElementById("prPhone").value.trim(),
            marketing_consent: Boolean(document.getElementById("prConsent").checked),
          }),
        });
        await loadProfile(); renderNavAuth();
        toast("Profile updated!");
      } catch (ex) { document.getElementById("prErr").textContent = ex.message; }
    });
    document.getElementById("prLogout").addEventListener("click", async () => { await authApi.signOut(); closePlatformView(); });
  };

  /* ---------------------------
     Module 03: Customer Dashboard
  ---------------------------- */
  const renderDashboard = async () => {
    if (!currentUser) { postAuthRedirect = "#/dashboard"; return navigate("#/login"); }
    await loadProfile();
    openShell("CUSTOMER DASHBOARD", `<div class="p-empty">Loading your dashboard...</div>`);
    let bookings = [], plans = [];
    try {
      [bookings, plans] = await Promise.all([
        sbFetch(`/rest/v1/bookings?user_id=eq.${currentUser.id}&order=created_at.desc`),
        sbFetch(`/rest/v1/budget_plans?user_id=eq.${currentUser.id}&order=created_at.desc`),
      ]);
    } catch (e) { toast(e.message); }
    bookings = bookings || [];
    plans = plans || [];
    const today = new Date().toISOString().slice(0, 10);
    const upcoming = bookings.filter((b) => b.event_date >= today && b.status !== "Cancelled" && b.status !== "Completed").length;
    const completed = bookings.filter((b) => b.status === "Completed").length;

    openShell("CUSTOMER DASHBOARD", `
      <div class="p-card p-card-gold" style="margin-bottom:1.5rem;display:flex;justify-content:space-between;flex-wrap:wrap;gap:1rem;align-items:center">
        <div>
          <span class="section-eyebrow" style="margin-bottom:0.2rem">WELCOME BACK</span>
          <h1 style="font-family:var(--font-display);font-size:1.9rem">${esc(currentProfile?.full_name || currentUser.email)}</h1>
          <p style="color:var(--text-secondary);font-size:0.88rem">${esc(currentProfile?.phone || "No phone yet")} • ${esc(currentUser.email)} • <a href="#/profile" style="color:var(--gold-bright)">Edit Profile</a></p>
        </div>
        <div class="p-row-actions">
          <a href="#/book" class="btn btn-gold btn-sm">+ Book New Event</a>
          <a href="#/budget-planner" class="btn btn-outline btn-sm">Open Budget Planner</a>
        </div>
      </div>

      <div class="p-stats-grid">
        <div class="p-stat-card"><span class="p-stat-label">Total Bookings</span><strong class="p-stat-val">${bookings.length}</strong></div>
        <div class="p-stat-card"><span class="p-stat-label">Upcoming Events</span><strong class="p-stat-val">${upcoming}</strong></div>
        <div class="p-stat-card"><span class="p-stat-label">Completed Events</span><strong class="p-stat-val">${completed}</strong></div>
        <div class="p-stat-card"><span class="p-stat-label">Saved Budget Plans</span><strong class="p-stat-val">${plans.length}</strong></div>
      </div>

      <div class="p-card">
        <h2 style="font-family:var(--font-display);font-size:1.45rem;margin-bottom:1rem">Booking History</h2>
        ${bookings.length === 0 ? `<div class="p-empty">No bookings yet. Click <strong>+ Book New Event</strong> to plan your celebration!</div>` : `
          <div class="p-table-wrap">
            <table class="p-table">
              <thead><tr><th>Booking ID</th><th>Category</th><th>Date</th><th>Location</th><th>Guests</th><th>Budget</th><th>Status</th><th>Details</th></tr></thead>
              <tbody>
                ${bookings.map((b) => `
                  <tr>
                    <td><strong style="color:var(--gold-bright)">${esc(b.booking_code)}</strong></td>
                    <td>${esc(b.event_category)}</td>
                    <td>${esc(b.event_date)}</td>
                    <td>${esc(b.location)}</td>
                    <td>${b.guest_count}</td>
                    <td>${formatINR(b.estimated_budget_inr)}</td>
                    <td><span class="status-pill ${statusClass(b.status)}">${esc(b.status)}</span></td>
                    <td><button type="button" class="p-btn-mini" data-bk-detail="${b.id}">View & Safety</button></td>
                  </tr>`).join("")}
              </tbody>
            </table>
          </div>`}
        <div id="bookingDetailDrawer" style="margin-top:1.25rem"></div>
      </div>`);

    view.querySelectorAll("[data-bk-detail]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const b = bookings.find((x) => x.id === btn.dataset.bkDetail);
        if (!b) return;
        let safety = null;
        try {
          const rows = await sbFetch(`/rest/v1/event_safety_plans?booking_id=eq.${b.id}&limit=1`);
          safety = rows?.[0] || null;
        } catch { /* ignore */ }
        const contacts = Array.isArray(safety?.emergency_contacts) ? safety.emergency_contacts : [];
        const checks = Array.isArray(safety?.checklist) ? safety.checklist : [];
        document.getElementById("bookingDetailDrawer").innerHTML = `
          <div class="p-card p-card-gold">
            <h3 style="font-family:var(--font-display);font-size:1.3rem;margin-bottom:0.6rem">Booking ${esc(b.booking_code)} — Details & Safety Plan</h3>
            <p style="font-size:0.88rem;color:var(--text-secondary);margin-bottom:0.5rem"><strong>Services:</strong> ${(b.selected_services || []).map(esc).join(", ") || "Custom"}</p>
            <p style="font-size:0.88rem;color:var(--text-secondary);margin-bottom:1rem"><strong>Special Requirements:</strong> ${esc(b.special_requirements || "None")}</p>
            ${safety ? `
              <p style="font-size:0.86rem;margin-bottom:0.4rem"><strong>Nearest Hospital:</strong> ${esc(safety.nearest_hospital || "To be assigned")}</p>
              <div style="margin-top:0.6rem"><strong style="font-size:0.84rem;color:var(--gold-bright)">Emergency Contacts (Read-Only):</strong>
                ${contacts.length ? contacts.map((c) => `<div style="font-size:0.83rem;color:var(--text-secondary)">• ${esc(c.name)} (${esc(c.role)}) — ${esc(c.phone)}</div>`).join("") : `<div style="font-size:0.82rem;color:var(--text-muted)">Pending admin update.</div>`}
              </div>
              ${checks.length ? `<div style="margin-top:0.6rem"><strong style="font-size:0.84rem;color:var(--gold-bright)">Safety Checklist:</strong>${checks.map((c) => `<div style="font-size:0.82rem">${c.done ? "✓" : "○"} ${esc(c.label)}</div>`).join("")}</div>` : ""}
            ` : `<p style="font-size:0.84rem;color:var(--text-muted)">Our team will attach your event safety & emergency contact sheet closer to the event date.</p>`}
          </div>`;
      });
    });
  };

  /* ---------------------------
     Module 04: Event Booking System (#/book)
  ---------------------------- */
  const renderBook = async () => {
    if (!currentUser) {
      postAuthRedirect = "#/book";
      toast("Please login or create an account to book your event.");
      return navigate("#/login");
    }
    await loadProfile();
    let services = [];
    try {
      services = await sbFetch("/rest/v1/services?is_active=eq.true&order=sort_order.asc");
    } catch { /* fallback below */ }
    if (!services || !services.length) {
      services = [
        { name: "Birthday Celebrations", starting_price_inr: 2200 },
        { name: "Wedding & Anniversary Events", starting_price_inr: 15000 },
        { name: "College & Social Events", starting_price_inr: 8500 },
        { name: "Vendor & Catering Coordination", starting_price_inr: 5000 },
      ];
    }
    const today = new Date().toISOString().slice(0, 10);
    const preCat = pendingBookDraft?.category || "Birthday Celebration";
    const preBud = pendingBookDraft?.budget || "";
    pendingBookDraft = null;

    openShell("BOOK YOUR EVENT", `
      <div class="p-card p-card-gold" style="max-width:860px;margin:0 auto">
        <h1 style="font-family:var(--font-display);font-size:2rem;margin-bottom:0.35rem">Book Your Event</h1>
        <p style="color:var(--text-secondary);font-size:0.9rem;margin-bottom:1.5rem">Complete the details below to receive an official <strong>SKT-</strong> booking ID instantly.</p>
        <form id="pBookForm" class="inquiry-form">
          <div class="form-grid">
            <div class="form-group"><label>Customer Name *</label><input type="text" id="bkName" value="${esc(currentProfile?.full_name || "")}" required /></div>
            <div class="form-group"><label>Phone Number *</label><input type="tel" id="bkPhone" value="${esc(currentProfile?.phone || "")}" required /></div>
        <div class="form-group">
          <label>Event Category *</label>
          <select id="bkCat" required>
            ${["Birthday", "Wedding", "Anniversary", "College/Social", "Corporate", "Custom"].map((c) => `<option value="${c}" ${c === preCat ? "selected" : ""}>${c}</option>`).join("")}
          </select>
        </div>
            <div class="form-group"><label>Event Date *</label><input type="date" id="bkDate" min="${today}" required /></div>
            <div class="form-group"><label>Location / Venue Area *</label><input type="text" id="bkLoc" required placeholder="e.g., Vaishali Nagar, Malviya Nagar, Jaipur" /></div>
            <div class="form-group"><label>Guest Count *</label><input type="number" id="bkGuests" min="1" value="50" required /></div>
            <div class="form-group form-group-full">
              <label>Selected Services</label>
              <div class="chip-group">
                ${services.map((s) => `<label class="service-check-chip"><input type="checkbox" name="bkSvc" value="${esc(s.name)}" /><span>${esc(s.name)} (${formatINR(s.starting_price_inr)}+)</span></label>`).join("")}
              </div>
            </div>
            <div class="form-group form-group-full">
              <label>Estimated Budget (₹) *</label>
              <input type="number" id="bkBudget" min="0" step="100" value="${esc(preBud)}" placeholder="e.g., 15000" required />
            </div>
            <div class="form-group form-group-full"><label>Special Requirements / Theme Notes</label><textarea id="bkNotes" rows="3" placeholder="Color theme, balloons, food preference, medical/safety notes..."></textarea></div>
          </div>
          <div class="form-error" id="bkErr"></div>
          <button type="submit" class="btn btn-gold btn-full"><span>Confirm Booking Request</span></button>
        </form>
        <div id="bkDone" hidden class="form-success"></div>
      </div>`);

    view.querySelectorAll(".service-check-chip input").forEach((inp) => {
      inp.addEventListener("change", () => inp.closest(".service-check-chip").classList.toggle("selected", inp.checked));
    });

    document.getElementById("pBookForm").addEventListener("submit", async (e) => {
      e.preventDefault();
      const err = document.getElementById("bkErr"); err.textContent = "";
      const phone = document.getElementById("bkPhone").value.trim();
      if (phone.replace(/\D/g, "").length < 10) { err.textContent = "Please enter a valid 10-digit phone number."; return; }
      const selected_services = [...view.querySelectorAll('input[name="bkSvc"]:checked')].map((i) => i.value);
      const payload = {
        user_id: currentUser.id,
        booking_code: "",
        customer_name: document.getElementById("bkName").value.trim(),
        customer_phone: phone,
        event_category: document.getElementById("bkCat").value,
        event_date: document.getElementById("bkDate").value,
        location: document.getElementById("bkLoc").value.trim(),
        guest_count: Number(document.getElementById("bkGuests").value || 1),
        selected_services,
        estimated_budget_inr: Number(document.getElementById("bkBudget").value || 0),
        special_requirements: document.getElementById("bkNotes").value.trim(),
        status: "Pending",
        final_revenue_inr: null,
      };
      try {
        const rows = await sbFetch("/rest/v1/bookings", {
          method: "POST",
          headers: { Prefer: "return=representation" },
          body: JSON.stringify(payload),
        });
        const bk = rows?.[0];
        const code = bk?.booking_code || "SKT-NEW";
        const waMsg = `Hi SKITHEVENTS! New Booking ${code}\nCategory: ${payload.event_category}\nDate: ${payload.event_date}\nLocation: ${payload.location}\nGuests: ${payload.guest_count}\nBudget: ${formatINR(payload.estimated_budget_inr)}`;
        e.target.hidden = true;
        const done = document.getElementById("bkDone");
        done.hidden = false;
        done.innerHTML = `
          <div class="success-icon">✓</div>
          <h3>Booking Request Received!</h3>
          <p class="ref-code-pill">${esc(code)}</p>
          <p>Your event booking is saved in Supabase with status <strong>Pending</strong>.</p>
          <div class="success-actions">
            <a href="#/dashboard" class="btn btn-gold">View in Dashboard</a>
            <a href="https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(waMsg)}" target="_blank" rel="noopener" class="btn btn-outline">Share on WhatsApp</a>
          </div>`;
        toast(`Booking saved: ${code}`);
      } catch (ex) { err.textContent = ex.message; }
    });
  };

  /* ---------------------------
     Module 05: Smart Budget Planner (#/budget-planner)
  ---------------------------- */
  const STARTER_ITEMS = [
    { item_name: "Venue", category: "Venue", estimated_cost_inr: 0, notes: "" },
    { item_name: "Balloon / Theme Decor", category: "Decor", estimated_cost_inr: 3500, notes: "" },
    { item_name: "Catering & Cake", category: "Catering", estimated_cost_inr: 4000, notes: "" },
    { item_name: "Photography", category: "Media", estimated_cost_inr: 2000, notes: "" },
    { item_name: "Sound / DJ", category: "Audio", estimated_cost_inr: 1500, notes: "" },
    { item_name: "Safety & Medical Kit", category: "Safety", estimated_cost_inr: 500, notes: "" },
    { item_name: "Contingency Buffer", category: "Buffer", estimated_cost_inr: 1000, notes: "" },
  ];

  const renderBudgetPlanner = async () => {
    let savedPlans = [], myBookings = [];
    if (currentUser) {
      try {
        [savedPlans, myBookings] = await Promise.all([
          sbFetch(`/rest/v1/budget_plans?user_id=eq.${currentUser.id}&order=created_at.desc`),
          sbFetch(`/rest/v1/bookings?user_id=eq.${currentUser.id}&order=created_at.desc`),
        ]);
      } catch { /* ignore */ }
    }
    let state = (() => {
      try { return JSON.parse(localStorage.getItem(GUEST_BUDGET_KEY) || "null"); } catch { return null; }
    })() || { title: "My Celebration Plan", event_category: "Birthday Celebration", target_budget_inr: 15000, booking_id: "", items: structuredClone(STARTER_ITEMS) };

    const draw = () => {
      localStorage.setItem(GUEST_BUDGET_KEY, JSON.stringify(state));
      const totalEst = state.items.reduce((s, r) => s + Math.max(0, Number(r.estimated_cost_inr || 0)), 0);
      const target = Math.max(0, Number(state.target_budget_inr || 0));
      const rem = target - totalEst;
      const pct = target > 0 ? Math.min(100, Math.round((totalEst / target) * 100)) : totalEst > 0 ? 100 : 0;
      const over = totalEst > target && target > 0;

      openShell("SMART BUDGET PLANNER", `
        <div class="p-card p-card-gold" style="margin-bottom:1.5rem">
          <div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:1rem;align-items:center;margin-bottom:1.15rem">
            <div>
              <h1 style="font-family:var(--font-display);font-size:1.95rem">Smart Budget Planner</h1>
              <p style="color:var(--text-secondary);font-size:0.88rem">${currentUser ? "Save unlimited plans directly to your SKITHEVENTS account." : "Using local preview — login to save plans to the cloud."}</p>
            </div>
            <div class="p-row-actions">
              <button type="button" class="btn btn-outline btn-sm" id="bpAddRow">+ Add Expense</button>
              ${currentUser ? `<button type="button" class="btn btn-gold btn-sm" id="bpSaveCloud">Save Plan to Account</button>` : `<a href="#/login" class="btn btn-gold btn-sm">Login to Save</a>`}
              <button type="button" class="btn btn-outline btn-sm" id="bpUseToBook">Use This Budget to Book Event →</button>
            </div>
          </div>

          <div class="form-grid">
            <div class="form-group"><label>Plan Title</label><input type="text" id="bpTitle" value="${esc(state.title)}" /></div>
            <div class="form-group"><label>Event Category</label>
              <select id="bpCat">${["Birthday Celebration", "Wedding & Anniversary", "College Fest / Social", "Corporate Event", "Custom"].map((c) => `<option ${c === state.event_category ? "selected" : ""}>${c}</option>`).join("")}</select>
            </div>
            <div class="form-group"><label>Total Target Budget (₹)</label><input type="number" id="bpTarget" min="0" step="500" value="${target}" /></div>
            <div class="form-group"><label>Link to Existing Booking (Optional)</label>
              <select id="bpBooking"><option value="">— Not linked —</option>${(myBookings || []).map((b) => `<option value="${b.id}" ${b.id === state.booking_id ? "selected" : ""}>${esc(b.booking_code)} (${esc(b.event_category)})</option>`).join("")}</select>
            </div>
          </div>

          <div class="p-stats-grid" style="margin-top:1.25rem;margin-bottom:0.5rem">
            <div class="p-stat-card"><span class="p-stat-label">Target Budget</span><strong class="p-stat-val">${formatINR(target)}</strong></div>
            <div class="p-stat-card"><span class="p-stat-label">Total Estimated</span><strong class="p-stat-val">${formatINR(totalEst)}</strong></div>
            <div class="p-stat-card"><span class="p-stat-label">Remaining</span><strong class="p-stat-val" style="color:${over ? "#f87171" : "#34d399"}">${formatINR(rem)}</strong></div>
            <div class="p-stat-card"><span class="p-stat-label">Budget Used</span><strong class="p-stat-val">${pct}%</strong></div>
          </div>
          <div class="budget-progress-track"><div class="budget-progress-fill ${over ? "over" : ""}" style="width:${pct}%"></div></div>
          ${over ? `<div class="over-budget-warn">⚠ Over budget by ${formatINR(Math.abs(rem))}. Adjust estimates or increase your target budget.</div>` : ""}
        </div>

        <div class="p-card">
          <div class="p-table-wrap">
            <table class="p-table">
              <thead><tr><th>Expense Item</th><th>Category</th><th>Estimated Cost (₹)</th><th>Notes</th><th></th></tr></thead>
              <tbody>
                ${state.items.map((it, i) => `
                  <tr>
                    <td><input class="p-inline-input" style="width:100%" data-bp-field="item_name" data-i="${i}" value="${esc(it.item_name)}" /></td>
                    <td><input class="p-inline-input" style="width:120px" data-bp-field="category" data-i="${i}" value="${esc(it.category)}" /></td>
                    <td><input class="p-inline-input" style="width:115px" type="number" min="0" step="100" data-bp-field="estimated_cost_inr" data-i="${i}" value="${Number(it.estimated_cost_inr || 0)}" /></td>
                    <td><input class="p-inline-input" style="width:100%" data-bp-field="notes" data-i="${i}" value="${esc(it.notes || "")}" placeholder="Optional note" /></td>
                    <td><button type="button" class="p-btn-mini danger" data-bp-del="${i}">Delete</button></td>
                  </tr>`).join("")}
              </tbody>
            </table>
          </div>
          ${savedPlans?.length ? `<div style="margin-top:1.5rem"><h3 style="font-family:var(--font-display);margin-bottom:0.65rem">Your Saved Cloud Plans</h3><div class="p-row-actions">${savedPlans.map((p) => `<button type="button" class="p-btn-mini" data-load-plan="${p.id}">${esc(p.title)} (${formatINR(p.target_budget_inr)})</button>`).join("")}</div></div>` : ""}
        </div>`);

      document.getElementById("bpTitle").onchange = (e) => { state.title = e.target.value; localStorage.setItem(GUEST_BUDGET_KEY, JSON.stringify(state)); };
      document.getElementById("bpCat").onchange = (e) => { state.event_category = e.target.value; localStorage.setItem(GUEST_BUDGET_KEY, JSON.stringify(state)); };
      document.getElementById("bpTarget").onchange = (e) => { state.target_budget_inr = Number(e.target.value || 0); draw(); };
      document.getElementById("bpBooking").onchange = (e) => { state.booking_id = e.target.value; };
      document.getElementById("bpAddRow").onclick = () => { state.items.push({ item_name: "New Expense", category: "Other", estimated_cost_inr: 0, notes: "" }); draw(); };
      document.getElementById("bpUseToBook").onclick = () => {
        pendingBookDraft = { category: state.event_category, budget: state.target_budget_inr || totalEst };
        navigate("#/book");
      };
      view.querySelectorAll("[data-bp-field]").forEach((el) => {
        el.addEventListener("change", () => {
          const i = Number(el.dataset.i);
          state.items[i][el.dataset.bpField] = el.dataset.bpField === "estimated_cost_inr" ? Number(el.value || 0) : el.value;
          draw();
        });
      });
      view.querySelectorAll("[data-bp-del]").forEach((el) => {
        el.addEventListener("click", () => { state.items.splice(Number(el.dataset.bpDel), 1); draw(); });
      });
      const saveBtn = document.getElementById("bpSaveCloud");
      if (saveBtn) {
        saveBtn.addEventListener("click", async () => {
          try {
            const created = await sbFetch("/rest/v1/budget_plans", {
              method: "POST",
              headers: { Prefer: "return=representation" },
              body: JSON.stringify({
                user_id: currentUser.id,
                booking_id: state.booking_id || null,
                title: state.title || "Untitled Plan",
                event_category: state.event_category,
                target_budget_inr: Number(state.target_budget_inr || 0),
              }),
            });
            const planId = created?.[0]?.id;
            if (planId && state.items.length) {
              await sbFetch("/rest/v1/budget_items", {
                method: "POST",
                headers: { Prefer: "return=minimal" },
                body: JSON.stringify(state.items.map((it, idx) => ({
                  plan_id: planId,
                  item_name: it.item_name || "Item",
                  category: it.category || "Other",
                  estimated_cost_inr: Number(it.estimated_cost_inr || 0),
                  notes: it.notes || "",
                  sort_order: idx,
                }))),
              });
            }
            toast("Budget plan saved to Supabase!");
            renderBudgetPlanner();
          } catch (ex) { toast("Save failed: " + ex.message); }
        });
      }
      view.querySelectorAll("[data-load-plan]").forEach((btn) => {
        btn.addEventListener("click", async () => {
          const p = savedPlans.find((x) => x.id === btn.dataset.loadPlan);
          if (!p) return;
          const items = await sbFetch(`/rest/v1/budget_items?plan_id=eq.${p.id}&order=sort_order.asc`);
          state = { title: p.title, event_category: p.event_category, target_budget_inr: Number(p.target_budget_inr), booking_id: p.booking_id || "", items: items || [] };
          draw();
        });
      });
    };
    draw();
  };

  /* ---------------------------
     Modules 06–09: Secure Admin Panel (#/admin)
  ---------------------------- */
  let adminTab = "overview";
  const renderAdmin = async (tab) => {
    if (tab) adminTab = tab;
    if (!currentUser) { postAuthRedirect = "#/admin"; return navigate("#/login"); }
    await loadProfile();
    if (!isAdmin()) {
      return openShell("ACCESS DENIED", `
        <div class="auth-shell p-card p-card-gold" style="text-align:center">
          <h1 class="auth-title" style="color:#f87171">403 — Access Denied</h1>
          <p class="auth-sub">This Admin Panel is restricted strictly to SKITHEVENTS administrators (verified via Supabase RLS).</p>
          <a href="#/dashboard" class="btn btn-gold">Go to Customer Dashboard</a>
        </div>`);
    }

    const tabs = [
      ["overview", "Overview"],
      ["bookings", "Bookings"],
      ["inquiries", "Quick Inquiries"],
      ["subscribers", "Email Subscribers"],
      ["customers", "Customers"],
      ["services", "Services & Pricing"],
      ["reviews", "Reviews Moderation"],
      ["vendors", "Vendors (M07)"],
      ["safety", "Safety & Waste (M08)"],
      ["reports", "Reports & CSV (M09)"],
    ];

    openShell("ADMIN PANEL", `
      <div class="admin-shell">
        <aside class="admin-sidebar">
          ${tabs.map(([k, lbl]) => `<button type="button" class="admin-nav-btn ${adminTab === k ? "active" : ""}" data-ad-tab="${k}">${lbl}</button>`).join("")}
        </aside>
        <div id="adminBody" class="p-card"><div class="p-empty">Loading ${adminTab}...</div></div>
      </div>`);

    view.querySelectorAll("[data-ad-tab]").forEach((btn) => {
      btn.addEventListener("click", () => renderAdmin(btn.dataset.adTab));
    });

    const body = document.getElementById("adminBody");
    try {
      if (adminTab === "overview") await renderAdminOverview(body);
      else if (adminTab === "bookings") await renderAdminBookings(body);
      else if (adminTab === "inquiries") await renderAdminInquiries(body);
      else if (adminTab === "subscribers") await renderAdminSubscribers(body);
      else if (adminTab === "customers") await renderAdminCustomers(body);
      else if (adminTab === "services") await renderAdminServices(body);
      else if (adminTab === "reviews") await renderAdminReviews(body);
      else if (adminTab === "vendors") await renderAdminVendors(body);
      else if (adminTab === "safety") await renderAdminSafety(body);
      else if (adminTab === "reports") await renderAdminReports(body);
    } catch (ex) {
      body.innerHTML = `<div class="p-empty" style="color:#fca5a5">Error: ${esc(ex.message)}</div>`;
    }
  };

  const renderAdminOverview = async (el) => {
    const [bookings, inquiries, profiles, vendors, reviews] = await Promise.all([
      sbFetch("/rest/v1/bookings?select=id,status,final_revenue_inr"),
      sbFetch("/rest/v1/inquiries?select=id"),
      sbFetch("/rest/v1/profiles?select=id"),
      sbFetch("/rest/v1/vendors?select=id"),
      sbFetch("/rest/v1/reviews?select=id"),
    ]);
    const rev = (bookings || []).filter((b) => b.status === "Completed" && b.final_revenue_inr != null).reduce((s, b) => s + Number(b.final_revenue_inr), 0);
    el.innerHTML = `
      <h2 style="font-family:var(--font-display);font-size:1.65rem;margin-bottom:1.1rem">Real-Time Overview</h2>
      <div class="p-stats-grid">
        <div class="p-stat-card"><span class="p-stat-label">Total Bookings</span><strong class="p-stat-val">${bookings.length}</strong></div>
        <div class="p-stat-card"><span class="p-stat-label">Quick Inquiries</span><strong class="p-stat-val">${inquiries.length}</strong></div>
        <div class="p-stat-card"><span class="p-stat-label">Registered Users</span><strong class="p-stat-val">${profiles.length}</strong></div>
        <div class="p-stat-card"><span class="p-stat-label">Completed Revenue</span><strong class="p-stat-val">${formatINR(rev)}</strong></div>
      </div>
      <p style="font-size:0.86rem;color:var(--text-secondary)">Vendors in directory: <strong>${vendors.length}</strong> • Reviews submitted: <strong>${reviews.length}</strong> • All metrics reflect live Supabase rows.</p>`;
  };

  const renderAdminBookings = async (el) => {
    const bookings = await sbFetch("/rest/v1/bookings?order=created_at.desc");
    el.innerHTML = `
      <h2 style="font-family:var(--font-display);font-size:1.65rem;margin-bottom:1rem">Bookings Management</h2>
      ${!bookings.length ? `<div class="p-empty">No bookings recorded yet.</div>` : `
        <div class="p-table-wrap"><table class="p-table">
          <thead><tr><th>Code</th><th>Customer</th><th>Category / Date</th><th>Budget</th><th>Status</th><th>Final Revenue (₹)</th><th>Save</th></tr></thead>
          <tbody>
            ${bookings.map((b) => `<tr>
              <td><strong style="color:var(--gold-bright)">${esc(b.booking_code)}</strong></td>
              <td>${esc(b.customer_name)}<br><small style="color:var(--text-muted)">${esc(b.customer_phone)}</small></td>
              <td>${esc(b.event_category)}<br><small>${esc(b.event_date)} • ${esc(b.location)}</small></td>
              <td>${formatINR(b.estimated_budget_inr)}</td>
              <td><select class="p-inline-input" id="bs_${b.id}">${["Pending","Confirmed","In Progress","Completed","Cancelled"].map((s) => `<option ${s === b.status ? "selected" : ""}>${s}</option>`).join("")}</select></td>
              <td><input class="p-inline-input" style="width:105px" type="number" id="br_${b.id}" value="${b.final_revenue_inr ?? ""}" placeholder="₹" /></td>
              <td><button class="p-btn-mini" data-bk-save="${b.id}">Update</button></td>
            </tr>`).join("")}
          </tbody>
        </table></div>`}`;
    el.querySelectorAll("[data-bk-save]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const id = btn.dataset.bkSave;
        const revVal = document.getElementById(`br_${id}`).value;
        await sbFetch(`/rest/v1/bookings?id=eq.${id}`, {
          method: "PATCH",
          headers: { Prefer: "return=minimal" },
          body: JSON.stringify({ status: document.getElementById(`bs_${id}`).value, final_revenue_inr: revVal === "" ? null : Number(revVal), updated_at: new Date().toISOString() }),
        });
        toast("Booking updated!");
      });
    });
  };

  const renderAdminInquiries = async (el) => {
    const rows = await sbFetch("/rest/v1/inquiries?order=created_at.desc");
    el.innerHTML = `
      <h2 style="font-family:var(--font-display);font-size:1.65rem;margin-bottom:1rem">Quick Inquiries (${rows.length})</h2>
      ${!rows.length ? `<div class="p-empty">No guest inquiries yet.</div>` : `
        <div class="p-table-wrap"><table class="p-table">
          <thead><tr><th>Name & Phone</th><th>Type / Budget</th><th>Source</th><th>Message</th><th>Action</th></tr></thead>
          <tbody>
            ${rows.map((r) => `<tr>
              <td><strong>${esc(r.name)}</strong><br><small>${esc(r.phone)}</small></td>
              <td>${esc(r.event_type)}<br><small style="color:var(--gold-bright)">${esc(r.expected_budget || "—")}</small></td>
              <td><small>${esc(r.source)}</small></td>
              <td><small>${esc(r.message || "—")}</small></td>
              <td><button class="p-btn-mini danger" data-inq-del="${r.id}">Delete</button></td>
            </tr>`).join("")}
          </tbody>
        </table></div>`}`;
    el.querySelectorAll("[data-inq-del]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        if (!confirm("Delete this inquiry permanently?")) return;
        await sbFetch(`/rest/v1/inquiries?id=eq.${btn.dataset.inqDel}`, { method: "DELETE" });
        toast("Inquiry deleted");
        renderAdmin("inquiries");
      });
    });
  };

  const renderAdminSubscribers = async (el) => {
    const rows = await sbFetch("/rest/v1/email_subscribers?order=created_at.desc");
    const opted = rows.filter((r) => r.marketing_consent);
    el.innerHTML = `
      <div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:0.75rem;align-items:center;margin-bottom:1rem">
        <h2 style="font-family:var(--font-display);font-size:1.65rem">Email Subscribers / Offers List (${rows.length})</h2>
        <div class="p-row-actions">
          <button type="button" class="btn btn-outline btn-sm" id="copyEmailsBtn">Copy Opted-In Emails</button>
          <button type="button" class="btn btn-gold btn-sm" id="exportSubsCsvBtn">Export CSV</button>
        </div>
      </div>
      <p style="font-size:0.83rem;color:var(--text-secondary);margin-bottom:1rem">
        Use this opted-in list to send festive offers &amp; discounts via Brevo, Resend, or Mailchimp (keep SMTP keys in a Supabase Edge Function — never in frontend code).
      </p>
      ${!rows.length ? `<div class="p-empty">No email subscribers yet.</div>` : `
        <div class="p-table-wrap"><table class="p-table">
          <thead><tr><th>Name</th><th>Email</th><th>Consent</th><th>Source</th><th>Date</th><th></th></tr></thead>
          <tbody>${rows.map((r) => `<tr>
            <td>${esc(r.full_name || "—")}</td>
            <td><strong>${esc(r.email)}</strong></td>
            <td><span class="status-pill ${r.marketing_consent ? "status-completed" : "status-cancelled"}">${r.marketing_consent ? "Opted In" : "No"}</span></td>
            <td><small>${esc(r.source)}</small></td>
            <td><small>${esc(String(r.created_at || "").slice(0, 10))}</small></td>
            <td><button class="p-btn-mini danger" data-sub-del="${r.id}">Delete</button></td>
          </tr>`).join("")}</tbody>
        </table></div>`}`;
    const copyBtn = document.getElementById("copyEmailsBtn");
    if (copyBtn) copyBtn.onclick = () => {
      const list = opted.map((r) => r.email).join(", ");
      navigator.clipboard?.writeText(list);
      toast(`Copied ${opted.length} opted-in email(s)!`);
    };
    const csvBtn = document.getElementById("exportSubsCsvBtn");
    if (csvBtn) csvBtn.onclick = () => {
      const hdr = ["full_name", "email", "marketing_consent", "source", "created_at"];
      const csv = [hdr.join(","), ...rows.map((r) => hdr.map((h) => `"${String(r[h] ?? "").replace(/"/g, '""')}"`).join(","))].join("\n");
      const a = document.createElement("a");
      a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8;" }));
      a.download = `skithevents-subscribers-${new Date().toISOString().slice(0, 10)}.csv`;
      a.click();
      toast("Subscribers CSV exported!");
    };
    el.querySelectorAll("[data-sub-del]").forEach((btn) => {
      btn.onclick = async () => {
        if (!confirm("Remove this subscriber?")) return;
        await sbFetch(`/rest/v1/email_subscribers?id=eq.${btn.dataset.subDel}`, { method: "DELETE" });
        renderAdmin("subscribers");
      };
    });
  };

  const renderAdminCustomers = async (el) => {
    const [profiles, bookings] = await Promise.all([
      sbFetch("/rest/v1/profiles?order=created_at.desc"),
      sbFetch("/rest/v1/bookings?select=user_id"),
    ]);
    const counts = {};
    bookings.forEach((b) => { counts[b.user_id] = (counts[b.user_id] || 0) + 1; });
    el.innerHTML = `
      <h2 style="font-family:var(--font-display);font-size:1.65rem;margin-bottom:1rem">Registered Customers (${profiles.length})</h2>
      <div class="p-table-wrap"><table class="p-table">
        <thead><tr><th>Name</th><th>Email</th><th>Phone</th><th>Role</th><th>Bookings</th></tr></thead>
        <tbody>${profiles.map((p) => `<tr><td>${esc(p.full_name || "—")}</td><td>${esc(p.email)}</td><td>${esc(p.phone || "—")}</td><td><span class="status-pill status-confirmed">${esc(p.role)}</span></td><td>${counts[p.id] || 0}</td></tr>`).join("")}</tbody>
      </table></div>`;
  };

  const renderAdminServices = async (el) => {
    const services = await sbFetch("/rest/v1/services?order=sort_order.asc");
    el.innerHTML = `
      <h2 style="font-family:var(--font-display);font-size:1.65rem;margin-bottom:1rem">Services & Pricing (CRUD)</h2>
      <form id="adSvcForm" class="form-grid" style="margin-bottom:1.5rem">
        <input class="p-inline-input" id="svName" placeholder="Service Name" required />
        <input class="p-inline-input" id="svCat" placeholder="Category (e.g. Birthday)" required />
        <input class="p-inline-input" id="svPrice" type="number" min="0" placeholder="Starting Price ₹" required />
        <button type="submit" class="btn btn-gold btn-sm">+ Add Service</button>
      </form>
      <div class="p-table-wrap"><table class="p-table">
        <thead><tr><th>Name</th><th>Category</th><th>Starting ₹</th><th>Active</th><th>Actions</th></tr></thead>
        <tbody>${services.map((s) => `<tr>
          <td>${esc(s.name)}</td><td>${esc(s.category)}</td><td>${formatINR(s.starting_price_inr)}</td>
          <td>${s.is_active ? "Yes" : "Hidden"}</td>
          <td class="p-row-actions">
            <button class="p-btn-mini" data-sv-toggle="${s.id}" data-cur="${s.is_active}">${s.is_active ? "Hide" : "Activate"}</button>
            <button class="p-btn-mini danger" data-sv-del="${s.id}">Delete</button>
          </td>
        </tr>`).join("")}</tbody>
      </table></div>`;
    document.getElementById("adSvcForm").addEventListener("submit", async (e) => {
      e.preventDefault();
      const name = document.getElementById("svName").value.trim();
      await sbFetch("/rest/v1/services", {
        method: "POST",
        headers: { Prefer: "return=minimal" },
        body: JSON.stringify({ name, slug: name.toLowerCase().replace(/[^a-z0-9]+/g, "-") + "-" + Date.now().toString().slice(-3), category: document.getElementById("svCat").value.trim(), starting_price_inr: Number(document.getElementById("svPrice").value || 0), is_active: true }),
      });
      toast("Service added!"); renderAdmin("services");
    });
    el.querySelectorAll("[data-sv-toggle]").forEach((b) => b.addEventListener("click", async () => {
      await sbFetch(`/rest/v1/services?id=eq.${b.dataset.svToggle}`, { method: "PATCH", headers: { Prefer: "return=minimal" }, body: JSON.stringify({ is_active: b.dataset.cur !== "true" }) });
      renderAdmin("services");
    }));
    el.querySelectorAll("[data-sv-del]").forEach((b) => b.addEventListener("click", async () => {
      if (!confirm("Delete service?")) return;
      await sbFetch(`/rest/v1/services?id=eq.${b.dataset.svDel}`, { method: "DELETE" });
      renderAdmin("services");
    }));
  };

  const renderAdminReviews = async (el) => {
    const rows = await sbFetch("/rest/v1/reviews?order=created_at.desc");
    el.innerHTML = `
      <h2 style="font-family:var(--font-display);font-size:1.65rem;margin-bottom:1rem">Reviews Moderation (${rows.length})</h2>
      <div class="p-table-wrap"><table class="p-table">
        <thead><tr><th>Reviewer</th><th>Rating</th><th>Comment</th><th>Status</th><th>Actions</th></tr></thead>
        <tbody>${rows.map((r) => `<tr>
          <td>${esc(r.reviewer_name)}<br><small>${esc(r.event_type)}</small></td>
          <td>${"★".repeat(r.rating)}</td>
          <td><small>${esc(r.comment)}</small></td>
          <td>${r.is_approved ? "Approved" : "Hidden"}</td>
          <td class="p-row-actions">
            <button class="p-btn-mini" data-rv-tog="${r.id}" data-cur="${r.is_approved}">${r.is_approved ? "Hide" : "Approve"}</button>
            <button class="p-btn-mini danger" data-rv-del="${r.id}">Delete</button>
          </td>
        </tr>`).join("")}</tbody>
      </table></div>`;
    el.querySelectorAll("[data-rv-tog]").forEach((b) => b.addEventListener("click", async () => {
      await sbFetch(`/rest/v1/reviews?id=eq.${b.dataset.rvTog}`, { method: "PATCH", headers: { Prefer: "return=minimal" }, body: JSON.stringify({ is_approved: b.dataset.cur !== "true" }) });
      renderAdmin("reviews");
    }));
    el.querySelectorAll("[data-rv-del]").forEach((b) => b.addEventListener("click", async () => {
      if (!confirm("Delete review?")) return;
      await sbFetch(`/rest/v1/reviews?id=eq.${b.dataset.rvDel}`, { method: "DELETE" });
      renderAdmin("reviews");
    }));
  };

  const renderAdminVendors = async (el) => {
    const [vendors, bookings, assigns] = await Promise.all([
      sbFetch("/rest/v1/vendors?order=created_at.desc"),
      sbFetch("/rest/v1/bookings?order=created_at.desc"),
      sbFetch("/rest/v1/booking_vendors?order=created_at.desc"),
    ]);
    el.innerHTML = `
      <h2 style="font-family:var(--font-display);font-size:1.65rem;margin-bottom:1rem">Vendor Directory & Event Coordination</h2>
      <form id="adVenForm" class="form-grid" style="margin-bottom:1.25rem">
        <input class="p-inline-input" id="vName" placeholder="Vendor Name" required />
        <select class="p-inline-input" id="vCat">${["Decor/Balloon Artist","Catering","Photography","Venue","Sound/DJ","Medical/Safety","Other"].map((c) => `<option>${c}</option>`).join("")}</select>
        <input class="p-inline-input" id="vPhone" placeholder="Phone" required />
        <input class="p-inline-input" id="vPrice" type="number" min="0" placeholder="Base Price ₹" />
        <button type="submit" class="btn btn-gold btn-sm">+ Add Vendor</button>
      </form>
      <div class="p-table-wrap" style="margin-bottom:1.5rem"><table class="p-table">
        <thead><tr><th>Name</th><th>Category</th><th>Phone</th><th>Base ₹</th><th>Status</th><th></th></tr></thead>
        <tbody>${vendors.length ? vendors.map((v) => `<tr><td>${esc(v.name)}</td><td>${esc(v.service_category)}</td><td>${esc(v.phone)}</td><td>${formatINR(v.base_price_inr)}</td><td>${esc(v.availability_status)}</td><td><button class="p-btn-mini danger" data-v-del="${v.id}">Delete</button></td></tr>`).join("") : `<tr><td colspan="6" style="text-align:center;color:var(--text-muted)">No vendors added yet.</td></tr>`}</tbody>
      </table></div>
      <h3 style="font-family:var(--font-display);margin-bottom:0.6rem">Assign Vendor to Booking</h3>
      <form id="adAssignForm" class="form-grid">
        <select class="p-inline-input" id="asBk" required><option value="">Select Booking</option>${bookings.map((b) => `<option value="${b.id}">${esc(b.booking_code)} — ${esc(b.customer_name)}</option>`).join("")}</select>
        <select class="p-inline-input" id="asVn" required><option value="">Select Vendor</option>${vendors.map((v) => `<option value="${v.id}">${esc(v.name)} (${esc(v.service_category)})</option>`).join("")}</select>
        <input class="p-inline-input" id="asPrice" type="number" min="0" placeholder="Agreed Price ₹" required />
        <button type="submit" class="btn btn-gold btn-sm">Assign Vendor</button>
      </form>
      <p style="margin-top:0.85rem;font-size:0.84rem;color:var(--text-secondary)">Active assignments: <strong>${assigns.length}</strong> • Total committed cost: <strong>${formatINR(assigns.reduce((s, a) => s + Number(a.agreed_price_inr || 0), 0))}</strong></p>`;
    document.getElementById("adVenForm").addEventListener("submit", async (e) => {
      e.preventDefault();
      await sbFetch("/rest/v1/vendors", {
        method: "POST", headers: { Prefer: "return=minimal" },
        body: JSON.stringify({ name: document.getElementById("vName").value.trim(), service_category: document.getElementById("vCat").value, phone: document.getElementById("vPhone").value.trim(), base_price_inr: Number(document.getElementById("vPrice").value || 0), city: "Jaipur" }),
      });
      toast("Vendor added!"); renderAdmin("vendors");
    });
    document.getElementById("adAssignForm").addEventListener("submit", async (e) => {
      e.preventDefault();
      await sbFetch("/rest/v1/booking_vendors", {
        method: "POST", headers: { Prefer: "return=minimal" },
        body: JSON.stringify({ booking_id: document.getElementById("asBk").value, vendor_id: document.getElementById("asVn").value, agreed_price_inr: Number(document.getElementById("asPrice").value || 0), assignment_status: "Assigned" }),
      });
      toast("Vendor assigned to booking!"); renderAdmin("vendors");
    });
    el.querySelectorAll("[data-v-del]").forEach((b) => b.addEventListener("click", async () => {
      if (!confirm("Delete vendor?")) return;
      await sbFetch(`/rest/v1/vendors?id=eq.${b.dataset.vDel}`, { method: "DELETE" });
      renderAdmin("vendors");
    }));
  };

  const DEFAULT_CHECKLIST = [
    "First-Aid Kit Ready", "Fire Extinguisher Checked", "Electrical Wiring Secured",
    "Exit Paths Clear", "Emergency Numbers Printed", "Crowd Flow Mapped",
  ];

  const renderAdminSafety = async (el) => {
    const [bookings, wasteLogs] = await Promise.all([
      sbFetch("/rest/v1/bookings?order=created_at.desc"),
      sbFetch("/rest/v1/food_waste_logs?order=created_at.desc"),
    ]);
    const totalPrep = wasteLogs.reduce((s, l) => s + Number(l.food_prepared_kg || 0), 0);
    const totalPlate = wasteLogs.reduce((s, l) => s + Number(l.plate_waste_kg || 0), 0);
    const wastePct = totalPrep > 0 ? ((totalPlate / totalPrep) * 100).toFixed(1) : "0.0";

    el.innerHTML = `
      <h2 style="font-family:var(--font-display);font-size:1.65rem;margin-bottom:0.8rem">Safety & Sustainability (Module 08)</h2>
      <div class="emergency-quick-strip">
        <a href="tel:112" class="emergency-chip">🚨 India Emergency: 112</a>
        <a href="tel:108" class="emergency-chip">🚑 Ambulance: 108</a>
      </div>
      <div class="p-two-col">
        <div>
          <h3 style="font-family:var(--font-display);margin-bottom:0.65rem">Event Safety Plan</h3>
          <form id="sfForm" class="inquiry-form">
            <div class="form-group"><label>Select Booking</label><select id="sfBk" required><option value="">Choose booking</option>${bookings.map((b) => `<option value="${b.id}">${esc(b.booking_code)} — ${esc(b.customer_name)}</option>`).join("")}</select></div>
            <div class="form-group" style="margin-top:0.65rem"><label>Nearest Hospital</label><input type="text" id="sfHosp" placeholder="e.g., Fortis Hospital Jaipur" /></div>
            <div style="margin:0.8rem 0">${DEFAULT_CHECKLIST.map((lbl, i) => `<div class="checklist-item"><label><input type="checkbox" class="sf-chk" data-lbl="${esc(lbl)}" ${i < 2 ? "checked" : ""} /><span>${esc(lbl)}</span></label></div>`).join("")}</div>
            <button type="submit" class="btn btn-gold btn-sm">Save Safety Plan</button>
          </form>
        </div>
        <div>
          <h3 style="font-family:var(--font-display);margin-bottom:0.65rem">Food Waste Tracker (Avg Waste: ${wastePct}%)</h3>
          <form id="fwForm" class="form-grid" style="margin-bottom:1rem">
            <select class="p-inline-input" id="fwBk" required><option value="">Booking</option>${bookings.map((b) => `<option value="${b.id}">${esc(b.booking_code)}</option>`).join("")}</select>
            <input class="p-inline-input" id="fwGuests" type="number" min="0" placeholder="Guests" />
            <input class="p-inline-input" id="fwPrep" type="number" step="0.1" min="0" placeholder="Prepared kg" required />
            <input class="p-inline-input" id="fwPlate" type="number" step="0.1" min="0" placeholder="Plate Waste kg" required />
            <input class="p-inline-input" id="fwDon" type="number" step="0.1" min="0" placeholder="Donated kg" />
            <button type="submit" class="btn btn-gold btn-sm">+ Log Waste</button>
          </form>
          ${!wasteLogs.length ? `<div class="p-empty">No food waste logs yet.</div>` : wasteLogs.map((l) => {
            const p = Number(l.food_prepared_kg) > 0 ? ((Number(l.plate_waste_kg) / Number(l.food_prepared_kg)) * 100).toFixed(1) : "0.0";
            return `<div class="checklist-item"><span>Prep: <strong>${l.food_prepared_kg}kg</strong> • Waste: <strong>${l.plate_waste_kg}kg (${p}%)</strong> • Donated: ${l.donated_kg}kg</span><button class="p-btn-mini danger" data-fw-del="${l.id}">×</button></div>`;
          }).join("")}
        </div>
      </div>`;
    document.getElementById("sfForm").addEventListener("submit", async (e) => {
      e.preventDefault();
      const checklist = [...el.querySelectorAll(".sf-chk")].map((c) => ({ label: c.dataset.lbl, done: c.checked }));
      await sbFetch("/rest/v1/event_safety_plans", {
        method: "POST",
        headers: { Prefer: "resolution=merge-duplicates,return=minimal" },
        body: JSON.stringify({ booking_id: document.getElementById("sfBk").value, nearest_hospital: document.getElementById("sfHosp").value.trim(), emergency_contacts: [{ name: "Emergency Dispatch", role: "National Emergency", phone: "112" }, { name: "Medical Ambulance", role: "Ambulance", phone: "108" }], checklist, updated_at: new Date().toISOString() }),
      });
      toast("Safety plan saved — visible to customer in Dashboard!");
    });
    document.getElementById("fwForm").addEventListener("submit", async (e) => {
      e.preventDefault();
      await sbFetch("/rest/v1/food_waste_logs", {
        method: "POST", headers: { Prefer: "return=minimal" },
        body: JSON.stringify({ booking_id: document.getElementById("fwBk").value, expected_guests: Number(document.getElementById("fwGuests").value || 0), food_prepared_kg: Number(document.getElementById("fwPrep").value || 0), plate_waste_kg: Number(document.getElementById("fwPlate").value || 0), donated_kg: Number(document.getElementById("fwDon").value || 0) }),
      });
      toast("Food waste log recorded!"); renderAdmin("safety");
    });
    el.querySelectorAll("[data-fw-del]").forEach((b) => b.addEventListener("click", async () => {
      await sbFetch(`/rest/v1/food_waste_logs?id=eq.${b.dataset.fwDel}`, { method: "DELETE" });
      renderAdmin("safety");
    }));
  };

  const renderAdminReports = async (el) => {
    const [bookings, inquiries, waste, assigns] = await Promise.all([
      sbFetch("/rest/v1/bookings?order=created_at.desc"),
      sbFetch("/rest/v1/inquiries?select=id"),
      sbFetch("/rest/v1/food_waste_logs?select=food_prepared_kg,plate_waste_kg,donated_kg"),
      sbFetch("/rest/v1/booking_vendors?select=agreed_price_inr"),
    ]);
    if (!bookings.length && !inquiries.length) {
      el.innerHTML = `<h2 style="font-family:var(--font-display);font-size:1.65rem;margin-bottom:1rem">Reports & Analytics</h2><div class="p-empty">No bookings recorded yet — analytics will appear once real data is added.</div>`;
      return;
    }
    const completedRev = bookings.filter((b) => b.status === "Completed" && b.final_revenue_inr != null).reduce((s, b) => s + Number(b.final_revenue_inr), 0);
    const vendorCost = assigns.reduce((s, a) => s + Number(a.agreed_price_inr || 0), 0);
    const totalPrep = waste.reduce((s, l) => s + Number(l.food_prepared_kg || 0), 0);
    const totalPlate = waste.reduce((s, l) => s + Number(l.plate_waste_kg || 0), 0);
    const byCat = {};
    bookings.forEach((b) => { byCat[b.event_category] = (byCat[b.event_category] || 0) + 1; });
    const maxCat = Math.max(1, ...Object.values(byCat));

    el.innerHTML = `
      <div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:1rem;align-items:center;margin-bottom:1.15rem">
        <h2 style="font-family:var(--font-display);font-size:1.65rem">Real DB Reports & Analytics</h2>
        <button type="button" class="btn btn-gold btn-sm" id="exportCsvBtn">Export CSV</button>
      </div>
      <div class="p-stats-grid">
        <div class="p-stat-card"><span class="p-stat-label">Total Bookings</span><strong class="p-stat-val">${bookings.length}</strong></div>
        <div class="p-stat-card"><span class="p-stat-label">Recorded Revenue</span><strong class="p-stat-val">${formatINR(completedRev)}</strong></div>
        <div class="p-stat-card"><span class="p-stat-label">Committed Vendor Cost</span><strong class="p-stat-val">${formatINR(vendorCost)}</strong></div>
        <div class="p-stat-card"><span class="p-stat-label">Total Plate Waste</span><strong class="p-stat-val">${totalPlate.toFixed(1)} kg</strong></div>
      </div>
      <h3 style="font-family:var(--font-display);margin-bottom:0.85rem">Bookings by Category (Real Data)</h3>
      ${Object.keys(byCat).length ? Object.entries(byCat).map(([k, v]) => `
        <div class="chart-bar-row"><span>${esc(k)}</span><div class="chart-track"><div class="chart-fill" style="width:${Math.round((v / maxCat) * 100)}%"></div></div><strong>${v}</strong></div>`).join("") : `<div class="p-empty">No bookings recorded yet.</div>`}
      <p style="margin-top:1rem;font-size:0.84rem;color:var(--text-secondary)">Food prepared: ${totalPrep.toFixed(1)} kg • Inquiries captured: ${inquiries.length}</p>`;

    document.getElementById("exportCsvBtn").addEventListener("click", () => {
      const header = ["booking_code", "customer_name", "customer_phone", "event_category", "event_date", "location", "guest_count", "estimated_budget_inr", "status", "final_revenue_inr"];
      const csv = [header.join(","), ...bookings.map((b) => header.map((h) => `"${String(b[h] ?? "").replace(/"/g, '""')}"`).join(","))].join("\n");
      const a = document.createElement("a");
      a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8;" }));
      a.download = `skithevents-report-${new Date().toISOString().slice(0, 10)}.csv`;
      a.click();
      toast("CSV report downloaded!");
    });
  };

  /* ---------------------------
     Router Dispatch
  ---------------------------- */
  const handleRoute = async () => {
    const h = window.location.hash;
    if (!h.startsWith("#/")) {
      if (view && !view.hidden) { view.hidden = true; view.innerHTML = ""; document.body.style.overflow = ""; }
      return;
    }
    const route = h.split("?")[0];
    if (route === "#/login") renderLogin();
    else if (route === "#/signup") renderSignup();
    else if (route === "#/forgot-password") renderForgot();
    else if (route === "#/reset-password") renderResetPassword();
    else if (route === "#/profile") await renderProfile();
    else if (route === "#/dashboard") await renderDashboard();
    else if (route === "#/book") await renderBook();
    else if (route === "#/budget-planner") await renderBudgetPlanner();
    else if (route === "#/admin") await renderAdmin();
    else closePlatformView();
  };

  /* ---------------------------
     Duplicate-Safe Email Subscriber Helper
  ---------------------------- */
  const subscribeEmailForOffers = async ({ email, full_name, marketing_consent = true, source = "register" }) => {
    if (!email || !email.includes("@")) return;
    try {
      await fetch(`${SUPABASE_URL}/rest/v1/email_subscribers`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          apikey: SUPABASE_ANON_KEY,
          Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
          Prefer: "return=minimal",
        },
        body: JSON.stringify({
          email: email.trim().toLowerCase(),
          full_name: (full_name || "").trim(),
          marketing_consent: Boolean(marketing_consent),
          source,
        }),
      });
    } catch { /* Silently ignore duplicates/network errors so signup never breaks */ }
  };

  /* ---------------------------
     Welcome Login / Register Entry Modal (Once per session)
  ---------------------------- */
  const wModal = document.getElementById("welcomeAuthModal");
  const closeWelcome = () => {
    if (!wModal) return;
    wModal.hidden = true;
    document.body.style.overflow = "";
    sessionStorage.setItem("skit_welcome_shown", "1");
  };
  if (wModal) {
    ["welcomeCloseBtn", "welcomeGuestBtn1", "welcomeGuestBtn2"].forEach((id) => {
      const b = document.getElementById(id);
      if (b) b.addEventListener("click", closeWelcome);
    });
    const wlForgot = document.getElementById("wlForgotLink");
    if (wlForgot) wlForgot.addEventListener("click", closeWelcome);
    wModal.addEventListener("click", (e) => { if (e.target === wModal) closeWelcome(); });

    const wTabs = wModal.querySelectorAll(".welcome-tab");
    const wlForm = document.getElementById("welcomeLoginForm");
    const wrForm = document.getElementById("welcomeRegisterForm");
    wTabs.forEach((tab) => {
      tab.addEventListener("click", () => {
        const isLogin = tab.dataset.wtab === "login";
        wTabs.forEach((t) => { t.classList.toggle("active", t === tab); t.setAttribute("aria-selected", String(t === tab)); });
        wlForm.hidden = !isLogin;
        wrForm.hidden = isLogin;
      });
    });

    wlForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const err = document.getElementById("wlErr"); err.textContent = "";
      try {
        await authApi.signIn(document.getElementById("wlEmail").value.trim(), document.getElementById("wlPass").value);
        closeWelcome();
        toast("Welcome back to SKITHEVENTS!");
      } catch (ex) { err.textContent = ex.message; }
    });

    wrForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const err = document.getElementById("wrErr"); err.textContent = "";
      const name = document.getElementById("wrName").value.trim();
      const phone = document.getElementById("wrPhone").value.trim();
      const email = document.getElementById("wrEmail").value.trim();
      const pass = document.getElementById("wrPass").value;
      const consent = document.getElementById("wrConsent").checked;
      if (phone.replace(/\D/g, "").length < 10) { err.textContent = "Please enter a valid 10-digit phone number."; return; }
      try {
        const res = await authApi.signUp(email, pass, name, phone);
        if (consent) await subscribeEmailForOffers({ email, full_name: name, marketing_consent: true, source: "entry_modal" });
        if (res?.access_token) { await loadProfile(); renderNavAuth(); }
        closeWelcome();
        toast(res?.access_token ? "Welcome! Account created." : "Verification email sent — check your inbox!");
      } catch (ex) { err.textContent = ex.message; }
    });
  }

  /* ---------------------------
     Wedding vs Anniversary Split Modal
  ---------------------------- */
  const wsModal = document.getElementById("weddingSplitModal");
  const wedCard = document.querySelector('.service-card[data-service="wedding"]');
  const closeWs = () => { if (wsModal) { wsModal.hidden = true; document.body.style.overflow = ""; } };
  if (wedCard && wsModal) {
    wedCard.addEventListener("click", () => { wsModal.hidden = false; document.body.style.overflow = "hidden"; });
    wedCard.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); wsModal.hidden = false; document.body.style.overflow = "hidden"; } });
    document.getElementById("wsCloseBtn").addEventListener("click", closeWs);
    wsModal.addEventListener("click", (e) => { if (e.target === wsModal) closeWs(); });
    document.getElementById("chooseWeddingBtn").addEventListener("click", () => {
      closeWs();
      pendingBookDraft = { category: "Wedding", budget: "" };
      navigate("#/book");
    });
    document.getElementById("chooseAnniversaryBtn").addEventListener("click", () => {
      closeWs();
      pendingBookDraft = { category: "Anniversary", budget: "" };
      navigate("#/book");
    });
  }

  window.addEventListener("hashchange", handleRoute);

  (async () => {
    if (authSession?.access_token) await loadProfile();
    renderNavAuth();
    handleRoute();
    // Show Welcome Login/Register prompt once per session for logged-out visitors
    if (!currentUser && wModal && !sessionStorage.getItem("skit_welcome_shown") && !window.location.hash.startsWith("#/")) {
      setTimeout(() => {
        if (!currentUser && !sessionStorage.getItem("skit_welcome_shown") && !window.location.hash.startsWith("#/")) {
          wModal.hidden = false;
          document.body.style.overflow = "hidden";
          sessionStorage.setItem("skit_welcome_shown", "1");
        }
      }, 900);
    }
  })();
})();
