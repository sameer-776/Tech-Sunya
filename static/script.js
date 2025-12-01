document.addEventListener("DOMContentLoaded", () => {
  gsap.registerPlugin(ScrollTrigger);

  /* =====================
       0. LOAD DYNAMIC DATA (SAFE RENDER FIX)
    ====================== */
  async function loadDynamicContent() {
    try {
      const response = await fetch("/api/data");
      const data = await response.json();

      // 1. Update Stats
      if (data.stats) {
        document.querySelectorAll(".counter").forEach((el, index) => {
          if (index === 0) el.innerText = data.stats.launch;
          if (index === 1) el.setAttribute("data-target", data.stats.uptime);
          if (index === 2) el.setAttribute("data-target", data.stats.modules);
          if (index === 3) el.setAttribute("data-target", data.stats.devs);
        });
      }

      // 2. Update Projects (SAFE RENDER)
      const projectContainer = document.getElementById("cards-container");
      if (projectContainer && data.projects && data.projects.length > 0) {
        // Build HTML in memory first to prevent partial/empty renders on error
        const newHtml = data.projects
          .map((p) => {
            // Safety: ensure stack is array
            const stack = Array.isArray(p.stack) ? p.stack : [];

            return `
            <div class="card reveal-on-scroll hover-trigger">
              <div class="card-content">
                <div class="card-top">
                  <span class="card-tag">${p.tag || "Project"}</span>
                  <i class="ri-arrow-right-up-line arrow-icon"></i>
                </div>
                <h3>${p.title || "Untitled"}</h3>
                <p>${p.desc || ""}</p>
                <div class="tech-stack">
                  ${stack
                    .map((s) => `<span class="tech-badge">${s}</span>`)
                    .join("")}
                </div>
              </div>
            </div>`;
          })
          .join("");

        // Only swap if we actually generated content
        if (newHtml.trim().length > 0) {
          projectContainer.innerHTML = newHtml;
          // Re-bind hover effects to new cards
          bindCardEffects();
          // Re-trigger GSAP reveal animations for new elements
          document.querySelectorAll(".card.reveal-on-scroll").forEach((el) => {
            gsap.set(el, { opacity: 1, y: 0 }); // Reset for immediate visibility or re-animate
          });
        }
      }
    } catch (e) {
      console.log("Running in static mode or fetch failed:", e);
      // Hardcoded HTML remains if fetch fails
    }
  }
  loadDynamicContent();

  /* =====================
       REMAINDER OF SCRIPT (Mobile Menu, Particles, etc.)
       (Keep the rest of your existing script.js below this line)
    ====================== */

  // ... Paste the rest of your original script.js here ...
  // (Mobile Menu, Smooth Scroll, Neural Background, Tilt, etc.)

  /* =====================
       1. MOBILE MENU
    ====================== */
  const mobileToggle = document.querySelector(".mobile-toggle");
  // ... (existing code)
  const mobileOverlay = document.querySelector(".mobile-menu-overlay");
  const closeMenu = document.querySelector(".close-menu");
  const mobileLinks = document.querySelectorAll(".mobile-link");

  const toggleMenu = () => {
    const isActive = mobileOverlay.classList.toggle("active");
    document.body.style.overflow = isActive ? "hidden" : "auto";
  };

  if (mobileToggle && closeMenu) {
    mobileToggle.addEventListener("click", toggleMenu);
    closeMenu.addEventListener("click", toggleMenu);

    mobileLinks.forEach((link) => {
      link.addEventListener("click", (e) => {
        e.preventDefault();
        const targetId = link.getAttribute("href");
        const targetElem = document.querySelector(targetId);
        toggleMenu();
        if (targetElem) {
          setTimeout(() => {
            const offset =
              document.querySelector(".navbar")?.offsetHeight || 70;
            const top =
              targetElem.getBoundingClientRect().top + window.scrollY - offset;
            window.scrollTo({ top, behavior: "smooth" });
          }, 260);
        }
      });
    });
  }

  /* =====================
       2. SMOOTH ANCHOR SCROLL
    ====================== */
  document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
    if (anchor.classList.contains("mobile-link")) return;
    anchor.addEventListener("click", (e) => {
      const targetId = anchor.getAttribute("href");
      if (!targetId || targetId === "#") return;
      const targetElem = document.querySelector(targetId);
      if (!targetElem) return;
      e.preventDefault();
      const offset = document.querySelector(".navbar")?.offsetHeight || 70;
      const top =
        targetElem.getBoundingClientRect().top + window.scrollY - offset;
      window.scrollTo({ top, behavior: "smooth" });
    });
  });

  /* =====================
       3. NEURAL BACKGROUND
    ====================== */
  const canvas = document.getElementById("bg-canvas");
  if (canvas) {
    const ctx = canvas.getContext("2d");
    let width,
      height,
      particles = [];
    const isMobile = window.innerWidth < 768;

    const config = {
      particleCount: isMobile ? 35 : 80,
      connectionDistance: isMobile ? 110 : 140,
      mouseDistance: isMobile ? 0 : 230,
      particleSpeed: 0.4,
      color: "rgba(255, 255, 255, 0.12)",
    };

    function resizeCanvas() {
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    }

    class Particle {
      constructor() {
        this.x = Math.random() * width;
        this.y = Math.random() * height;
        this.vx = (Math.random() - 0.5) * config.particleSpeed;
        this.vy = (Math.random() - 0.5) * config.particleSpeed;
        this.size = Math.random() * 1.6 + 0.6;
      }
      update() {
        this.x += this.vx;
        this.y += this.vy;
        if (this.x < 0 || this.x > width) this.vx *= -1;
        if (this.y < 0 || this.y > height) this.vy *= -1;
      }
      draw() {
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
        ctx.fillStyle = config.color;
        ctx.fill();
      }
    }

    function initParticles() {
      particles = [];
      for (let i = 0; i < config.particleCount; i++)
        particles.push(new Particle());
    }

    const mouse = { x: null, y: null };
    if (!isMobile) {
      window.addEventListener("mousemove", (e) => {
        mouse.x = e.clientX;
        mouse.y = e.clientY;
      });
    }

    function animateBackground() {
      ctx.clearRect(0, 0, width, height);
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        p.update();
        p.draw();
        for (let j = i + 1; j < particles.length; j++) {
          const p2 = particles[j];
          const dx = p.x - p2.x;
          const dy = p.y - p2.y;
          const dist = dx * dx + dy * dy;
          if (dist < config.connectionDistance * config.connectionDistance) {
            ctx.beginPath();
            ctx.strokeStyle = `rgba(255, 255, 255, ${
              1 - Math.sqrt(dist) / config.connectionDistance
            })`;
            ctx.lineWidth = 0.45;
            ctx.moveTo(p.x, p.y);
            ctx.lineTo(p2.x, p2.y);
            ctx.stroke();
          }
        }
        if (!isMobile && mouse.x !== null) {
          const dx = p.x - mouse.x;
          const dy = p.y - mouse.y;
          const dist = Math.sqrt(dx * dx + dy * dy);
          if (dist < config.mouseDistance) {
            ctx.beginPath();
            ctx.strokeStyle = `rgba(255, 106, 42, ${
              1 - dist / config.mouseDistance
            })`;
            ctx.lineWidth = 0.8;
            ctx.moveTo(p.x, p.y);
            ctx.lineTo(mouse.x, mouse.y);
            ctx.stroke();
          }
        }
      }
      requestAnimationFrame(animateBackground);
    }

    window.addEventListener("resize", () => {
      resizeCanvas();
      initParticles();
    });
    resizeCanvas();
    initParticles();
    animateBackground();
  }

  /* =====================
       4. CARD TILT (REUSABLE FUNCTION)
    ====================== */
  function bindCardEffects() {
    document.querySelectorAll(".card").forEach((card) => {
      let ticking = false;
      card.addEventListener("mousemove", (e) => {
        if (ticking) return;
        ticking = true;
        window.requestAnimationFrame(() => {
          const rect = card.getBoundingClientRect();
          const x = e.clientX - rect.left;
          const y = e.clientY - rect.top;
          const centerX = rect.width / 2;
          const centerY = rect.height / 2;
          const rotateX = ((y - centerY) / centerY) * -8;
          const rotateY = ((x - centerX) / centerX) * 8;
          card.style.setProperty("--card-x", `${x}px`);
          card.style.setProperty("--card-y", `${y}px`);
          gsap.to(card, {
            rotationX: rotateX,
            rotationY: rotateY,
            transformPerspective: 900,
            scale: 1.02,
            duration: 0.12,
            ease: "power1.out",
          });
          ticking = false;
        });
      });
      card.addEventListener("mouseleave", () => {
        gsap.to(card, {
          rotationX: 0,
          rotationY: 0,
          scale: 1,
          duration: 0.5,
          ease: "elastic.out(1, 0.5)",
        });
      });
    });
  }
  bindCardEffects();

  /* =====================
       5. SERVICE SPOTLIGHT
    ====================== */
  document.querySelectorAll(".service-card").forEach((card) => {
    card.addEventListener("mousemove", (e) => {
      const rect = card.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      card.style.setProperty("--spot-x", `${x}px`);
      card.style.setProperty("--spot-y", `${y}px`);
    });
  });

  /* =====================
       6. SCRAMBLE TEXT
    ====================== */
  const letters = "ABCDEFGHIJKLMNOPQRSTUVWXYZ1234567890";
  document.querySelectorAll(".scramble-text").forEach((element) => {
    element.addEventListener("mouseover", (event) => {
      let iteration = 0;
      const originalText = event.target.dataset.value;
      clearInterval(event.target._interval);
      event.target._interval = setInterval(() => {
        event.target.innerText = originalText
          .split("")
          .map((letter, index) => {
            if (index < iteration) return originalText[index];
            return letters[Math.floor(Math.random() * 26)];
          })
          .join("");
        if (iteration >= originalText.length)
          clearInterval(event.target._interval);
        iteration += 1 / 3;
      }, 30);
    });
  });

  /* =====================
       7. MAGNETIC BUTTONS
    ====================== */
  document.querySelectorAll(".magnetic").forEach((btn) => {
    btn.addEventListener("mousemove", (e) => {
      const rect = btn.getBoundingClientRect();
      const x = e.clientX - rect.left - rect.width / 2;
      const y = e.clientY - rect.top - rect.height / 2;
      gsap.to(btn, {
        x: x * 0.3,
        y: y * 0.3,
        duration: 0.25,
        ease: "power2.out",
      });
    });
    btn.addEventListener("mouseleave", () => {
      gsap.to(btn, { x: 0, y: 0, duration: 0.5, ease: "elastic.out(1, 0.3)" });
    });
  });

  /* =====================
       8. TECH SCANNER
    ====================== */
  document.querySelectorAll(".tech-category").forEach((card) => {
    const scanner = card.querySelector(".scanner-line");
    if (scanner) {
      gsap.to(scanner, {
        top: "180%",
        duration: 2,
        ease: "power2.inOut",
        scrollTrigger: { trigger: card, start: "top 75%", once: true },
      });
    }
  });

  /* =====================
       9. PROCESS LINE FILL
    ====================== */
  document.querySelectorAll(".step").forEach((step) => {
    const nextLine = step.nextElementSibling;
    if (nextLine && nextLine.classList.contains("step-line")) {
      ScrollTrigger.create({
        trigger: step,
        start: "top 65%",
        onEnter: () => nextLine.classList.add("filled"),
      });
    }
  });

  /* =====================
       10. TACTICAL CURSOR
    ====================== */
  const cursorDot = document.querySelector(".cursor-dot");
  const cursorOutline = document.querySelector(".cursor-outline");
  const cursorRipple = document.querySelector(".cursor-ripple");
  const isDesktop = window.innerWidth >= 769;

  if (isDesktop && cursorOutline) {
    document.body.classList.add("custom-cursor-active");
    gsap.set(cursorDot, { opacity: 1 });
    gsap.set(cursorOutline, { opacity: 1, xPercent: -50, yPercent: -50 });

    let rotateTween = gsap.to(cursorOutline, {
      rotation: 360,
      duration: 10,
      repeat: -1,
      ease: "linear",
    });
    let mouseX = 0,
      mouseY = 0,
      isHovering = false;

    window.addEventListener("mousemove", (e) => {
      mouseX = e.clientX;
      mouseY = e.clientY;
      gsap.to(cursorDot, { x: mouseX, y: mouseY, duration: 0.1 });
      if (!isHovering)
        gsap.to(cursorOutline, {
          x: mouseX,
          y: mouseY,
          duration: 0.15,
          ease: "power2.out",
          overwrite: "auto",
        });
    });

    // SCROLL RESET
    window.addEventListener(
      "scroll",
      () => {
        if (isHovering) {
          isHovering = false;
          cursorOutline.classList.remove("hovered");
          gsap.to(cursorOutline, {
            width: 30,
            height: 30,
            borderRadius: "0px",
            rotation: 0,
            opacity: 1,
            duration: 0.2,
            onComplete: () => {
              gsap.killTweensOf(cursorOutline);
              rotateTween = gsap.to(cursorOutline, {
                rotation: 360,
                duration: 10,
                repeat: -1,
                ease: "linear",
              });
            },
          });
          gsap.set(cursorDot, { x: mouseX, y: mouseY });
          gsap.set(cursorOutline, { x: mouseX, y: mouseY });
        }
      },
      { passive: true }
    );

    const interactables = document.querySelectorAll(
      "a, button, .hover-trigger, input, textarea, .card, .radio-card"
    );
    interactables.forEach((el) => {
      el.addEventListener("mouseenter", () => {
        isHovering = true;
        cursorOutline.classList.add("hovered");
        gsap.killTweensOf(cursorOutline);
        const rect = el.getBoundingClientRect();
        const style = window.getComputedStyle(el);
        gsap.to(cursorOutline, {
          x: rect.left + rect.width / 2,
          y: rect.top + rect.height / 2,
          width: rect.width + 12,
          height: rect.height + 12,
          rotation: 0,
          borderRadius: style.borderRadius || "0px",
          duration: 0.2,
          ease: "back.out(1.2)",
        });
        gsap.to(cursorDot, { opacity: 0, duration: 0.1 });
      });
      el.addEventListener("mouseleave", () => {
        isHovering = false;
        cursorOutline.classList.remove("hovered");
        gsap.to(cursorOutline, {
          width: 30,
          height: 30,
          borderRadius: "0px",
          rotation: 0,
          opacity: 1,
          duration: 0.2,
          onComplete: () => {
            if (!isHovering) {
              gsap.killTweensOf(cursorOutline);
              rotateTween = gsap.to(cursorOutline, {
                rotation: 360,
                duration: 10,
                repeat: -1,
                ease: "linear",
              });
            }
          },
        });
        gsap.to(cursorDot, { opacity: 1, duration: 0.1 });
        gsap.to(cursorOutline, {
          x: mouseX,
          y: mouseY,
          duration: 0.2,
          overwrite: "auto",
        });
      });
    });
    window.addEventListener("mousedown", (e) => {
      cursorRipple.style.left = e.clientX + "px";
      cursorRipple.style.top = e.clientY + "px";
      cursorRipple.classList.remove("active");
      void cursorRipple.offsetWidth;
      cursorRipple.classList.add("active");
    });
  }

  /* =====================
       11. REVEALS & HERO ANIMATIONS
    ====================== */
  gsap.to(".fade-in-up", {
    y: 0,
    opacity: 1,
    duration: 1,
    stagger: 0.18,
    ease: "power3.out",
  });
  document.querySelectorAll(".reveal-on-scroll").forEach((el) => {
    gsap.to(el, {
      scrollTrigger: { trigger: el, start: "top 85%" },
      y: 0,
      opacity: 1,
      duration: 0.9,
      ease: "power3.out",
    });
  });

  if (document.querySelector(".typewriter-text")) {
    new Typewriter(".typewriter-text", {
      strings: ["ENTERPRISE SOLUTIONS.", "AI SYSTEMS.", "SCALABLE APPS."],
      autoStart: true,
      loop: true,
      delay: 70,
      deleteSpeed: 45,
      pauseFor: 1900,
    });
  }

  /* =====================
       12. STATS & SCROLL BAR
    ====================== */
  let statsAnimated = false;
  ScrollTrigger.create({
    trigger: ".stats-strip",
    start: "top 75%",
    once: true,
    onEnter: () => {
      if (statsAnimated) return;
      document.querySelectorAll(".counter").forEach((counter) => {
        const target = counter.getAttribute("data-target") || 0;
        if (!isNaN(target)) {
          gsap.to(counter, {
            innerText: target,
            duration: 2,
            snap: { innerText: 1 },
            ease: "power2.out",
          });
        }
      });
      statsAnimated = true;
    },
  });

  const navbar = document.querySelector(".navbar");
  const scrollProgress = document.querySelector(".scroll-progress");
  let scrollTicking = false;
  window.addEventListener("scroll", () => {
    if (!scrollTicking) {
      window.requestAnimationFrame(() => {
        const scrollTop = window.scrollY;
        if (navbar) {
          scrollTop > 50
            ? navbar.classList.add("scrolled")
            : navbar.classList.remove("scrolled");
        }
        if (scrollProgress) {
          const docHeight =
            document.documentElement.scrollHeight - window.innerHeight;
          scrollProgress.style.width = `${
            docHeight > 0 ? (scrollTop / docHeight) * 100 : 0
          }%`;
        }
        scrollTicking = false;
      });
      scrollTicking = true;
    }
  });

  /* =====================
       13. MULTI-STEP FORM
    ====================== */
  const steps = document.querySelectorAll(".form-step");
  const progressFill = document.getElementById("progress-fill");
  const stepLabels = document.querySelectorAll(".step-label");
  const nextBtn = document.getElementById("nextBtn");
  const prevBtn = document.getElementById("prevBtn");
  const submitBtn = document.getElementById("submitBtn");
  const dynamicGroups = document.querySelectorAll(".dynamic-group");
  let currentStep = 0;

  function updateDynamicFields() {
    const checkedRadio = document.querySelector(
      'input[name="service_type"]:checked'
    );
    if (!checkedRadio) return;
    const selectedService = checkedRadio.value;
    dynamicGroups.forEach((group) => {
      if (group.dataset.for === selectedService) {
        group.style.display = "block";
        group
          .querySelectorAll("input, select")
          .forEach((i) => (i.disabled = false));
      } else {
        group.style.display = "none";
        group
          .querySelectorAll("input, select")
          .forEach((i) => (i.disabled = true));
      }
    });
  }

  function updateFormState() {
    steps.forEach((step, index) => {
      if (index === currentStep) step.classList.add("active");
      else step.classList.remove("active");
    });
    const progress = ((currentStep + 1) / steps.length) * 100;
    if (progressFill) progressFill.style.width = `${progress}%`;
    stepLabels.forEach((label, index) => {
      if (index <= currentStep) {
        label.classList.add("active");
        label.style.color = "var(--orange)";
      } else {
        label.classList.remove("active");
        label.style.color = "#666";
      }
    });
    if (prevBtn)
      prevBtn.style.visibility = currentStep === 0 ? "hidden" : "visible";
    if (currentStep === steps.length - 1) {
      if (nextBtn) nextBtn.style.display = "none";
      if (submitBtn) submitBtn.style.display = "inline-flex";
    } else {
      if (nextBtn) nextBtn.style.display = "inline-flex";
      if (submitBtn) submitBtn.style.display = "none";
    }
  }

  function validateStep() {
    const currentInputs = steps[currentStep].querySelectorAll(
      "input:not([disabled]), select:not([disabled]), textarea"
    );
    let isValid = true;
    currentInputs.forEach((input) => {
      if (input.hasAttribute("required") && !input.value.trim()) {
        isValid = false;
        input.style.borderColor = "#FF6A2A";
        setTimeout(() => (input.style.borderColor = ""), 2000);
      }
    });
    return isValid;
  }

  document.querySelectorAll(".radio-card").forEach((card) => {
    card.addEventListener("click", () => {
      const input = card.querySelector("input");
      if (input) {
        input.checked = true;
        updateDynamicFields();
        gsap.fromTo(card, { scale: 0.95 }, { scale: 1, duration: 0.2 });
      }
    });
  });

  if (dynamicGroups.length > 0) updateDynamicFields();
  if (steps.length > 0) updateFormState();

  if (nextBtn)
    nextBtn.addEventListener("click", () => {
      if (validateStep() && currentStep < steps.length - 1) {
        currentStep++;
        updateFormState();
      }
    });
  if (prevBtn)
    prevBtn.addEventListener("click", () => {
      if (currentStep > 0) {
        currentStep--;
        updateFormState();
      }
    });

  /* =====================
       14. AJAX SUBMISSION
    ====================== */
  const contactForm = document.getElementById("project-form");
  const successMsg = document.getElementById("success-message");
  const resetBtn = document.getElementById("resetBtn");

  if (contactForm) {
    contactForm.addEventListener("submit", function (e) {
      e.preventDefault();
      const btnText = submitBtn.innerHTML;
      submitBtn.innerHTML = "Transmitting...";
      submitBtn.disabled = true;

      const formData = new FormData(contactForm);
      const json = Object.fromEntries(formData);

      fetch("/api/submit_form", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(json),
      })
        .then((response) => response.json())
        .then((data) => {
          if (data.success) {
            contactForm.style.display = "none";
            successMsg.style.display = "flex";
            const wrapper = document.querySelector(".step-indicator-wrapper");
            if (wrapper) wrapper.style.opacity = "0";
          } else {
            alert("Error transmitting. Try again.");
          }
        })
        .catch((error) => console.log(error))
        .finally(() => {
          submitBtn.innerHTML = btnText;
          submitBtn.disabled = false;
        });
    });
  }
  if (resetBtn) {
    resetBtn.addEventListener("click", () => {
      successMsg.style.display = "none";
      contactForm.style.display = "block";
      contactForm.reset();
      const wrapper = document.querySelector(".step-indicator-wrapper");
      if (wrapper) wrapper.style.opacity = "1";
      currentStep = 0;
      updateFormState();
      updateDynamicFields();
    });
  }
});
