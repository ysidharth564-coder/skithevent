/* ===========================================================
   SKITHEVENTS — Interactive Logic
   - Sticky navbar + scroll spy
   - Mobile menu drawer
   - Interactive service spotlight cards
   - Scroll reveal animations
   - Quick inquiry modal with context prefill
   - Form validation & WhatsApp lead handoff
=========================================================== */

(() => {
  const WHATSAPP_NUMBER = "919279269357";
  const SUPABASE_URL = "https://saewfklgakjkkrwizfwj.supabase.co";
  const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_vNBS_utciEGNaH6sJghemQ_OOHYzPXz";

  let contactSource = "contact_form";
  let contactSelectedContext = null;

  /**
   * Save an event inquiry to Supabase (`public.inquiries`).
   * Uses `Prefer: return=minimal` because anon only has INSERT privilege (privacy-first RLS).
   */
  const saveInquiryToSupabase = async ({
    name,
    phone,
    eventType,
    budget,
    eventDate,
    message,
    source,
    selectedContext,
  }) => {
    const response = await fetch(`${SUPABASE_URL}/rest/v1/inquiries`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        apikey: SUPABASE_PUBLISHABLE_KEY,
        Authorization: `Bearer ${SUPABASE_PUBLISHABLE_KEY}`,
        Prefer: "return=minimal",
      },
      body: JSON.stringify({
        name,
        phone,
        event_type: eventType,
        expected_budget: budget || null,
        event_date: eventDate || null,
        message: message || null,
        source: source || "contact_form",
        selected_context: selectedContext || null,
      }),
    });

    if (!response.ok) {
      const errText = await response.text().catch(() => "");
      throw new Error(`Supabase insert failed (${response.status}): ${errText}`);
    }
    return true;
  };

  const SERVICE_DATA = {
    birthday: {
      label: "SELECTED SERVICE • BIRTHDAY CELEBRATIONS",
      title: "Creative, Theme-Based Birthday Experiences",
      desc: "Explore 12 real birthday setups across every budget—from under ₹3,000 home arches to grand ₹8,000+ luxury ring & marquee celebrations.",
      items: [
        "12 ready-to-customize real setups",
        "Budget-friendly to grand ring & neon decor",
        "LED neon lights, butterflies & photo cutouts",
      ],
      ctaText: "Browse Birthday Setups",
      eventType: "Birthday",
      hasGallery: true,
    },
    wedding: {
      label: "SELECTED SERVICE • WEDDING & ANNIVERSARY EVENTS",
      title: "Timeless Weddings & Milestone Anniversaries",
      desc: "Whether it is a grand Jaipur celebration or an intimate candlelit anniversary, we coordinate every floral drape, ritual timeline, guest comfort touchpoint, and lighting cue.",
      items: [
        "End-to-end wedding planning support",
        "Anniversary & floral mandap decor",
        "Safety readiness & guest hospitality",
      ],
      ctaText: "Request Wedding Quote",
      eventType: "Wedding/Anniversary",
    },
    college: {
      label: "SELECTED SERVICE • COLLEGE & SOCIAL EVENTS",
      title: "High-Energy Fests, Farewells & Cultural Nights",
      desc: "Built for Jaipur campuses and communities—we manage stage lighting, sound, crowd safety, entry flow, and memorable themes without stressing your organizing committee.",
      items: [
        "Stage, sound & lighting setup",
        "Entry coordination & safety planning",
        "Budget-friendly student packages",
      ],
      ctaText: "Request College Event Quote",
      eventType: "College/Social",
    },
    vendor: {
      label: "SELECTED SERVICE • VENDOR & CATERING COORDINATION",
      title: "Every Trusted Vendor Under One Roof",
      desc: "Skip endless follow-ups across disconnected calls. We centrally manage venues, catering, photography, and decor with transparent costing and smart food waste monitoring.",
      items: [
        "Venues, catering, photo & decor",
        "Smart food waste forecasting",
        "Single point of accountability",
      ],
      ctaText: "Request Coordination Quote",
      eventType: "Other",
    },
  };

  /* ---------------------------
     1. Sticky Header & Scroll Spy
  ---------------------------- */
  const header = document.getElementById("siteHeader");
  const navLinks = document.querySelectorAll(".nav-link");
  const sections = document.querySelectorAll("main section[id]");

  const handleScroll = () => {
    if (window.scrollY > 40) {
      header.classList.add("scrolled");
    } else {
      header.classList.remove("scrolled");
    }

    const scrollPos = window.scrollY + 140;
    sections.forEach((sec) => {
      const top = sec.offsetTop;
      const height = sec.offsetHeight;
      const id = sec.getAttribute("id");
      if (scrollPos >= top && scrollPos < top + height) {
        navLinks.forEach((link) => {
          link.classList.toggle("active", link.getAttribute("href") === `#${id}`);
        });
      }
    });
  };

  window.addEventListener("scroll", handleScroll, { passive: true });
  handleScroll();

  /* ---------------------------
     2. Mobile Menu Drawer
  ---------------------------- */
  const mobileToggle = document.getElementById("mobileMenuToggle");
  const mobileDrawer = document.getElementById("mobileDrawer");
  const mobileLinks = document.querySelectorAll(".mobile-nav-link");

  const closeMobileMenu = () => {
    mobileToggle.classList.remove("open");
    mobileDrawer.classList.remove("open");
    mobileToggle.setAttribute("aria-expanded", "false");
    mobileDrawer.setAttribute("aria-hidden", "true");
  };

  if (mobileToggle && mobileDrawer) {
    mobileToggle.addEventListener("click", () => {
      const isOpen = mobileDrawer.classList.toggle("open");
      mobileToggle.classList.toggle("open", isOpen);
      mobileToggle.setAttribute("aria-expanded", String(isOpen));
      mobileDrawer.setAttribute("aria-hidden", String(!isOpen));
    });

    mobileLinks.forEach((link) => {
      link.addEventListener("click", closeMobileMenu);
    });
  }

  /* ---------------------------
     3. Interactive Service Cards
  ---------------------------- */
  const serviceCards = document.querySelectorAll(".service-card");
  const spotlightLabel = document.getElementById("spotlightLabel");
  const spotlightTitle = document.getElementById("spotlightTitle");
  const spotlightDesc = document.getElementById("spotlightDesc");
  const spotlightList = document.getElementById("spotlightList");
  const spotlightCtaBtn = document.getElementById("spotlightCtaBtn");

  const activateService = (card) => {
    const key = card.dataset.service;
    const data = SERVICE_DATA[key];
    if (!data) return;

    serviceCards.forEach((c) => {
      const active = c === card;
      c.classList.toggle("active", active);
      c.setAttribute("aria-selected", String(active));
    });

    spotlightLabel.textContent = data.label;
    spotlightTitle.textContent = data.title;
    spotlightDesc.textContent = data.desc;
    spotlightList.innerHTML = data.items.map((item) => `<li>${item}</li>`).join("");

    const btnSpan = spotlightCtaBtn.querySelector("span");
    if (btnSpan) btnSpan.textContent = data.ctaText;
    spotlightCtaBtn.dataset.context = data.eventType;
    spotlightCtaBtn.dataset.gallery = data.hasGallery ? key : "";
  };

  serviceCards.forEach((card) => {
    const handleServiceOpen = () => {
      activateService(card);
      const key = card.dataset.service;
      if (SERVICE_SETUPS[key]) {
        openSetupsModal(key);
      }
    };
    card.addEventListener("click", handleServiceOpen);
    card.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        handleServiceOpen();
      }
    });
  });

  // Also initialize spotlight button for the default active Birthday card
  if (spotlightCtaBtn) {
    spotlightCtaBtn.dataset.gallery = "birthday";
    const initialSpan = spotlightCtaBtn.querySelector("span");
    if (initialSpan) initialSpan.textContent = "Browse Birthday Setups";
  }

  /* ---------------------------
     4. Scroll Reveal Animations
  ---------------------------- */
  const revealEls = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver(
      (entries, obs) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("visible");
            obs.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -40px 0px" }
    );
    revealEls.forEach((el) => observer.observe(el));
  } else {
    revealEls.forEach((el) => el.classList.add("visible"));
  }

  /* ---------------------------
     5. Quick Inquiry Modal
  ---------------------------- */
  const modal = document.getElementById("inquiryModal");
  const modalCloseBtn = document.getElementById("modalCloseBtn");
  const modalContextBadge = document.getElementById("modalContextBadge");
  const modalContextInput = document.getElementById("modalContextInput");
  const modalEventType = document.getElementById("modalEventType");
  const modalNameInput = document.getElementById("modalName");
  const openModalBtns = document.querySelectorAll(".open-modal-btn");

  const openModal = (contextText) => {
    closeMobileMenu();
    const ctx = contextText || "General Event Planning";
    modalContextInput.value = ctx;
    modalContextBadge.textContent = `Selected: ${ctx} • Get a transparent, customized quote from Jaipur.`;

    // Smart pre-select if context matches a dropdown option
    const validOptions = ["Birthday", "Wedding/Anniversary", "College/Social", "Corporate", "Other"];
    if (validOptions.includes(ctx)) {
      modalEventType.value = ctx;
    }

    modal.hidden = false;
    document.body.style.overflow = "hidden";
    setTimeout(() => modalNameInput.focus(), 60);
  };

  const closeModal = () => {
    modal.hidden = true;
    document.body.style.overflow = "";
  };

  openModalBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      const galleryKey = btn.dataset.gallery;
      if (galleryKey && SERVICE_SETUPS[galleryKey]) {
        openSetupsModal(galleryKey);
        return;
      }
      openModal(btn.dataset.context);
    });
  });

  if (modalCloseBtn) {
    modalCloseBtn.addEventListener("click", closeModal);
  }

  if (modal) {
    modal.addEventListener("click", (e) => {
      if (e.target === modal) closeModal();
    });
  }

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && modal && !modal.hidden) {
      closeModal();
    }
  });

  /* ---------------------------
     6. WhatsApp Message Builder
  ---------------------------- */
  const buildWhatsAppUrl = ({ name, phone, eventType, budget, eventDate, message, context }) => {
    const lines = [
      `Hi SKITHEVENTS! I would like to plan an event in Jaipur.`,
      context ? `Interest: ${context}` : "",
      `Name: ${name}`,
      `Phone: ${phone}`,
      `Event Type: ${eventType}`,
      budget ? `Expected Budget: ${budget}` : "",
      eventDate ? `Event Date: ${eventDate}` : "",
      message ? `Details: ${message}` : "",
    ].filter(Boolean);

    return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(lines.join("\n"))}`;
  };

  /* ---------------------------
     7. Contact Form Submission
  ---------------------------- */
  const inquiryForm = document.getElementById("inquiryForm");
  const contactError = document.getElementById("contactFormError");
  const contactSuccess = document.getElementById("contactFormSuccess");
  const contactSuccessSummary = document.getElementById("contactSuccessSummary");
  const contactWhatsAppLink = document.getElementById("contactWhatsAppLink");
  const contactResetBtn = document.getElementById("contactResetBtn");

  if (inquiryForm) {
    inquiryForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      contactError.textContent = "";

      const name = document.getElementById("contactName").value.trim();
      const phone = document.getElementById("contactPhone").value.trim();
      const eventType = document.getElementById("contactEventType").value;
      const budget = document.getElementById("contactBudget").value.trim();
      const eventDate = document.getElementById("contactDate").value;
      const message = document.getElementById("contactMessage").value.trim();
      const submitBtn = inquiryForm.querySelector('button[type="submit"]');
      const submitSpan = submitBtn ? submitBtn.querySelector("span") : null;
      const originalLabel = submitSpan ? submitSpan.textContent : "Submit Event Inquiry";

      if (!name || !phone || !eventType) {
        contactError.textContent = "Please fill in your name, phone number, and event type.";
        return;
      }

      if (phone.replace(/\D/g, "").length < 10) {
        contactError.textContent = "Please enter a valid 10-digit phone number.";
        return;
      }

      if (submitBtn) submitBtn.disabled = true;
      if (submitSpan) submitSpan.textContent = "Saving inquiry...";

      let saved = false;
      try {
        await saveInquiryToSupabase({
          name,
          phone,
          eventType,
          budget,
          eventDate,
          message,
          source: contactSource,
          selectedContext: contactSelectedContext,
        });
        saved = true;
      } catch (err) {
        console.error("Failed to save inquiry to Supabase:", err);
      } finally {
        if (submitBtn) submitBtn.disabled = false;
        if (submitSpan) submitSpan.textContent = originalLabel;
      }

      const waUrl = buildWhatsAppUrl({
        name,
        phone,
        eventType,
        budget,
        eventDate,
        message,
        context: contactSelectedContext || "",
      });
      contactWhatsAppLink.href = waUrl;
      contactSuccessSummary.textContent = saved
        ? `Thanks, ${name}! Your ${eventType} inquiry has been saved securely in our system. Tap below if you'd also like to chat with our Jaipur team on WhatsApp (+91 9279269357).`
        : `Thanks, ${name}! We couldn't reach our database right now, so please tap below to send your ${eventType} inquiry directly on WhatsApp (+91 9279269357).`;

      inquiryForm.hidden = true;
      contactSuccess.hidden = false;
    });
  }

  if (contactResetBtn) {
    contactResetBtn.addEventListener("click", () => {
      inquiryForm.reset();
      contactSource = "contact_form";
      contactSelectedContext = null;
      contactSuccess.hidden = true;
      inquiryForm.hidden = false;
    });
  }

  /* ---------------------------
     8. Modal Form Submission
  ---------------------------- */
  const modalForm = document.getElementById("modalInquiryForm");
  const modalError = document.getElementById("modalFormError");

  if (modalForm) {
    modalForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      modalError.textContent = "";

      const name = document.getElementById("modalName").value.trim();
      const phone = document.getElementById("modalPhone").value.trim();
      const eventType = document.getElementById("modalEventType").value;
      const budget = document.getElementById("modalBudget").value.trim();
      const eventDate = document.getElementById("modalDate").value;
      const context = modalContextInput.value;
      const submitBtn = modalForm.querySelector('button[type="submit"]');
      const submitSpan = submitBtn ? submitBtn.querySelector("span") : null;
      const originalLabel = submitSpan ? submitSpan.textContent : "Continue to WhatsApp Quote";

      if (!name || !phone || !eventType) {
        modalError.textContent = "Please enter your name, phone number, and event type.";
        return;
      }

      if (phone.replace(/\D/g, "").length < 10) {
        modalError.textContent = "Please enter a valid 10-digit phone number.";
        return;
      }

      if (submitBtn) submitBtn.disabled = true;
      if (submitSpan) submitSpan.textContent = "Saving inquiry...";

      try {
        await saveInquiryToSupabase({
          name,
          phone,
          eventType,
          budget,
          eventDate,
          message: context ? `Quick inquiry via modal (${context})` : null,
          source: "quick_modal",
          selectedContext: context,
        });
      } catch (err) {
        console.error("Failed to save modal inquiry to Supabase:", err);
      } finally {
        if (submitBtn) submitBtn.disabled = false;
        if (submitSpan) submitSpan.textContent = originalLabel;
      }

      const waUrl = buildWhatsAppUrl({ name, phone, eventType, budget, eventDate, context });
      window.open(waUrl, "_blank", "noopener,noreferrer");
      modalForm.reset();
      closeModal();
    });
  }

  /* ---------------------------
     9. Reusable Service Setups Gallery Modal + Lightbox
     Add `wedding: { ... }` or `college: { ... }` inside SERVICE_SETUPS
     later and clicking those service cards will open the exact same modal!
  ---------------------------- */
  const ICON_SVGS = {
    balloon:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2a6 6 0 0 0-6 6c0 4 3 7.5 6 9 3-1.5 6-5 6-9a6 6 0 0 0-6-6Z"/><path d="M12 17v5"/></svg>',
    light:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2v2M12 18v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/><circle cx="12" cy="12" r="4"/></svg>',
    backdrop:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M7 17c1.5-2 3.2-3 5-3s3.5 1 5 3"/></svg>',
    clock:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
    whatsapp:
      '<svg viewBox="0 0 32 32" fill="currentColor" aria-hidden="true"><path d="M16.004 3C8.82 3 3 8.82 3 16.004c0 2.29.598 4.525 1.734 6.494L3 29l6.678-1.75A12.94 12.94 0 0 0 16.004 29C23.188 29 29 23.188 29 16.004S23.188 3 16.004 3Zm0 23.62c-2.01 0-3.98-.54-5.7-1.56l-.41-.24-3.96 1.04 1.06-3.86-.27-.4A10.58 10.58 0 0 1 5.38 16c0-5.86 4.77-10.62 10.62-10.62 5.86 0 10.62 4.76 10.62 10.62 0 5.85-4.76 10.62-10.62 10.62Zm5.82-7.95c-.32-.16-1.89-.93-2.18-1.04-.29-.1-.5-.16-.71.16-.21.32-.82 1.04-1.01 1.25-.18.21-.37.24-.69.08-.32-.16-1.35-.5-2.57-1.59-.95-.85-1.59-1.9-1.78-2.22-.19-.32-.02-.49.14-.65.14-.14.32-.37.48-.56.16-.18.21-.32.32-.53.1-.21.05-.4-.03-.56-.08-.16-.71-1.72-.98-2.36-.26-.62-.52-.54-.71-.55h-.61c-.21 0-.56.08-.85.4-.29.32-1.12 1.09-1.12 2.66s1.15 3.08 1.31 3.3c.16.21 2.26 3.45 5.47 4.84.76.33 1.36.53 1.82.68.77.24 1.46.21 2.01.13.61-.09 1.89-.77 2.16-1.52.27-.74.27-1.38.19-1.51-.08-.13-.29-.21-.61-.37Z"/></svg>',
  };

  const TIER_LABELS = {
    budget: "Budget-Friendly",
    standard: "Standard",
    premium: "Premium / Grand",
  };

  const SERVICE_SETUPS = {
    birthday: {
      eyebrow: "BIRTHDAY CELEBRATIONS",
      title: "Birthday Packages & Setups",
      subtitle:
        "Browse 12 real birthday setups crafted for Jaipur homes, halls & parties. Filter by budget, preview full images, or select a design to pre-fill your quote.",
      eventType: "Birthday",
      items: [
        {
          id: "bday-05",
          name: "Classic Gold & Rose Arch Decor",
          price: 2200,
          tier: "budget",
          image: "assets/birthday/birthday-05.jpg",
          features: {
            balloon: "140+ Gold & Rose Chrome Balloons",
            light: "Shimmer Red Foil Curtain Backdrop",
            backdrop: "Organic Arch + Twin Flower Pillars",
            clock: "1.5–2 Hrs Setup Time",
          },
        },
        {
          id: "bday-06",
          name: "White & Gold Kids Theme Arch",
          price: 2800,
          tier: "budget",
          image: "assets/birthday/birthday-06.jpg",
          features: {
            balloon: "150+ White & Gold Balloons",
            light: "LED Happy Birthday Neon + Foil Curtain",
            backdrop: "Full Arch + Character Foil & Table Wrap",
            clock: "2 Hrs Setup Time",
          },
        },
        {
          id: "bday-01",
          name: "Rose Chrome & Butterfly Ring",
          price: 4200,
          tier: "standard",
          image: "assets/birthday/birthday-01.jpg",
          features: {
            balloon: "180+ Magenta Chrome & Ivory Balloons",
            light: "Warm LED Happy Birthday Neon",
            backdrop: "Circular Ring + Gold Butterfly Accents",
            clock: "2–3 Hrs Setup Time",
          },
        },
        {
          id: "bday-08",
          name: "Teal & Silver Milestone Ring",
          price: 4500,
          tier: "standard",
          image: "assets/birthday/birthday-08.jpg",
          features: {
            balloon: "190+ Teal, Silver & White Balloons",
            light: "LED Neon + Silver Foil Fringe Curtain",
            backdrop: "Ring Backdrop + Giant Foil Number",
            clock: "2–3 Hrs Setup Time",
          },
        },
        {
          id: "bday-09",
          name: "Princess Photo Cutout Setup",
          price: 4900,
          tier: "standard",
          image: "assets/birthday/birthday-09.jpg",
          features: {
            balloon: "180+ Pastel Pink, Wine & White Balloons",
            light: "Silver Foil Curtain + Ceiling Clusters",
            backdrop: "Custom Photo Cutouts & Foil Number",
            clock: "2.5–3 Hrs Setup Time",
          },
        },
        {
          id: "bday-10",
          name: "Golden Mickey Ring Setup",
          price: 5200,
          tier: "standard",
          image: "assets/birthday/birthday-10.jpg",
          features: {
            balloon: "200+ White & Gold Chrome Balloons",
            light: "Warm LED Happy Birthday Neon",
            backdrop: "Foil Curtain + Mickey & Number Pillar",
            clock: "2–3 Hrs Setup Time",
          },
        },
        {
          id: "bday-03",
          name: "Pastel Glow & Uplight Ring",
          price: 5500,
          tier: "standard",
          image: "assets/birthday/birthday-03.jpg",
          features: {
            balloon: "200+ Pink, White & Chrome Balloons",
            light: "LED Neon + Dual Stage Uplights",
            backdrop: "Full Circular Ring Over Drapes",
            clock: "2–3 Hrs Setup Time",
          },
        },
        {
          id: "bday-04",
          name: "Royal Blue Star & Marquee Ring",
          price: 6500,
          tier: "standard",
          image: "assets/birthday/birthday-04.jpg",
          features: {
            balloon: "200+ Royal Blue & White Balloons",
            light: "LED Neon + Marquee Number Light",
            backdrop: "Ring Frame + Confetti & Star Pillar",
            clock: "2–3 Hrs Setup Time",
          },
        },
        {
          id: "bday-07",
          name: "Purple Butterfly Fantasy Ring",
          price: 6800,
          tier: "standard",
          image: "assets/birthday/birthday-07.jpg",
          features: {
            balloon: "210+ Lavender, Purple & Gold Balloons",
            light: "Warm LED Happy Birthday Neon",
            backdrop: "Twin Butterfly Cutouts + Table Cluster",
            clock: "2.5–3 Hrs Setup Time",
          },
        },
        {
          id: "bday-12",
          name: "Dreamy Starry Night Ring",
          price: 8500,
          tier: "premium",
          image: "assets/birthday/birthday-12.jpg",
          features: {
            balloon: "220+ Pastel Blue, Lilac & White Balloons",
            light: "LED Neon + Pleated Drape Spotlight",
            backdrop: "Silver Star Foils & Cake Table Focus",
            clock: "3 Hrs Setup Time",
          },
        },
        {
          id: "bday-11",
          name: "Chhatthi Poojan & Welcome Setup",
          price: 8800,
          tier: "premium",
          image: "assets/birthday/birthday-11.jpg",
          features: {
            balloon: "180+ Pastel Blue & Mint Balloons",
            light: "Warm Fairy Curtain Lights",
            backdrop: "Radha-Krishna Cutouts & Floral Mats",
            clock: "3–4 Hrs Setup Time",
          },
        },
        {
          id: "bday-02",
          name: "Royal Butterfly & Marquee Ring",
          price: 9500,
          tier: "premium",
          image: "assets/birthday/birthday-02.jpg",
          features: {
            balloon: "220+ Wine, Silver & White Balloons",
            light: "Warm Neon + Fairy Curtain & Lanterns",
            backdrop: "Marquee #1, Pedestal & Floral Towers",
            clock: "3–4 Hrs Setup Time",
          },
        },
      ],
    },
    // Future reuse example:
    // wedding: { eyebrow: "WEDDING & ANNIVERSARY", title: "Wedding & Anniversary Setups", eventType: "Wedding/Anniversary", items: [...] },
    // college: { eyebrow: "COLLEGE & SOCIAL", title: "College Fest & Farewell Setups", eventType: "College/Social", items: [...] },
  };

  const setupsModal = document.getElementById("setupsModal");
  const setupsModalEyebrow = document.getElementById("setupsModalEyebrow");
  const setupsModalTitle = document.getElementById("setupsModalTitle");
  const setupsModalSubtitle = document.getElementById("setupsModalSubtitle");
  const setupsGrid = document.getElementById("setupsGrid");
  const setupsBackBtn = document.getElementById("setupsBackBtn");
  const setupsCloseBtn = document.getElementById("setupsCloseBtn");
  const filterTabs = document.querySelectorAll(".filter-tab");

  const lightbox = document.getElementById("imageLightbox");
  const lightboxImg = document.getElementById("lightboxImg");
  const lightboxPrice = document.getElementById("lightboxPrice");
  const lightboxTitle = document.getElementById("lightboxTitle");
  const lightboxDesc = document.getElementById("lightboxDesc");
  const lightboxCloseBtn = document.getElementById("lightboxCloseBtn");
  const lightboxPrevBtn = document.getElementById("lightboxPrevBtn");
  const lightboxNextBtn = document.getElementById("lightboxNextBtn");
  const lightboxSelectBtn = document.getElementById("lightboxSelectBtn");
  const lightboxWhatsAppBtn = document.getElementById("lightboxWhatsAppBtn");

  let activeServiceKey = "birthday";
  let activeFilter = "all";
  let currentFilteredItems = [];
  let currentLightboxIndex = 0;

  const formatINR = (num) => Number(num).toLocaleString("en-IN");

  const getSetupWhatsAppUrl = (item) => {
    const msg = `Hi SKITHEVENTS, I am interested in the ${item.name} starting at ₹${formatINR(item.price)}. Please share availability and customization details.`;
    return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(msg)}`;
  };

  const selectSetupAndFillForm = (item) => {
    const svc = SERVICE_SETUPS[activeServiceKey];
    closeLightbox();
    closeSetupsModal();

    const contactSection = document.getElementById("contact");
    const formPanel = document.querySelector(".contact-form-panel");
    const eventTypeEl = document.getElementById("contactEventType");
    const budgetEl = document.getElementById("contactBudget");
    const messageEl = document.getElementById("contactMessage");
    const contactFormEl = document.getElementById("inquiryForm");
    const contactSuccessEl = document.getElementById("contactFormSuccess");

    if (contactFormEl && contactSuccessEl) {
      contactSuccessEl.hidden = true;
      contactFormEl.hidden = false;
    }

    if (eventTypeEl && svc) eventTypeEl.value = svc.eventType;
    if (budgetEl) budgetEl.value = `Starting from ₹${formatINR(item.price)}`;
    if (messageEl) {
      messageEl.value = `Hi SKITHEVENTS, I am interested in the "${item.name}" (${TIER_LABELS[item.tier] || "Custom"}) starting at ₹${formatINR(item.price)}. Includes: ${item.features.balloon}, ${item.features.light}, ${item.features.backdrop}.`;
    }
    contactSource = "birthday_setup";
    contactSelectedContext = `${item.name} (Starting from ₹${formatINR(item.price)})`;

    if (contactSection) {
      contactSection.scrollIntoView({ behavior: "smooth", block: "start" });
    }
    if (formPanel) {
      formPanel.classList.remove("autofill-highlight");
      void formPanel.offsetWidth;
      formPanel.classList.add("autofill-highlight");
    }
    setTimeout(() => {
      const nameInput = document.getElementById("contactName");
      if (nameInput) nameInput.focus({ preventScroll: true });
    }, 600);
  };

  const updateFilterCounts = (items) => {
    const counts = {
      all: items.length,
      budget: items.filter((i) => i.tier === "budget").length,
      standard: items.filter((i) => i.tier === "standard").length,
      premium: items.filter((i) => i.tier === "premium").length,
    };
    Object.entries(counts).forEach(([key, val]) => {
      const el = document.querySelector(`.filter-count[data-count="${key}"]`);
      if (el) el.textContent = val;
    });
  };

  const renderSetupsGrid = () => {
    const svc = SERVICE_SETUPS[activeServiceKey];
    if (!svc || !setupsGrid) return;

    currentFilteredItems =
      activeFilter === "all"
        ? svc.items
        : svc.items.filter((item) => item.tier === activeFilter);

    setupsGrid.innerHTML = currentFilteredItems
      .map(
        (item, idx) => `
      <article class="setup-card">
        <div class="setup-card-media" data-lightbox-idx="${idx}" title="Click to view full image">
          <img src="${item.image}" alt="${item.name} — starting from ₹${formatINR(item.price)}" loading="lazy" />
          <span class="setup-tier-pill">${TIER_LABELS[item.tier] || ""}</span>
          <span class="setup-price-badge">Starting from ₹${formatINR(item.price)}</span>
        </div>
        <div class="setup-card-body">
          <h3 class="setup-title">${item.name}</h3>
          <ul class="setup-features">
            <li class="setup-feature-item">
              <span class="setup-feat-icon" aria-hidden="true">${ICON_SVGS.balloon}</span>
              <span>${item.features.balloon}</span>
            </li>
            <li class="setup-feature-item">
              <span class="setup-feat-icon" aria-hidden="true">${ICON_SVGS.light}</span>
              <span>${item.features.light}</span>
            </li>
            <li class="setup-feature-item">
              <span class="setup-feat-icon" aria-hidden="true">${ICON_SVGS.backdrop}</span>
              <span>${item.features.backdrop}</span>
            </li>
            <li class="setup-feature-item">
              <span class="setup-feat-icon" aria-hidden="true">${ICON_SVGS.clock}</span>
              <span>${item.features.clock}</span>
            </li>
          </ul>
          <div class="setup-actions">
            <button type="button" class="btn btn-gold setup-select-btn" data-select-idx="${idx}">
              Select This Setup
            </button>
            <a
              href="${getSetupWhatsAppUrl(item)}"
              target="_blank"
              rel="noopener noreferrer"
              class="setup-wa-btn"
              title="Inquire on WhatsApp"
              aria-label="WhatsApp inquiry for ${item.name}"
            >
              ${ICON_SVGS.whatsapp}
            </a>
            <button type="button" class="btn btn-outline setup-view-btn" data-lightbox-idx="${idx}">
              View Full Image
            </button>
          </div>
        </div>
      </article>`
      )
      .join("");

    setupsGrid.querySelectorAll("[data-select-idx]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const item = currentFilteredItems[Number(btn.dataset.selectIdx)];
        if (item) selectSetupAndFillForm(item);
      });
    });

    setupsGrid.querySelectorAll("[data-lightbox-idx]").forEach((el) => {
      el.addEventListener("click", () => {
        openLightbox(Number(el.dataset.lightboxIdx));
      });
    });
  };

  function openSetupsModal(serviceKey) {
    const svc = SERVICE_SETUPS[serviceKey];
    if (!svc || !setupsModal) return;

    activeServiceKey = serviceKey;
    activeFilter = "all";

    setupsModalEyebrow.textContent = svc.eyebrow;
    setupsModalTitle.textContent = svc.title;
    setupsModalSubtitle.textContent = svc.subtitle;

    filterTabs.forEach((tab) => {
      const isAll = tab.dataset.filter === "all";
      tab.classList.toggle("active", isAll);
      tab.setAttribute("aria-selected", String(isAll));
    });

    updateFilterCounts(svc.items);
    renderSetupsGrid();

    setupsModal.hidden = false;
    document.body.style.overflow = "hidden";
    const body = setupsModal.querySelector(".setups-modal-body");
    if (body) body.scrollTop = 0;
  }

  function closeSetupsModal() {
    if (!setupsModal) return;
    setupsModal.hidden = true;
    if (!lightbox || lightbox.hidden) {
      document.body.style.overflow = "";
    }
  }

  filterTabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      activeFilter = tab.dataset.filter;
      filterTabs.forEach((t) => {
        const active = t === tab;
        t.classList.toggle("active", active);
        t.setAttribute("aria-selected", String(active));
      });
      renderSetupsGrid();
      const body = setupsModal.querySelector(".setups-modal-body");
      if (body) body.scrollTop = 0;
    });
  });

  if (setupsBackBtn) setupsBackBtn.addEventListener("click", closeSetupsModal);
  if (setupsCloseBtn) setupsCloseBtn.addEventListener("click", closeSetupsModal);
  if (setupsModal) {
    setupsModal.addEventListener("click", (e) => {
      if (e.target === setupsModal) closeSetupsModal();
    });
  }

  /* Lightbox Controls */
  function updateLightboxContent() {
    const item = currentFilteredItems[currentLightboxIndex];
    if (!item) return;
    lightboxImg.src = item.image;
    lightboxImg.alt = item.name;
    lightboxPrice.textContent = `Starting from ₹${formatINR(item.price)}`;
    lightboxTitle.textContent = item.name;
    lightboxDesc.textContent = `${item.features.balloon} • ${item.features.light} • ${item.features.clock}`;
    lightboxWhatsAppBtn.href = getSetupWhatsAppUrl(item);
  }

  function openLightbox(idx) {
    if (!lightbox || !currentFilteredItems.length) return;
    currentLightboxIndex = idx;
    updateLightboxContent();
    lightbox.hidden = false;
    document.body.style.overflow = "hidden";
  }

  function closeLightbox() {
    if (!lightbox) return;
    lightbox.hidden = true;
    if (!setupsModal || setupsModal.hidden) {
      document.body.style.overflow = "";
    }
  }

  function stepLightbox(dir) {
    if (!currentFilteredItems.length) return;
    currentLightboxIndex =
      (currentLightboxIndex + dir + currentFilteredItems.length) %
      currentFilteredItems.length;
    updateLightboxContent();
  }

  if (lightboxCloseBtn) lightboxCloseBtn.addEventListener("click", closeLightbox);
  if (lightboxPrevBtn) lightboxPrevBtn.addEventListener("click", () => stepLightbox(-1));
  if (lightboxNextBtn) lightboxNextBtn.addEventListener("click", () => stepLightbox(1));
  if (lightboxSelectBtn) {
    lightboxSelectBtn.addEventListener("click", () => {
      const item = currentFilteredItems[currentLightboxIndex];
      if (item) selectSetupAndFillForm(item);
    });
  }
  if (lightbox) {
    lightbox.addEventListener("click", (e) => {
      if (e.target === lightbox) closeLightbox();
    });
  }

  document.addEventListener("keydown", (e) => {
    if (lightbox && !lightbox.hidden) {
      if (e.key === "Escape") closeLightbox();
      if (e.key === "ArrowLeft") stepLightbox(-1);
      if (e.key === "ArrowRight") stepLightbox(1);
    } else if (setupsModal && !setupsModal.hidden && e.key === "Escape") {
      closeSetupsModal();
    }
  });
})();
