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
  let currentLang = localStorage.getItem("skithevents_lang") || "en";

  const makeRefCode = () => `SKIT-${Math.floor(1000 + Math.random() * 9000)}`;

  const showToast = (msg) => {
    const toast = document.getElementById("toastBanner");
    if (!toast) return;
    toast.textContent = msg;
    toast.hidden = false;
    clearTimeout(window.__skitToastTimer);
    window.__skitToastTimer = setTimeout(() => {
      toast.hidden = true;
    }, 4200);
  };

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
    location,
    message,
    source,
    selectedContext,
    referenceCode,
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
        location: location || null,
        message: message || null,
        source: source || "contact_form",
        selected_context: selectedContext || null,
        language_selected: currentLang,
        reference_code: referenceCode || null,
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
    const modalSuccess = document.getElementById("modalFormSuccess");
    const modalRefCode = document.getElementById("modalRefCode");
    const modalSuccessSummary = document.getElementById("modalSuccessSummary");
    const modalWhatsAppLink = document.getElementById("modalWhatsAppLink");
    const modalDoneBtn = document.getElementById("modalDoneBtn");

    if (modalDoneBtn) {
      modalDoneBtn.addEventListener("click", () => {
        modalForm.reset();
        if (modalSuccess) modalSuccess.hidden = true;
        modalForm.hidden = false;
        closeModal();
      });
    }

    modalForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      modalError.textContent = "";

      const name = document.getElementById("modalName").value.trim();
      const phone = document.getElementById("modalPhone").value.trim();
      const eventType = document.getElementById("modalEventType").value;
      const budget = document.getElementById("modalBudget").value.trim();
      const eventDate = document.getElementById("modalDate").value;
      const locationEl = document.getElementById("modalLocation");
      const location = locationEl ? locationEl.value.trim() : "";
      const context = modalContextInput.value;
      const srcInput = document.getElementById("modalSourceInput");
      const source = srcInput ? srcInput.value : "quick_modal";
      const submitBtn = modalForm.querySelector('button[type="submit"]');
      const submitSpan = submitBtn ? submitBtn.querySelector("span") : null;
      const originalLabel = submitSpan ? submitSpan.textContent : "Save Inquiry & Request Quote";

      if (!name || !phone || !eventType) {
        modalError.textContent = "Please enter your name, phone number, and event type.";
        return;
      }

      if (phone.replace(/\D/g, "").length < 10) {
        modalError.textContent = "Please enter a valid 10-digit phone number.";
        return;
      }

      const refCode = makeRefCode();
      if (submitBtn) submitBtn.disabled = true;
      if (submitSpan) submitSpan.innerHTML = `<span class="btn-spinner"></span> Saving...`;

      let saved = false;
      try {
        await saveInquiryToSupabase({
          name,
          phone,
          eventType,
          budget,
          eventDate,
          location,
          message: context ? `Quick inquiry (${context})` : null,
          source,
          selectedContext: context,
          referenceCode: refCode,
        });
        saved = true;
      } catch (err) {
        console.error("Failed to save modal inquiry to Supabase:", err);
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
        message: location ? `Location: ${location} | Ref: ${refCode}` : `Ref: ${refCode}`,
        context,
      });

      if (modalSuccess && modalWhatsAppLink && modalRefCode && modalSuccessSummary) {
        modalRefCode.textContent = `Ref: ${refCode}`;
        modalWhatsAppLink.href = waUrl;
        modalSuccessSummary.textContent = saved
          ? `Thank you, ${name}! Your ${eventType} inquiry is saved securely in our system. Our Jaipur team will call you shortly.`
          : `We couldn't reach our database right now—please tap below to send your ${eventType} inquiry directly on WhatsApp.`;
        modalForm.hidden = true;
        modalSuccess.hidden = false;
        showToast(saved ? `Inquiry saved! Ref: ${refCode}` : "Ready to send on WhatsApp");
      } else {
        window.open(waUrl, "_blank", "noopener,noreferrer");
        modalForm.reset();
        closeModal();
      }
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
    closeLightbox();

    // Auto-fill the Custom Budget panel right inside the Birthday Setups modal and smoothly scroll to it!
    const customCard = document.getElementById("customBudgetCard");
    const bdayForm = document.getElementById("birthdayCustomBudgetForm");
    const bdaySuccess = document.getElementById("bdayFormSuccess");
    const bdayBudget = document.getElementById("bdayCustomBudget");
    const bdaySelectedSetup = document.getElementById("bdaySelectedSetup");
    const bdaySetupPreview = document.getElementById("bdaySetupPreview");
    const bdayNotes = document.getElementById("bdayNotes");

    if (bdayForm && bdaySuccess) {
      bdaySuccess.hidden = true;
      bdayForm.hidden = false;
    }
    if (bdayBudget) bdayBudget.value = item.price;
    if (bdaySelectedSetup) bdaySelectedSetup.value = item.name;
    if (bdaySetupPreview) bdaySetupPreview.value = `${item.name} (₹${formatINR(item.price)})`;
    if (bdayNotes) {
      bdayNotes.value = `Interested in ${item.name} (${TIER_LABELS[item.tier] || "Custom"}) — Includes: ${item.features.balloon}, ${item.features.light}, ${item.features.backdrop}.`;
    }

    document.querySelectorAll(".budget-chip").forEach((chip) => {
      chip.classList.toggle("active", Number(chip.dataset.amount) === item.price);
    });

    if (customCard) {
      customCard.scrollIntoView({ behavior: "smooth", block: "start" });
      customCard.classList.remove("autofill-highlight");
      void customCard.offsetWidth;
      customCard.classList.add("autofill-highlight");
      setTimeout(() => {
        const nameEl = document.getElementById("bdayFullName");
        if (nameEl) nameEl.focus({ preventScroll: true });
      }, 450);
    }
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
    } else if (reviewModal && !reviewModal.hidden && e.key === "Escape") {
      closeReviewModal();
    }
  });

  /* ---------------------------
     10. Birthday Modal Custom Budget Form
  ---------------------------- */
  const jumpToCustomBtn = document.getElementById("jumpToCustomBudgetBtn");
  const customBudgetCard = document.getElementById("customBudgetCard");
  const bdayForm = document.getElementById("birthdayCustomBudgetForm");
  const bdayError = document.getElementById("bdayFormError");
  const bdaySuccess = document.getElementById("bdayFormSuccess");
  const bdayRefCode = document.getElementById("bdayRefCode");
  const bdaySuccessSummary = document.getElementById("bdaySuccessSummary");
  const bdayWhatsAppLink = document.getElementById("bdayWhatsAppLink");
  const bdayResetBtn = document.getElementById("bdayResetBtn");
  const bdayBudgetInput = document.getElementById("bdayCustomBudget");

  if (jumpToCustomBtn && customBudgetCard) {
    jumpToCustomBtn.addEventListener("click", () => {
      customBudgetCard.scrollIntoView({ behavior: "smooth", block: "start" });
      if (bdayBudgetInput) setTimeout(() => bdayBudgetInput.focus({ preventScroll: true }), 400);
    });
  }

  document.querySelectorAll(".budget-chip").forEach((chip) => {
    chip.addEventListener("click", () => {
      const amt = chip.dataset.amount;
      if (bdayBudgetInput) bdayBudgetInput.value = amt;
      document.querySelectorAll(".budget-chip").forEach((c) => c.classList.toggle("active", c === chip));
    });
  });

  if (bdayForm) {
    bdayForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      bdayError.textContent = "";

      const budgetVal = bdayBudgetInput ? bdayBudgetInput.value.trim() : "";
      const selectedSetup = document.getElementById("bdaySelectedSetup")?.value.trim() || "Custom Birthday Setup";
      const name = document.getElementById("bdayFullName").value.trim();
      const phone = document.getElementById("bdayPhone").value.trim();
      const eventDate = document.getElementById("bdayDate").value;
      const location = document.getElementById("bdayLocation").value.trim();
      const notes = document.getElementById("bdayNotes").value.trim();
      const submitBtn = bdayForm.querySelector('button[type="submit"]');
      const submitSpan = submitBtn ? submitBtn.querySelector("span") : null;
      const originalLabel = submitSpan ? submitSpan.textContent : "Save My Budget & Request Callback";

      if (!budgetVal || Number(budgetVal) < 500) {
        bdayError.textContent = "Please enter your custom budget in ₹ (minimum ₹500).";
        return;
      }
      if (!name || !phone) {
        bdayError.textContent = "Please enter your full name and phone / WhatsApp number.";
        return;
      }
      if (phone.replace(/\D/g, "").length < 10) {
        bdayError.textContent = "Please enter a valid 10-digit phone number.";
        return;
      }

      const formattedBudget = `₹${formatINR(budgetVal)}`;
      const refCode = makeRefCode();

      if (submitBtn) submitBtn.disabled = true;
      if (submitSpan) submitSpan.innerHTML = `<span class="btn-spinner"></span> Saving...`;

      let saved = false;
      try {
        await saveInquiryToSupabase({
          name,
          phone,
          eventType: "Birthday",
          budget: formattedBudget,
          eventDate,
          location,
          message: notes || `Custom birthday budget request (${selectedSetup})`,
          source: "birthday_modal",
          selectedContext: `${selectedSetup} (${formattedBudget})`,
          referenceCode: refCode,
        });
        saved = true;
      } catch (err) {
        console.error("Failed to save birthday custom budget:", err);
      } finally {
        if (submitBtn) submitBtn.disabled = false;
        if (submitSpan) submitSpan.textContent = originalLabel;
      }

      const waUrl = buildWhatsAppUrl({
        name,
        phone,
        eventType: "Birthday",
        budget: formattedBudget,
        eventDate,
        message: `${location ? `Area: ${location} | ` : ""}${notes ? `${notes} | ` : ""}Ref: ${refCode}`,
        context: selectedSetup,
      });

      bdayRefCode.textContent = `Ref: ${refCode}`;
      bdayWhatsAppLink.href = waUrl;
      bdaySuccessSummary.textContent = saved
        ? `Thanks, ${name}! Your custom budget of ${formattedBudget} for "${selectedSetup}" is saved. Our Jaipur team will call you shortly with tailored options.`
        : `Couldn't reach our database right now. Tap below to send your ${formattedBudget} birthday request directly on WhatsApp!`;

      bdayForm.hidden = true;
      bdaySuccess.hidden = false;
      showToast(saved ? `Custom budget saved! Ref: ${refCode}` : "Ready to send on WhatsApp");
    });
  }

  if (bdayResetBtn && bdayForm && bdaySuccess) {
    bdayResetBtn.addEventListener("click", () => {
      bdayForm.reset();
      document.getElementById("bdaySelectedSetup").value = "";
      document.getElementById("bdaySetupPreview").value = "";
      document.querySelectorAll(".budget-chip").forEach((c) => c.classList.remove("active"));
      bdaySuccess.hidden = true;
      bdayForm.hidden = false;
    });
  }

  /* ---------------------------
     11. Interactive Client Ratings & Reviews (Supabase `public.reviews`)
  ---------------------------- */
  const FALLBACK_REVIEWS = [
    {
      reviewer_name: "Neha & Raj Agarwal",
      event_type: "Wedding/Anniversary",
      rating: 5,
      comment:
        "SKITHEVENTS handled our anniversary setup in Vaishali Nagar seamlessly. Every candle, flower drape, and timing cue was spotless—and the budget stayed 100% transparent.",
      created_at: new Date(Date.now() - 12 * 86400000).toISOString(),
    },
    {
      reviewer_name: "Pooja Mehta",
      event_type: "Birthday",
      rating: 5,
      comment:
        "The rose chrome butterfly ring with LED neon looked straight out of Pinterest! Set up on time within our exact budget and zero stress for our family.",
      created_at: new Date(Date.now() - 9 * 86400000).toISOString(),
    },
    {
      reviewer_name: "Rohan Verma",
      event_type: "College/Social",
      rating: 5,
      comment:
        "Booked them for our Jaipur college farewell night. Smooth stage coordination, great lighting, and smart crowd safety & food waste checks.",
      created_at: new Date(Date.now() - 6 * 86400000).toISOString(),
    },
    {
      reviewer_name: "Ankit Sharma",
      event_type: "Birthday",
      rating: 4,
      comment:
        "Very polite team and creative balloon artistry for my son's 5th birthday. Totally recommend for Jaipur home parties.",
      created_at: new Date(Date.now() - 3 * 86400000).toISOString(),
    },
  ];

  const reviewsGrid = document.getElementById("reviewsGrid");
  const avgRatingScore = document.getElementById("avgRatingScore");
  const avgRatingStars = document.getElementById("avgRatingStars");
  const totalReviewsText = document.getElementById("totalReviewsText");
  const ratingBars = document.getElementById("ratingBars");
  const heroAvgRating = document.getElementById("heroAvgRating");
  const heroReviewCount = document.getElementById("heroReviewCount");

  const escapeHtml = (str) =>
    String(str).replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]));

  const formatDateShort = (iso) => {
    try {
      return new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
    } catch {
      return "";
    }
  };

  const renderReviews = (reviews) => {
    const list = reviews && reviews.length ? reviews : FALLBACK_REVIEWS;
    const total = list.length;
    const sum = list.reduce((acc, r) => acc + Number(r.rating || 5), 0);
    const avg = (sum / total).toFixed(1);

    if (avgRatingScore) avgRatingScore.textContent = avg;
    if (avgRatingStars) {
      const full = Math.round(Number(avg));
      avgRatingStars.textContent = "★".repeat(full) + "☆".repeat(Math.max(0, 5 - full));
    }
    if (totalReviewsText) totalReviewsText.textContent = `Based on ${total} verified review${total === 1 ? "" : "s"}`;
    if (heroAvgRating) heroAvgRating.textContent = avg;
    if (heroReviewCount) heroReviewCount.textContent = `(${total} review${total === 1 ? "" : "s"})`;

    if (ratingBars) {
      ratingBars.innerHTML = [5, 4, 3, 2, 1]
        .map((star) => {
          const count = list.filter((r) => Number(r.rating) === star).length;
          const pct = Math.round((count / total) * 100);
          return `
            <div class="rating-bar-row">
              <span>${star} ★</span>
              <div class="rating-bar-track"><div class="rating-bar-fill" style="width:${pct}%"></div></div>
              <span>${count}</span>
            </div>`;
        })
        .join("");
    }

    if (reviewsGrid) {
      reviewsGrid.innerHTML = list
        .slice(0, 8)
        .map(
          (r) => `
        <article class="review-card">
          <div class="review-card-top">
            <span class="review-event-badge">${escapeHtml(r.event_type)}</span>
            <span class="review-stars" aria-label="${r.rating} out of 5 stars">${"★".repeat(Number(r.rating))}${"☆".repeat(Math.max(0, 5 - Number(r.rating)))}</span>
          </div>
          <p class="review-comment">“${escapeHtml(r.comment)}”</p>
          <div class="review-footer">
            <span class="review-author">${escapeHtml(r.reviewer_name)}</span>
            <span class="review-date">${formatDateShort(r.created_at)}</span>
          </div>
        </article>`
        )
        .join("");
    }
  };

  const loadReviewsFromSupabase = async () => {
    try {
      const res = await fetch(`${SUPABASE_URL}/rest/v1/reviews?select=*&order=created_at.desc&limit=50`, {
        headers: {
          apikey: SUPABASE_PUBLISHABLE_KEY,
          Authorization: `Bearer ${SUPABASE_PUBLISHABLE_KEY}`,
        },
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      renderReviews(data);
    } catch (err) {
      console.warn("Using fallback reviews:", err);
      renderReviews(FALLBACK_REVIEWS);
    }
  };

  loadReviewsFromSupabase();

  // Review Modal + Star Picker
  const reviewModal = document.getElementById("reviewModal");
  const openReviewModalBtn = document.getElementById("openReviewModalBtn");
  const reviewModalCloseBtn = document.getElementById("reviewModalCloseBtn");
  const starBtns = document.querySelectorAll(".star-btn");
  const reviewRatingValue = document.getElementById("reviewRatingValue");
  const reviewForm = document.getElementById("reviewForm");
  const reviewFormError = document.getElementById("reviewFormError");

  const closeReviewModal = () => {
    if (!reviewModal) return;
    reviewModal.hidden = true;
    document.body.style.overflow = "";
  };

  if (openReviewModalBtn && reviewModal) {
    openReviewModalBtn.addEventListener("click", () => {
      reviewModal.hidden = false;
      document.body.style.overflow = "hidden";
    });
  }
  if (reviewModalCloseBtn) reviewModalCloseBtn.addEventListener("click", closeReviewModal);
  if (reviewModal) {
    reviewModal.addEventListener("click", (e) => {
      if (e.target === reviewModal) closeReviewModal();
    });
  }

  starBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      const val = Number(btn.dataset.rating);
      if (reviewRatingValue) reviewRatingValue.value = String(val);
      starBtns.forEach((b) => b.classList.toggle("active", Number(b.dataset.rating) <= val));
    });
  });

  if (reviewForm) {
    reviewForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      reviewFormError.textContent = "";

      const reviewer_name = document.getElementById("reviewName").value.trim();
      const event_type = document.getElementById("reviewEventType").value;
      const rating = Number(reviewRatingValue.value || 5);
      const comment = document.getElementById("reviewComment").value.trim();
      const submitBtn = reviewForm.querySelector('button[type="submit"]');
      const submitSpan = submitBtn ? submitBtn.querySelector("span") : null;
      const origLabel = submitSpan ? submitSpan.textContent : "Submit Review";

      if (!reviewer_name || comment.length < 3) {
        reviewFormError.textContent = "Please enter your name and a short feedback message.";
        return;
      }

      if (submitBtn) submitBtn.disabled = true;
      if (submitSpan) submitSpan.innerHTML = `<span class="btn-spinner"></span> Submitting...`;

      try {
        const res = await fetch(`${SUPABASE_URL}/rest/v1/reviews`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            apikey: SUPABASE_PUBLISHABLE_KEY,
            Authorization: `Bearer ${SUPABASE_PUBLISHABLE_KEY}`,
            Prefer: "return=minimal",
          },
          body: JSON.stringify({ reviewer_name, event_type, rating, comment }),
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);

        reviewForm.reset();
        reviewRatingValue.value = "5";
        starBtns.forEach((b) => b.classList.add("active"));
        closeReviewModal();
        await loadReviewsFromSupabase();
        showToast("Thank you for rating SKITHEVENTS! ★");
      } catch (err) {
        console.error("Failed to save review:", err);
        reviewFormError.textContent = "Could not save your review right now. Please try again in a moment.";
      } finally {
        if (submitBtn) submitBtn.disabled = false;
        if (submitSpan) submitSpan.textContent = origLabel;
      }
    });
  }

  /* ---------------------------
     12. Multi-Language Switcher (EN | Hinglish | हिंदी)
  ---------------------------- */
  const TRANSLATIONS = {
    en: {
      "nav.home": "Home",
      "nav.services": "Services",
      "nav.whyUs": "Why Us",
      "nav.packages": "Packages",
      "nav.gallery": "Gallery",
      "nav.reviews": "Reviews",
      "nav.planner": "Budget Planner",
      "nav.dashboard": "Dashboard",
      "nav.login": "Login",
      "nav.team": "About Team",
      "gallery.eyebrow": "OUR WORK",
      "gallery.title": "Event Gallery",
      "gallery.subtitle": "Browse curated celebrations crafted across Jaipur. Click any photo to view fullscreen or book a similar setup.",
      "gallery.all": "All",
      "gallery.birthdays": "Birthdays",
      "gallery.weddings": "Weddings & Anniversaries",
      "gallery.weddingsOnly": "Weddings",
      "gallery.anniversaries": "Anniversaries",
      "gallery.college": "College & Social",
      "welcome.title": "Welcome to SKITHEVENTS",
      "welcome.subtitle": "Sign in or register for bookings, budgets & exclusive festive offers.",
      "welcome.loginTab": "Login",
      "welcome.registerTab": "Register",
      "welcome.email": "Email",
      "welcome.password": "Password",
      "welcome.loginBtn": "Login",
      "welcome.registerBtn": "Create Free Account",
      "welcome.forgot": "Forgot password?",
      "welcome.guest": "Continue as Guest →",
      "welcome.consent": "Send me exclusive offers, festive discounts & event deals via email.",
      "ws.eyebrow": "CHOOSE YOUR CELEBRATION",
      "ws.title": "Wedding & Anniversary Celebrations",
      "ws.subtitle": "Select the celebration type to explore dedicated packages, themes, and customized booking.",
      "ws.wedTag": "GRAND & ROYAL",
      "ws.wedTitle": "Wedding Events",
      "ws.wedDesc": "Dedicated wedding decor, varmala/mandap setups, haldi/mehendi/sangeet planning, catering & vendor coordination.",
      "ws.wedL1": "Mandap, Varmala & Floral Stages",
      "ws.wedL2": "Haldi, Mehendi & Sangeet Themes",
      "ws.wedL3": "End-to-End Vendor & Safety Management",
      "ws.wedCta": "Plan Wedding Event →",
      "ws.annTag": "INTIMATE & ELEGANT",
      "ws.annTitle": "Anniversary Celebrations",
      "ws.annDesc": "Candlelight & floral setups, room/terrace decor, silver/golden jubilee themes, cake & photography add-ons.",
      "ws.annL1": "Candlelight, Terrace & Room Decor",
      "ws.annL2": "1st, 25th Silver & 50th Golden Jubilee",
      "ws.annL3": "Custom Cake, Music & Photo Add-ons",
      "ws.annCta": "Plan Anniversary →",
      "nav.contact": "Contact",
      "nav.cta": "Plan Your Event",
      "hero.badge": "PLAN • ORGANISE • CELEBRATE",
      "hero.titleHtml": 'One Platform.<br /><span class="gold-italic">Every Celebration.</span><br />Every Budget.',
      "hero.subtitle": "From planning to celebration, we make every event organized, memorable, and stress-free—backed by safety, seamless coordination, and sustainability.",
      "hero.ctaPrimary": "Book a Free Consultation",
      "hero.ctaSecondary": "Explore Services",
      "hero.b1Title": "Jaipur's Trusted Hybrid Event Planners",
      "hero.b1Desc": "Smart digital planning paired with hands-on on-ground execution.",
      "hero.b2Title": "100% Transparent Budgeting",
      "hero.b2Desc": "Clear itemized estimates and zero hidden costs at every step.",
      "hero.b3Title": "Medical & Safety Ready",
      "hero.b3Desc": "Dedicated first-aid kits, safety plans & emergency support.",
      "services.eyebrow": "WHAT WE DO",
      "services.title": "We Create. You Celebrate.",
      "services.subtitle": "Select any celebration below to explore what we handle seamlessly under one roof in Jaipur.",
      "reviews.eyebrow": "CLIENT LOVE",
      "reviews.title": "Client Ratings & Reviews",
      "reviews.subtitle": "Real feedback from families, students, and hosts across Jaipur who celebrated with SKITHEVENTS.",
      "reviews.ctaPrompt": "Celebrated with us recently? Share your experience!",
      "reviews.writeBtn": "Write a Review / Rate Us",
      "reviews.modalEyebrow": "SHARE YOUR EXPERIENCE",
      "reviews.modalTitle": "Write a Review / Rate Us",
      "reviews.modalSubtitle": "Your feedback helps families and students across Jaipur choose with confidence.",
      "reviews.ratingLabel": "Your Star Rating",
      "reviews.feedbackLabel": "Your Feedback",
      "reviews.submitBtn": "Submit Review",
      "modal.eyebrow": "QUICK INQUIRY",
      "modal.title": "Plan Your Event with SKITHEVENTS",
      "modal.submit": "Save Inquiry & Request Quote",
      "modal.successTitle": "Inquiry Saved!",
      "form.name": "Full Name",
      "form.phone": "Phone / WhatsApp Number",
      "form.eventType": "Event Type",
      "form.budget": "Expected Budget (in ₹)",
      "form.date": "Event Date",
      "form.location": "Venue / Area (Jaipur)",
      "bday.customJump": "Custom Budget?",
      "bday.customEyebrow": "TAILORED FOR YOU",
      "bday.customTitle": "Have a Custom Budget? Tell Us!",
      "bday.customSubtitle": "Enter your exact budget in ₹ or select any setup above to auto-fill it here. We will customize decor, balloons, and lighting around your budget.",
      "bday.quickLabel": "Quick Budget:",
      "bday.budgetLabel": "Your Custom Budget (₹)",
      "bday.setupLabel": "Selected Setup (Optional)",
      "bday.notesLabel": "Special Requests / Notes",
      "bday.submitBtn": "Save My Budget & Request Callback",
      "bday.successTitle": "Budget Saved & Callback Requested!",
      "bday.waBtn": "Also Send on WhatsApp →",
      "bday.anotherBtn": "Submit Another Budget",
    },
    hinglish: {
      "nav.home": "Home",
      "nav.services": "Services",
      "nav.whyUs": "Kyun Hum?",
      "nav.packages": "Packages",
      "nav.gallery": "Gallery",
      "nav.reviews": "Reviews",
      "nav.planner": "Budget Planner",
      "nav.dashboard": "Dashboard",
      "nav.login": "Login",
      "nav.team": "Hamari Team",
      "gallery.eyebrow": "HAMARA KAAM",
      "gallery.title": "Event Gallery",
      "gallery.subtitle": "Jaipur mein sajaye gaye real celebrations dekhein. Kisi bhi photo par click karke fullscreen dekhein ya similar setup book karein.",
      "gallery.all": "All",
      "gallery.birthdays": "Birthdays",
      "gallery.weddings": "Weddings & Anniversaries",
      "gallery.weddingsOnly": "Weddings",
      "gallery.anniversaries": "Anniversaries",
      "gallery.college": "College & Social",
      "welcome.title": "SKITHEVENTS Mein Swagat Hai",
      "welcome.subtitle": "Bookings, budgets aur festive offers ke liye login ya register karein.",
      "welcome.loginTab": "Login",
      "welcome.registerTab": "Register",
      "welcome.email": "Email",
      "welcome.password": "Password",
      "welcome.loginBtn": "Login Karein",
      "welcome.registerBtn": "Free Account Banayein",
      "welcome.forgot": "Password bhool gaye?",
      "welcome.guest": "Guest ke roop mein dekhein →",
      "welcome.consent": "Mujhe exclusive offers, festive discounts aur event deals email par bhejein.",
      "ws.eyebrow": "APNA CELEBRATION CHUNEIN",
      "ws.title": "Wedding & Anniversary Celebrations",
      "ws.subtitle": "Dedicated packages, themes aur booking ke liye apna option chunein.",
      "ws.wedTag": "GRAND & ROYAL",
      "ws.wedTitle": "Wedding Events",
      "ws.wedDesc": "Mandap, varmala decor, haldi/mehendi/sangeet planning, catering aur complete vendor coordination.",
      "ws.wedL1": "Mandap, Varmala & Floral Stages",
      "ws.wedL2": "Haldi, Mehendi & Sangeet Themes",
      "ws.wedL3": "Complete Vendor & Safety Management",
      "ws.wedCta": "Wedding Plan Karein →",
      "ws.annTag": "INTIMATE & ELEGANT",
      "ws.annTitle": "Anniversary Celebrations",
      "ws.annDesc": "Candlelight aur floral setup, room/terrace decor, silver/golden jubilee themes aur cake/photo add-ons.",
      "ws.annL1": "Candlelight, Terrace & Room Decor",
      "ws.annL2": "1st, 25th Silver & 50th Golden Jubilee",
      "ws.annL3": "Custom Cake, Music & Photo Add-ons",
      "ws.annCta": "Anniversary Plan Karein →",
      "nav.contact": "Contact",
      "nav.cta": "Event Plan Karein",
      "hero.badge": "PLAN • ORGANISE • CELEBRATE",
      "hero.titleHtml": 'Ek Platform.<br /><span class="gold-italic">Har Celebration.</span><br />Har Budget.',
      "hero.subtitle": "Planning se celebration tak, hum har event ko organized, yaadgaar aur stress-free banate hain—safety, smooth coordination aur sustainability ke saath.",
      "hero.ctaPrimary": "Free Consultation Book Karein",
      "hero.ctaSecondary": "Services Dekhein",
      "hero.b1Title": "Jaipur Ke Trusted Hybrid Planners",
      "hero.b1Desc": "Smart digital planning ke saath ground par perfect execution.",
      "hero.b2Title": "100% Transparent Budgeting",
      "hero.b2Desc": "Bilkul clear estimate aur zero hidden charges.",
      "hero.b3Title": "Medical & Safety Ready",
      "hero.b3Desc": "Har event par first-aid kit aur emergency safety support.",
      "services.eyebrow": "HUM KYA KARTE HAIN",
      "services.title": "Hum Banayein. Aap Manayein.",
      "services.subtitle": "Neeche kisi bhi celebration par click karein aur dekhein hum Jaipur mein kya-kya arrange karte hain.",
      "reviews.eyebrow": "CLIENTS KA PYAAR",
      "reviews.title": "Client Ratings & Reviews",
      "reviews.subtitle": "Jaipur ke families, students aur hosts ka asli feedback jinhone SKITHEVENTS ke saath celebrate kiya.",
      "reviews.ctaPrompt": "Abhi celebrate kiya? Apna experience share karein!",
      "reviews.writeBtn": "Review Likhein / Rate Karein",
      "reviews.modalEyebrow": "APNA EXPERIENCE SHARE KAREIN",
      "reviews.modalTitle": "Review Likhein / Rate Karein",
      "reviews.modalSubtitle": "Aapka feedback Jaipur ke logon ko sahi planner chunne mein madad karta hai.",
      "reviews.ratingLabel": "Aapki Star Rating",
      "reviews.feedbackLabel": "Aapka Feedback",
      "reviews.submitBtn": "Review Submit Karein",
      "modal.eyebrow": "QUICK INQUIRY",
      "modal.title": "SKITHEVENTS Ke Saath Event Plan Karein",
      "modal.submit": "Inquiry Save Karein & Quote Paayein",
      "modal.successTitle": "Inquiry Save Ho Gayi!",
      "form.name": "Poora Naam",
      "form.phone": "Phone / WhatsApp Number",
      "form.eventType": "Event Type",
      "form.budget": "Budget (₹ mein)",
      "form.date": "Event Date",
      "form.location": "Venue / Jaipur Area",
      "bday.customJump": "Custom Budget?",
      "bday.customEyebrow": "AAPKE BUDGET KE HISAB SE",
      "bday.customTitle": "Kya Aapka Custom Budget Hai? Batayein!",
      "bday.customSubtitle": "Apna exact budget ₹ mein likhein ya upar se koi bhi setup select karein—hum usi hisab se best decor tayar karenge.",
      "bday.quickLabel": "Quick Budget:",
      "bday.budgetLabel": "Aapka Custom Budget (₹)",
      "bday.setupLabel": "Selected Setup (Optional)",
      "bday.notesLabel": "Special Requests / Notes",
      "bday.submitBtn": "Budget Save Karein & Callback Paayein",
      "bday.successTitle": "Budget Save Ho Gaya!",
      "bday.waBtn": "WhatsApp Par Bhi Bhejein →",
      "bday.anotherBtn": "Naya Budget Submit Karein",
    },
    hi: {
      "nav.home": "होम",
      "nav.services": "सेवाएं",
      "nav.whyUs": "क्यों चुनें",
      "nav.packages": "पैकेज",
      "nav.gallery": "गैलरी",
      "nav.reviews": "समीक्षाएं",
      "nav.planner": "बजट प्लानर",
      "nav.dashboard": "डैशबोर्ड",
      "nav.login": "लॉगिन",
      "nav.team": "हमारी टीम",
      "gallery.eyebrow": "हमारा काम",
      "gallery.title": "इवेंट गैलरी",
      "gallery.subtitle": "जयपुर में आयोजित शानदार जश्नों की झलक देखें। फ़ुलस्क्रीन देखने या मिलता-जुलता सेटअप बुक करने के लिए किसी भी फोटो पर क्लिक करें।",
      "gallery.all": "सभी",
      "gallery.birthdays": "जन्मदिन",
      "gallery.weddings": "शादी और सालगिरह",
      "gallery.weddingsOnly": "शादी",
      "gallery.anniversaries": "सालगिरह",
      "gallery.college": "कॉलेज और सोशल",
      "welcome.title": "SKITHEVENTS में आपका स्वागत है",
      "welcome.subtitle": "बुकिंग, बजट और विशेष ऑफ़र के लिए लॉगिन या रजिस्टर करें।",
      "welcome.loginTab": "लॉगिन",
      "welcome.registerTab": "रजिस्टर",
      "welcome.email": "ईमेल",
      "welcome.password": "पासवर्ड",
      "welcome.loginBtn": "लॉगिन करें",
      "welcome.registerBtn": "मुफ़्त अकाउंट बनाएं",
      "welcome.forgot": "पासवर्ड भूल गए?",
      "welcome.guest": "अतिथि के रूप में जारी रखें →",
      "welcome.consent": "मुझे विशेष ऑफ़र, त्योहारी छूट और इवेंट डील ईमेल द्वारा भेजें।",
      "ws.eyebrow": "अपना उत्सव चुनें",
      "ws.title": "शादी और सालगिरह समारोह",
      "ws.subtitle": "विशेष पैकेज, थीम और बुकिंग के लिए अपना विकल्प चुनें।",
      "ws.wedTag": "भव्य और शाही",
      "ws.wedTitle": "शादी समारोह (Wedding)",
      "ws.wedDesc": "मंडप, वरमाला सजावट, हल्दी/मेहंदी/संगीत योजना, कैटरिंग और संपूर्ण वेंडर समन्वय।",
      "ws.wedL1": "मंडप, वरमाला और पुष्प मंच",
      "ws.wedL2": "हल्दी, मेहंदी और संगीत थीम",
      "ws.wedL3": "संपूर्ण वेंडर और सुरक्षा प्रबंधन",
      "ws.wedCta": "शादी प्लान करें →",
      "ws.annTag": "खास और सुंदर",
      "ws.annTitle": "सालगिरह उत्सव (Anniversary)",
      "ws.annDesc": "कैंडललाइट और फूलों की सजावट, रूम/टेरेस डेकोर, सिल्वर/गोल्डन जुबली थीम और केक/फ़ोटोग्राफ़ी।",
      "ws.annL1": "कैंडललाइट, टेरेस और रूम सजावट",
      "ws.annL2": "पहली, 25वीं और 50वीं सालगिरह थीम",
      "ws.annL3": "कस्टम केक, संगीत और फ़ोटोग्राफ़ी",
      "ws.annCta": "सालगिरह प्लान करें →",
      "nav.contact": "संपर्क",
      "nav.cta": "इवेंट प्लान करें",
      "hero.badge": "योजना • आयोजन • जश्न",
      "hero.titleHtml": 'एक प्लेटफ़ॉर्म।<br /><span class="gold-italic">हर जश्न।</span><br />हर बजट।',
      "hero.subtitle": "प्लानिंग से लेकर जश्न तक, हम हर इवेंट को व्यवस्थित, यादगार और तनाव-मुक्त बनाते हैं—सुरक्षा, सहज समन्वय और स्वच्छता के साथ।",
      "hero.ctaPrimary": "मुफ़्त परामर्श बुक करें",
      "hero.ctaSecondary": "सेवाएं देखें",
      "hero.b1Title": "जयपुर के विश्वसनीय हाइब्रिड प्लानर",
      "hero.b1Desc": "स्मार्ट डिजिटल प्लानिंग और बेहतरीन ऑन-ग्राउंड व्यवस्था।",
      "hero.b2Title": "100% पारदर्शी बजटिंग",
      "hero.b2Desc": "स्पष्ट अनुमान और बिना किसी छिपे शुल्क के।",
      "hero.b3Title": "मेडिकल और सुरक्षा तैयार",
      "hero.b3Desc": "हर इवेंट में प्राथमिक उपचार किट और आपातकालीन सहायता।",
      "services.eyebrow": "हमारी सेवाएं",
      "services.title": "हम सजाएं। आप मनाएं।",
      "services.subtitle": "जयपुर में एक ही छत के नीचे उपलब्ध सेवाएं देखने के लिए नीचे किसी भी कार्ड पर क्लिक करें।",
      "reviews.eyebrow": "ग्राहकों का विश्वास",
      "reviews.title": "ग्राहक रेटिंग और समीक्षाएं",
      "reviews.subtitle": "जयपुर के परिवारों और छात्रों के असली अनुभव जिन्होंने SKITHEVENTS के साथ जश्न मनाया।",
      "reviews.ctaPrompt": "हाल ही में हमारे साथ जश्न मनाया? अपना अनुभव साझा करें!",
      "reviews.writeBtn": "समीक्षा लिखें / रेट करें",
      "reviews.modalEyebrow": "अपना अनुभव साझा करें",
      "reviews.modalTitle": "समीक्षा लिखें / रेट करें",
      "reviews.modalSubtitle": "आपकी प्रतिक्रिया जयपुर के लोगों को बेहतर सेवा चुनने में मदद करती है।",
      "reviews.ratingLabel": "आपकी स्टार रेटिंग",
      "reviews.feedbackLabel": "आपका अनुभव",
      "reviews.submitBtn": "समीक्षा भेजें",
      "modal.eyebrow": "त्वरित पूछताछ",
      "modal.title": "SKITHEVENTS के साथ इवेंट प्लान करें",
      "modal.submit": "जानकारी सेव करें और कोट पाएं",
      "modal.successTitle": "जानकारी सेव हो गई!",
      "form.name": "पूरा नाम",
      "form.phone": "फ़ोन / व्हाट्सएप नंबर",
      "form.eventType": "इवेंट का प्रकार",
      "form.budget": "अनुमानित बजट (₹ में)",
      "form.date": "इवेंट की तारीख",
      "form.location": "स्थान / जयपुर क्षेत्र",
      "bday.customJump": "कस्टम बजट?",
      "bday.customEyebrow": "आपके बजट के अनुसार",
      "bday.customTitle": "क्या आपका अपना बजट है? हमें बताएं!",
      "bday.customSubtitle": "अपना बजट ₹ में लिखें या ऊपर से कोई भी सेटअप चुनें—हम उसी के अनुसार शानदार सजावट करेंगे।",
      "bday.quickLabel": "त्वरित बजट:",
      "bday.budgetLabel": "आपका बजट (₹)",
      "bday.setupLabel": "चुना गया सेटअप (वैकल्पिक)",
      "bday.notesLabel": "विशेष अनुरोध / नोट्स",
      "bday.submitBtn": "बजट सेव करें और कॉलबैक पाएं",
      "bday.successTitle": "आपका बजट सेव हो गया!",
      "bday.waBtn": "व्हाट्सएप पर भी भेजें →",
      "bday.anotherBtn": "नया बजट भेजें",
    },
  };

  const applyLanguage = (lang) => {
    const dict = TRANSLATIONS[lang] || TRANSLATIONS.en;
    currentLang = TRANSLATIONS[lang] ? lang : "en";
    localStorage.setItem("skithevents_lang", currentLang);
    document.documentElement.lang = currentLang === "hi" ? "hi" : "en";

    document.querySelectorAll("[data-i18n]").forEach((el) => {
      const key = el.getAttribute("data-i18n");
      if (dict[key]) el.textContent = dict[key];
    });
    document.querySelectorAll("[data-i18n-html]").forEach((el) => {
      const key = el.getAttribute("data-i18n-html");
      if (dict[key]) el.innerHTML = dict[key];
    });
    document.querySelectorAll(".lang-btn").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.lang === currentLang);
    });
  };

  document.querySelectorAll(".lang-btn").forEach((btn) => {
    btn.addEventListener("click", () => applyLanguage(btn.dataset.lang));
  });
  applyLanguage(currentLang);
})();
