/**
 * Save the Date — Main Application Logic
 * - Hydrates customizable details from config.js
 * - Synchronizes scroll overlays & reveal blocks
 * - Live countdown timer
 * - Client-side RFC 5545 (.ics) Add to Calendar generator
 * - Guest email & mailing address form (Web3Forms / Google Sheets / Custom / Demo)
 */
(function () {
  "use strict";

  const CONFIG = window.SAVE_THE_DATE_CONFIG;
  if (!CONFIG) return;

  const clamp = (v, min, max) => (v < min ? min : v > max ? max : v);
  const smoothstep = (e0, e1, x) => {
    const t = clamp((x - e0) / (e1 - e0), 0, 1);
    return t * t * (3 - 2 * t);
  };

  /* =========================================================================
     1. Hydrate Content from config.js
     ========================================================================= */
  function hydrateContent() {
    const { couple, event } = CONFIG;

    document.title = `Save the Date — ${couple.partnerOne} ${couple.ampersand} ${couple.partnerTwo}`;

    const map = {
      partnerOne: couple.partnerOne,
      partnerTwo: couple.partnerTwo,
      ampersand: couple.ampersand,
      monogram: couple.monogram,
      tagline: couple.tagline,
      shallowsQuote: couple.shallowsQuote,
      dateDisplay: event.dateDisplay,
      dayAndTimeDisplay: event.dayAndTimeDisplay,
      locationTitle: event.locationTitle,
      locationSubtitle: event.locationSubtitle,
      formalNote: event.formalNote,
    };

    document.querySelectorAll("[data-bind]").forEach((el) => {
      const key = el.getAttribute("data-bind");
      if (key in map && map[key] !== undefined) {
        el.textContent = map[key];
      }
    });

    // Hide mid-dive quote overlay if left empty in config
    if (!couple.shallowsQuote) {
      const shallowsEl = document.getElementById("shallows-overlay");
      if (shallowsEl) shallowsEl.style.display = "none";
    }
  }

  /* =========================================================================
     2. Scroll Overlays & Intersection Reveals
     ========================================================================= */
  function initScrollUI() {
    const heroOverlay = document.getElementById("hero-overlay");
    const shallowsOverlay = document.getElementById("shallows-overlay");
    const scrollCue = document.getElementById("scroll-cue");
    const surfaceBtn = document.getElementById("surface-btn");

    const updateOverlays = (p, heroScrollY) => {
      if (heroOverlay) {
        // Scroll "save the date!" upward 1:1 bolted to the opening reflection photo!
        const vh = window.innerHeight || 800;
        const scrollFrac = typeof heroScrollY === "number" ? heroScrollY : p * 3.4;
        const yPx = -scrollFrac * vh;
        const heroAlpha = 1 - smoothstep(0.18, 0.25, p);
        heroOverlay.style.opacity = heroAlpha.toFixed(3);
        heroOverlay.style.transform = `translate3d(0, ${yPx.toFixed(1)}px, 0)`;
        heroOverlay.style.visibility = heroAlpha <= 0.01 ? "hidden" : "visible";
      }

      if (shallowsOverlay) {
        shallowsOverlay.style.display = "none";
      }
    };

    // Start the WebGL + Canvas ocean scroll stage
    if (window.OceanStageController) {
      new window.OceanStageController(CONFIG, updateOverlays);
    }

    // Smooth scroll button shortcuts
    if (scrollCue) {
      scrollCue.addEventListener("click", (e) => {
        e.preventDefault();
        const details = document.getElementById("details");
        if (details) details.scrollIntoView({ behavior: "smooth" });
      });
    }

    if (surfaceBtn) {
      surfaceBtn.addEventListener("click", () => {
        window.scrollTo({ top: 0, behavior: "smooth" });
      });
    }

    // Staggered reveal for deep-ocean cards
    const revealEls = document.querySelectorAll("[data-reveal]");
    if ("IntersectionObserver" in window) {
      const io = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              entry.target.classList.add("is-visible");
              io.unobserve(entry.target);
            }
          });
        },
        { threshold: 0.12, rootMargin: "0px 0px -40px 0px" }
      );
      revealEls.forEach((el) => io.observe(el));
    } else {
      revealEls.forEach((el) => el.classList.add("is-visible"));
    }
  }

  /* =========================================================================
     3. Live Countdown Timer
     ========================================================================= */
  function initCountdown() {
    const targetMs = Date.parse(CONFIG.event.isoStart);
    const daysEl = document.getElementById("cd-days");
    const hoursEl = document.getElementById("cd-hours");
    const minutesEl = document.getElementById("cd-minutes");
    const secondsEl = document.getElementById("cd-seconds");
    const gridEl = document.getElementById("countdown-grid");
    const completeEl = document.getElementById("countdown-complete");

    if (Number.isNaN(targetMs) || !daysEl) return;

    const pad2 = (n) => String(n).padStart(2, "0");

    const tick = () => {
      const diff = targetMs - Date.now();
      if (diff <= 0) {
        if (gridEl) gridEl.hidden = true;
        if (completeEl) {
          completeEl.hidden = false;
          const endMs = Date.parse(CONFIG.event.isoEnd);
          completeEl.textContent =
            !Number.isNaN(endMs) && Date.now() <= endMs
              ? "Today is the day — see you by the water!"
              : "Thank you for celebrating with us.";
        }
        return false;
      }

      const totalSeconds = Math.floor(diff / 1000);
      const days = Math.floor(totalSeconds / 86400);
      const hours = Math.floor((totalSeconds % 86400) / 3600);
      const minutes = Math.floor((totalSeconds % 3600) / 60);
      const seconds = totalSeconds % 60;

      daysEl.textContent = String(days);
      hoursEl.textContent = pad2(hours);
      minutesEl.textContent = pad2(minutes);
      secondsEl.textContent = pad2(seconds);
      return true;
    };

    if (tick()) {
      const timer = window.setInterval(() => {
        if (!tick()) window.clearInterval(timer);
      }, 1000);
    }
  }

  /* =========================================================================
     4. Add to Calendar (.ics) Client-Side Generator (RFC 5545)
     ========================================================================= */
  function escapeIcsText(str) {
    return String(str || "")
      .replace(/\\/g, "\\\\")
      .replace(/\r?\n/g, "\\n")
      .replace(/;/g, "\\;")
      .replace(/,/g, "\\,");
  }

  function formatUtcIcsDate(date) {
    const p = (n) => String(n).padStart(2, "0");
    return (
      date.getUTCFullYear() +
      p(date.getUTCMonth() + 1) +
      p(date.getUTCDate()) +
      "T" +
      p(date.getUTCHours()) +
      p(date.getUTCMinutes()) +
      p(date.getUTCSeconds()) +
      "Z"
    );
  }

  function formatAllDayIcsDate(date) {
    const p = (n) => String(n).padStart(2, "0");
    return (
      date.getFullYear() + p(date.getMonth() + 1) + p(date.getDate())
    );
  }

  function buildIcsFile() {
    const { event } = CONFIG;
    const cal = event.calendar || {};
    const startDate = new Date(event.isoStart);
    const endDate = event.isoEnd
      ? new Date(event.isoEnd)
      : new Date(startDate.getTime() + 6 * 3600 * 1000);

    const nowStamp = formatUtcIcsDate(new Date());
    const uid = `save-the-date-${startDate.getTime()}@${window.location.hostname || "wedding.local"}`;

    const lines = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//Save the Date//Ocean Edition//EN",
      "CALSCALE:GREGORIAN",
      "METHOD:PUBLISH",
      "BEGIN:VEVENT",
      `UID:${uid}`,
      `DTSTAMP:${nowStamp}`,
    ];

    if (cal.allDay) {
      const nextDay = new Date(startDate);
      nextDay.setDate(nextDay.getDate() + 1);
      lines.push(`DTSTART;VALUE=DATE:${formatAllDayIcsDate(startDate)}`);
      lines.push(`DTEND;VALUE=DATE:${formatAllDayIcsDate(nextDay)}`);
    } else {
      lines.push(`DTSTART:${formatUtcIcsDate(startDate)}`);
      lines.push(`DTEND:${formatUtcIcsDate(endDate)}`);
    }

    lines.push(`SUMMARY:${escapeIcsText(cal.title || "Wedding — Save the Date")}`);
    lines.push(`LOCATION:${escapeIcsText(cal.location || event.locationTitle)}`);
    lines.push(`DESCRIPTION:${escapeIcsText(cal.description || event.formalNote)}`);
    lines.push("STATUS:CONFIRMED");
    lines.push("END:VEVENT");
    lines.push("END:VCALENDAR");

    return lines.join("\r\n") + "\r\n";
  }

  function initCalendarButton() {
    const btn = document.getElementById("download-ics-btn");
    const feedback = document.getElementById("calendar-feedback");
    if (!btn) return;

    btn.addEventListener("click", () => {
      const icsContent = buildIcsFile();
      const filename =
        (CONFIG.event.calendar && CONFIG.event.calendar.filename) ||
        "save-the-date.ics";

      const blob = new Blob([icsContent], {
        type: "text/calendar;charset=utf-8",
      });
      const url = URL.createObjectURL(blob);

      const link = document.createElement("a");
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      setTimeout(() => URL.revokeObjectURL(url), 4000);

      if (feedback) {
        feedback.textContent = "Calendar invite downloaded — open it to save the date.";
      }
    });
  }

  /* =========================================================================
     5. Guest Email & Mailing Address Form
     Supports Web3Forms, Google Sheets Apps Script, Custom JSON, and Demo mode
     ========================================================================= */
  function initGuestForm() {
    const form = document.getElementById("guest-form");
    const submitBtn = document.getElementById("submit-btn");
    const statusEl = document.getElementById("form-status");
    const successEl = document.getElementById("form-success");
    const successDetailEl = document.getElementById("form-success-detail");
    const resetBtn = document.getElementById("form-reset-btn");

    if (!form) return;

    const setStatus = (msg, isError) => {
      if (!statusEl) return;
      statusEl.textContent = msg;
      statusEl.classList.toggle("is-error", Boolean(isError));
    };

    const setLoading = (loading) => {
      if (!submitBtn) return;
      submitBtn.disabled = loading;
      submitBtn.classList.toggle("is-loading", loading);
    };

    // Clear invalid ring as user types
    form.addEventListener("input", (e) => {
      if (e.target && e.target.classList) {
        e.target.classList.remove("is-invalid");
      }
    });

    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      setStatus("", false);

      const data = new FormData(form);
      // Silently ignore spam bots filling the hidden honeypot
      if (String(data.get("botcheck") || "").trim() !== "") {
        form.hidden = true;
        if (successEl) successEl.hidden = false;
        return;
      }

      // Validate required fields cleanly
      const requiredFields = form.querySelectorAll("[required]");
      let firstInvalid = null;
      requiredFields.forEach((field) => {
        const val = field.value.trim();
        const emailInvalid =
          field.type === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val);
        if (!val || emailInvalid) {
          field.classList.add("is-invalid");
          if (!firstInvalid) firstInvalid = field;
        } else {
          field.classList.remove("is-invalid");
        }
      });

      if (firstInvalid) {
        setStatus("Please fill in all required fields with a valid email address.", true);
        firstInvalid.focus();
        return;
      }

      const payload = {
        submittedAt: new Date().toISOString(),
        name: String(data.get("name") || "").trim(),
        email: String(data.get("email") || "").trim(),
        street: String(data.get("street") || "").trim(),
        apt: String(data.get("apt") || "").trim(),
        city: String(data.get("city") || "").trim(),
        state: String(data.get("state") || "").trim(),
        postal: String(data.get("postal") || "").trim(),
        country: String(data.get("country") || "").trim(),
        note: String(data.get("note") || "").trim(),
      };

      const fullAddress = [
        payload.street,
        payload.apt,
        `${payload.city}, ${payload.state} ${payload.postal}`,
        payload.country,
      ]
        .filter(Boolean)
        .join(", ");

      payload.fullAddress = fullAddress;

      setLoading(true);
      try {
        const formCfg = CONFIG.form || { provider: "demo" };
        await submitGuestPayload(formCfg, payload);

        form.hidden = true;
        if (successEl) {
          successEl.hidden = false;
          if (successDetailEl) {
            if (formCfg.provider === "demo") {
              successDetailEl.textContent =
                "Preview mode: your details were validated locally. Connect Web3Forms or Google Sheets Apps Script in config.js when you are ready to collect live responses.";
            } else {
              successDetailEl.textContent = `Thank you, ${payload.name}. We’ve recorded your mailing address and will send your formal invitation soon.`;
            }
          }
        }
      } catch (err) {
        setStatus(
          err && err.message
            ? err.message
            : "We couldn’t save your details right now. Please try again in a moment.",
          true
        );
      } finally {
        setLoading(false);
      }
    });

    if (resetBtn) {
      resetBtn.addEventListener("click", () => {
        form.reset();
        form.hidden = false;
        if (successEl) successEl.hidden = true;
        setStatus("", false);
      });
    }
  }

  async function submitGuestPayload(formCfg, payload) {
    const provider = (formCfg.provider || "demo").toLowerCase();

    if (provider === "demo") {
      // Simulate brief network latency for previewing the UI state
      await new Promise((resolve) => setTimeout(resolve, 450));
      return;
    }

    if (provider === "web3forms") {
      if (!formCfg.web3formsAccessKey) {
        throw new Error("Web3Forms access key is missing in config.js.");
      }
      const res = await fetch("https://api.web3forms.com/submit", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({
          access_key: formCfg.web3formsAccessKey,
          subject: formCfg.subject || "Save the Date — Guest Address",
          from_name: payload.name,
          replyto: payload.email,
          ...payload,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.message || "Web3Forms rejected the submission.");
      }
      return;
    }

    if (provider === "google-sheets") {
      if (!formCfg.googleSheetsUrl) {
        throw new Error("Google Sheets Apps Script URL is missing in config.js.");
      }
      // Using text/plain avoids CORS preflight issues with Google Apps Script Web Apps
      const res = await fetch(formCfg.googleSheetsUrl, {
        method: "POST",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        throw new Error("Unable to reach the Google Sheets endpoint.");
      }
      return;
    }

    if (provider === "custom") {
      if (!formCfg.customEndpointUrl) {
        throw new Error("Custom endpoint URL is missing in config.js.");
      }
      const res = await fetch(formCfg.customEndpointUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        throw new Error("Unable to submit details to the configured endpoint.");
      }
      return;
    }

    throw new Error(`Unsupported form provider "${provider}" in config.js.`);
  }

  /* =========================================================================
     6. Painterly 2D Sleeping Tabby Cat (Perched on Left Wedding Divider)
     Canvas-rendered so Force Dark Mode can never invert her fur or pink nose!
     ========================================================================= */
  function initSleepingCat() {
    const canvas = document.getElementById("sleeping-cat-canvas");
    if (!canvas) return;
    const ctx = canvas.getContext("2d", { alpha: true });
    if (!ctx) return;

    // 2x HiDPI crisp drawing in logical 84 x 52 space (divider sits at y = 40.5)
    ctx.save();
    ctx.scale(2, 2);
    ctx.clearRect(0, 0, 84, 52);

    const lineY = 40.5;

    // 1. Striped fluffy tail curling softly down over the divider line!
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(15, lineY - 5);
    ctx.bezierCurveTo(6, lineY - 3, 5, lineY + 8, 18, lineY + 9);
    ctx.quadraticCurveTo(26, lineY + 9, 28, lineY + 4.5);
    ctx.lineCap = "round";
    ctx.strokeStyle = "#5a4e42";
    ctx.lineWidth = 5.4;
    ctx.stroke();

    // Soft warm tawny highlight & dark tabby tail rings
    ctx.strokeStyle = "#8a7864";
    ctx.lineWidth = 2.6;
    ctx.stroke();

    ctx.strokeStyle = "#2f2822";
    ctx.lineWidth = 1.6;
    for (const [tx, ty, ang] of [
      [10.2, lineY + 1.5, 0.4],
      [11.8, lineY + 6.4, -0.5],
      [18.0, lineY + 8.9, -1.4],
      [24.2, lineY + 7.4, -2.0],
    ]) {
      ctx.save();
      ctx.translate(tx, ty);
      ctx.rotate(ang);
      ctx.beginPath();
      ctx.moveTo(-2.3, 0);
      ctx.lineTo(2.3, 0);
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();

    // 2. Soft subtle resting shadow directly on the divider line
    const sh = ctx.createRadialGradient(42, lineY + 0.5, 4, 42, lineY + 0.5, 30);
    sh.addColorStop(0, "rgba(4, 10, 14, 0.55)");
    sh.addColorStop(1, "rgba(4, 10, 14, 0)");
    ctx.fillStyle = sh;
    ctx.beginPath();
    ctx.ellipse(42, lineY + 0.5, 30, 3.2, 0, 0, Math.PI * 2);
    ctx.fill();

    // 3. Curled-up cozy tabby/torbie sleeping body (warm grey-brown + golden tan patches!)
    const traceBody = () => {
      ctx.beginPath();
      ctx.moveTo(13, lineY - 1);
      ctx.bezierCurveTo(10, lineY - 17, 22, lineY - 26, 38, lineY - 24);
      ctx.bezierCurveTo(50, lineY - 23, 58, lineY - 16, 61, lineY - 4);
      ctx.quadraticCurveTo(58, lineY + 1, 46, lineY + 1);
      ctx.lineTo(20, lineY + 1);
      ctx.quadraticCurveTo(14, lineY + 1, 13, lineY - 1);
      ctx.closePath();
    };

    const bodyGrad = ctx.createLinearGradient(14, lineY - 26, 56, lineY + 2);
    bodyGrad.addColorStop(0, "#8f7d68");
    bodyGrad.addColorStop(0.42, "#736555");
    bodyGrad.addColorStop(0.78, "#584d41");
    bodyGrad.addColorStop(1, "#3f372f");
    traceBody();
    ctx.fillStyle = bodyGrad;
    ctx.fill();

    // Clip inside body for her signature warm torbie tan patches, dark mackerel stripes & cream belly fluff!
    ctx.save();
    traceBody();
    ctx.clip();

    // Warm golden-ginger/tan mottled torbie patch across the curled back
    const tanPatch = ctx.createRadialGradient(34, lineY - 15, 2, 34, lineY - 15, 16);
    tanPatch.addColorStop(0, "rgba(182, 148, 102, 0.68)");
    tanPatch.addColorStop(0.65, "rgba(154, 124, 86, 0.34)");
    tanPatch.addColorStop(1, "rgba(120, 100, 74, 0)");
    ctx.fillStyle = tanPatch;
    ctx.beginPath();
    ctx.ellipse(34, lineY - 15, 16, 11, -0.15, 0, Math.PI * 2);
    ctx.fill();

    // Soft creamy-white chest/belly fluff tucked near her chin
    const belly = ctx.createRadialGradient(47, lineY - 3, 1, 47, lineY - 3, 11);
    belly.addColorStop(0, "rgba(232, 222, 204, 0.82)");
    belly.addColorStop(0.65, "rgba(202, 190, 170, 0.38)");
    belly.addColorStop(1, "rgba(140, 126, 108, 0)");
    ctx.fillStyle = belly;
    ctx.beginPath();
    ctx.ellipse(47, lineY - 3, 11, 7, 0, 0, Math.PI * 2);
    ctx.fill();

    // Mackerel tabby dark espresso stripes curving naturally over her back
    ctx.strokeStyle = "rgba(42, 35, 29, 0.72)";
    ctx.lineCap = "round";
    for (const [sx, w, c1y, c2y] of [
      [21, 2.2, lineY - 22, lineY - 7],
      [27, 2.4, lineY - 25, lineY - 9],
      [34, 2.3, lineY - 25, lineY - 11],
      [41, 2.1, lineY - 24, lineY - 11],
      [47, 1.9, lineY - 21, lineY - 11],
    ]) {
      ctx.lineWidth = w;
      ctx.beginPath();
      ctx.moveTo(sx, c1y);
      ctx.quadraticCurveTo(sx - 3.2, (c1y + c2y) * 0.5, sx - 0.8, c2y);
      ctx.stroke();
    }
    ctx.restore();

    // 4. Cute tucked striped front paws resting right on the divider line under her chin
    for (const [px, py, rx, ry] of [
      [49, lineY - 1.5, 6.2, 3.2],
      [57, lineY - 1.2, 5.8, 3.0],
    ]) {
      ctx.fillStyle = "#8a7c6b";
      ctx.beginPath();
      ctx.ellipse(px, py, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "rgba(44, 37, 31, 0.65)";
      ctx.lineWidth = 1.0;
      ctx.beginPath();
      ctx.moveTo(px - 2.2, py - 2.2);
      ctx.lineTo(px - 2.2, py + 1.8);
      ctx.moveTo(px + 1.2, py - 2.2);
      ctx.lineTo(px + 1.2, py + 1.8);
      ctx.stroke();
    }

    // 5. Rounded sleeping tabby head tucked cozily onto her front paws
    const hx = 61;
    const hy = lineY - 11.5;

    const drawEar = (ex, ey, tipX, tipY, bx, by) => {
      ctx.fillStyle = "#6c5f51";
      ctx.beginPath();
      ctx.moveTo(ex, ey);
      ctx.quadraticCurveTo((ex + tipX) * 0.5 - 1, (ey + tipY) * 0.5, tipX, tipY);
      ctx.quadraticCurveTo((bx + tipX) * 0.5 + 1, (by + tipY) * 0.5, bx, by);
      ctx.closePath();
      ctx.fill();

      // Soft dusty-pink inner ear
      ctx.fillStyle = "#c4948c";
      ctx.beginPath();
      ctx.moveTo(ex + (bx - ex) * 0.22, ey + (by - ey) * 0.22);
      ctx.lineTo(tipX + (ex + bx - 2 * tipX) * 0.18, tipY + (ey + by - 2 * tipY) * 0.22);
      ctx.lineTo(bx - (bx - ex) * 0.22, by - (by - ey) * 0.22);
      ctx.closePath();
      ctx.fill();
    };
    drawEar(hx - 10, hy - 6, hx - 12.5, hy - 16.5, hx - 2.5, hy - 10);
    drawEar(hx + 2, hy - 10, hx + 9.5, hy - 16.2, hx + 10.5, hy - 5.5);

    const headGrad = ctx.createRadialGradient(hx - 2, hy - 3, 2, hx, hy, 13.5);
    headGrad.addColorStop(0, "#91826f");
    headGrad.addColorStop(0.65, "#6e6152");
    headGrad.addColorStop(1, "#4a4036");
    ctx.fillStyle = headGrad;
    ctx.beginPath();
    ctx.ellipse(hx, hy, 12.2, 10.2, 0.12, 0, Math.PI * 2);
    ctx.fill();

    // Pale creamy muzzle & chin fluff
    ctx.fillStyle = "rgba(226, 215, 198, 0.78)";
    ctx.beginPath();
    ctx.ellipse(hx + 2.2, hy + 4.8, 5.2, 3.6, 0.08, 0, Math.PI * 2);
    ctx.fill();

    // Signature tabby forehead "M" & cheek stripes
    ctx.strokeStyle = "rgba(38, 32, 27, 0.82)";
    ctx.lineWidth = 1.15;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(hx - 3.2, hy - 8.2);
    ctx.lineTo(hx - 2.2, hy - 3.6);
    ctx.moveTo(hx + 0.2, hy - 8.6);
    ctx.lineTo(hx + 0.5, hy - 3.4);
    ctx.moveTo(hx + 3.4, hy - 8.0);
    ctx.lineTo(hx + 2.8, hy - 3.4);
    ctx.moveTo(hx - 10.2, hy + 0.4);
    ctx.lineTo(hx - 6.2, hy + 1.0);
    ctx.moveTo(hx - 9.8, hy + 3.2);
    ctx.lineTo(hx - 6.0, hy + 3.4);
    ctx.stroke();

    // Peaceful happy closed sleeping eyes
    ctx.strokeStyle = "#261f1a";
    ctx.lineWidth = 1.35;
    ctx.beginPath();
    ctx.arc(hx - 2.8, hy - 0.2, 2.7, 0.12 * Math.PI, 0.88 * Math.PI);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(hx + 4.8, hy + 0.4, 2.7, 0.12 * Math.PI, 0.88 * Math.PI);
    ctx.stroke();

    // Adorable rosy-pink nose
    ctx.fillStyle = "#dfa092";
    ctx.beginPath();
    ctx.moveTo(hx + 0.2, hy + 3.0);
    ctx.lineTo(hx + 3.2, hy + 3.0);
    ctx.lineTo(hx + 1.7, hy + 4.8);
    ctx.closePath();
    ctx.fill();

    // Delicate pale whiskers curving softly off both cheeks
    ctx.strokeStyle = "rgba(240, 235, 224, 0.72)";
    ctx.lineWidth = 0.65;
    ctx.beginPath();
    ctx.moveTo(hx - 3.2, hy + 4.4);
    ctx.quadraticCurveTo(hx - 10, hy + 3.2, hx - 16, hy + 4.6);
    ctx.moveTo(hx - 3.2, hy + 5.6);
    ctx.quadraticCurveTo(hx - 10, hy + 6.0, hx - 15.5, hy + 7.6);
    ctx.moveTo(hx + 6.4, hy + 4.8);
    ctx.quadraticCurveTo(hx + 13, hy + 3.8, hx + 18.5, hy + 5.4);
    ctx.moveTo(hx + 6.2, hy + 6.0);
    ctx.quadraticCurveTo(hx + 12.5, hy + 6.6, hx + 17.5, hy + 8.4);
    ctx.stroke();

    ctx.restore();

    // Wire click/tap on the sleeping cat to play ./meow.mp3 + happy purr-wiggle!
    const catBtn = document.getElementById("sleeping-cat-btn");
    if (catBtn) {
      const meowAudio = new Audio("./meow.mp3");
      meowAudio.preload = "auto";
      meowAudio.volume = 0.85;
      let clearTimer = null;

      catBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        try {
          meowAudio.currentTime = 0;
          const p = meowAudio.play();
          if (p && typeof p.catch === "function") p.catch(() => {});
        } catch (_err) {}

        // Restart wiggle + floating "meow~" animation cleanly on every tap
        catBtn.classList.remove("is-meowing");
        void catBtn.offsetWidth;
        catBtn.classList.add("is-meowing");
        if (clearTimer) clearTimeout(clearTimer);
        clearTimer = setTimeout(() => {
          catBtn.classList.remove("is-meowing");
        }, 1200);
      });
    }
  }

  /* =========================================================================
     Initialize on DOM ready
     ========================================================================= */
  function init() {
    hydrateContent();
    initScrollUI();
    initCountdown();
    initCalendarButton();
    initGuestForm();
    initSleepingCat();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
