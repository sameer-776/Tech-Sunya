/* =====================
       0. LOAD DYNAMIC DATA (SQUAD UPDATE)
    ====================== */
async function loadDynamicContent() {
  try {
    const response = await fetch("/api/data");
    const data = await response.json();

    // 1. Update Stats (With Auto-Count for Devs)
    if (data.stats) {
      document.querySelectorAll(".counter").forEach((el, index) => {
        // 0: Launch, 1: Uptime, 2: Modules, 3: Devs
        if (index === 0) el.innerText = data.stats.launch;
        if (index === 1) el.setAttribute("data-target", data.stats.uptime);
        if (index === 2) el.setAttribute("data-target", data.stats.modules);

        // CRITICAL FIX: Count the actual team array length
        if (index === 3) {
          const realCount = data.team ? data.team.length : data.stats.devs;
          el.setAttribute("data-target", realCount);
        }
      });
    }

    // 2. Render Projects (Existing Logic)
    const projectContainer = document.getElementById("cards-container");
    if (projectContainer && data.projects && data.projects.length > 0) {
      const newHtml = data.projects
        .map((p) => {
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
      if (newHtml.trim().length > 0) {
        projectContainer.innerHTML = newHtml;
        bindCardEffects();
      }
    }

    // 3. Render Team / Squad (NEW FEATURE)
    const teamContainer = document.querySelector(".team-grid");
    if (teamContainer && data.team && data.team.length > 0) {
      const teamHtml = data.team
        .map(
          (member) => `
            <div class="team-card reveal-on-scroll hover-trigger">
              <div class="card-bg-effect"></div>
              <div class="avatar-container">
                <div class="avatar-ring"></div>
                <div class="avatar-core">${member.name
                  .charAt(0)
                  .toUpperCase()}</div>
              </div>
              <div class="team-info">
                <div class="team-name">${member.name}</div>
                <div class="team-role">${member.role}</div>
              </div>
              <div class="team-divider"></div>
              <div class="team-socials">
                ${
                  member.github
                    ? `<a href="${member.github}" class="social-icon" target="_blank"><i class="ri-github-fill"></i></a>`
                    : ""
                }
                ${
                  member.linkedin
                    ? `<a href="${member.linkedin}" class="social-icon" target="_blank"><i class="ri-linkedin-fill"></i></a>`
                    : ""
                }
              </div>
            </div>
          `
        )
        .join("");

      teamContainer.innerHTML = teamHtml;

      // Re-trigger scroll animations for new elements
      ScrollTrigger.refresh();
    }
  } catch (e) {
    console.log("Running in static mode or fetch failed:", e);
  }
}
let siteData = {
  projects: [],
  stats: {},
  team: [],
  config: { open_for_work: true },
};
let inboxData = [],
  logsData = [];
let hasUnsavedChanges = false;
const CURRENT_USER =
  typeof window.CURRENT_USER !== "undefined" ? window.CURRENT_USER : "Admin";

document.addEventListener("DOMContentLoaded", () => {
  setupTabs();
  init();
  window.addEventListener("beforeunload", (e) => {
    if (hasUnsavedChanges) {
      e.preventDefault();
      e.returnValue = "";
    }
  });
});

function setupTabs() {
  document.querySelectorAll(".menu-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      document
        .querySelectorAll(".menu-btn")
        .forEach((b) => b.classList.remove("active"));
      document
        .querySelectorAll(".tab-content")
        .forEach((t) => t.classList.remove("active"));
      btn.classList.add("active");
      document.getElementById(btn.dataset.tab).classList.add("active");
    });
  });
  document.addEventListener("keydown", (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key === "s") {
      e.preventDefault();
      saveChanges();
    }
  });
}

async function init() {
  try {
    await Promise.all([fetchData(), fetchInbox(), fetchLogs()]);
    showToast("System Online");
  } catch (e) {
    console.error(e);
  }
}

async function fetchData() {
  const res = await fetch("/api/data");
  siteData = await res.json();

  if (!siteData.projects) siteData.projects = [];
  if (!siteData.team) siteData.team = [];
  if (!siteData.stats) siteData.stats = {};
  if (!siteData.config) siteData.config = { open_for_work: true };

  renderDashboard();
  renderProjects();
  renderTeam();
}

async function fetchInbox() {
  const res = await fetch("/api/inbox");
  inboxData = await res.json();
  const c = document.getElementById("inbox-container");
  if (c)
    c.innerHTML =
      inboxData
        .map(
          (m) => `
        <div class="control-card" style="margin-bottom:15px;">
            <div style="display:flex; justify-content:space-between; margin-bottom:10px;">
                <span style="font-weight:bold; color:white;">${m.name}</span>
                <button onclick="delMsg('${m.id}')" class="danger-btn">Delete</button>
            </div>
            <div style="color:#d4d4d8; font-size:0.9rem; line-height:1.5;">${m.message}</div>
            <div style="color:#71717a; font-size:0.8rem; margin-top:10px;">${m.email} • ${m.service_type}</div>
        </div>
    `
        )
        .join("") ||
      '<div style="color:#666; text-align:center">No messages</div>';
}

async function fetchLogs() {
  const res = await fetch("/api/logs");
  logsData = await res.json();
  const t = document.getElementById("logs-body");
  if (t)
    t.innerHTML = logsData
      .slice(0, 20)
      .map(
        (l) => `
        <tr style="border-bottom:1px solid #27272a;">
            <td style="color:#71717a; padding:8px; font-family:monospace;">${
              l.timestamp.split(" ")[1]
            }</td>
            <td style="color:#fff;">${l.user}</td>
            <td style="color:var(--orange)">${l.action}</td>
        </tr>
    `
      )
      .join("");
}

// --- RENDERERS ---
function renderDashboard() {
  const val = (id, v) => {
    if (document.getElementById(id)) document.getElementById(id).value = v || 0;
  };
  val("stat-launch", siteData.stats.launch);
  val("stat-uptime", siteData.stats.uptime);
  val("stat-modules", siteData.stats.modules);
  val("stat-devs", siteData.stats.devs);

  const toggle = document.getElementById("commission-toggle");
  const label = document.getElementById("commission-text");
  if (toggle && label) {
    toggle.checked = siteData.config.open_for_work;
    label.innerText = siteData.config.open_for_work
      ? "STATUS: OPEN"
      : "STATUS: CLOSED";
    label.style.color = siteData.config.open_for_work ? "#00ff88" : "#ef4444";
  }
}

function renderTeam() {
  const c = document.getElementById("team-container");
  if (!c) return;
  c.innerHTML = "";
  siteData.team.forEach((m, i) => {
    const div = document.createElement("div");
    div.className = "control-card";
    div.innerHTML = `
            <div class="team-row">
                <div class="avatar-preview">${m.name[0]}</div>
                <div style="flex:1">
                    <span class="input-label">NAME</span>
                    <input type="text" value="${
                      m.name
                    }" oninput="updTeam(${i}, 'name', this.value)" style="font-weight:700;">
                </div>
            </div>
            <div style="margin-bottom:10px;">
                <span class="input-label">ROLE</span>
                <input type="text" value="${
                  m.role
                }" oninput="updTeam(${i}, 'role', this.value)">
            </div>
            <div style="display:grid; grid-template-columns:1fr 1fr; gap:10px; margin-bottom:15px;">
                <input type="text" placeholder="LinkedIn" value="${
                  m.linkedin || ""
                }" oninput="updTeam(${i}, 'linkedin', this.value)">
                <input type="text" placeholder="GitHub" value="${
                  m.github || ""
                }" oninput="updTeam(${i}, 'github', this.value)">
            </div>
            <button onclick="delTeam(${i})" class="danger-btn">Remove Agent</button>
        `;
    c.appendChild(div);
  });
}

function renderProjects() {
  const c = document.getElementById("projects-container");
  if (!c) return;
  c.innerHTML = "";
  siteData.projects.forEach((p, i) => {
    if (!p.updates) p.updates = [];
    const logsHtml = p.updates
      .map(
        (u) => `
            <div class="log-item">
                <div class="log-meta"><span>${u.date}</span> <span>${u.author}</span></div>
                <div class="log-text">${u.text}</div>
            </div>
        `
      )
      .join("");

    const div = document.createElement("div");
    div.className = "project-card";
    div.innerHTML = `
            <div class="project-header-bar" onclick="toggleProj(${i})">
                <input type="text" class="project-title-input" value="${
                  p.title
                }" onclick="event.stopPropagation()" oninput="updProj(${i}, 'title', this.value)">
                <input type="text" class="project-tag-input" value="${
                  p.tag
                }" onclick="event.stopPropagation()" oninput="updProj(${i}, 'tag', this.value)">
                <i class="ri-arrow-down-s-line toggle-icon"></i>
            </div>
            <div id="p-detail-${i}" class="project-details">
                <div class="detail-grid">
                    <div><span class="input-label">DESCRIPTION</span><textarea rows="4" oninput="updProj(${i}, 'desc', this.value)">${
      p.desc
    }</textarea></div>
                    <div>
                        <span class="input-label">STACK</span><input type="text" value="${
                          p.stack ? p.stack.join(", ") : ""
                        }" onchange="updStack(${i}, this.value)">
                        <div style="margin-top:20px;"><button onclick="delProj(${i})" class="danger-btn"><i class="ri-delete-bin-line"></i> Delete Protocol</button></div>
                    </div>
                </div>
                <div class="logs-section">
                    <span class="input-label" style="margin-bottom:10px;">DAILY UPDATES</span>
                    <div class="logs-list custom-scroll">${
                      logsHtml ||
                      '<div style="color:#555;font-size:0.8rem;">No updates.</div>'
                    }</div>
                    <div class="log-input-group">
                        <input type="text" id="log-input-${i}" placeholder="New entry..." onkeydown="if(event.key==='Enter') addLog(${i})">
                        <button onclick="addLog(${i})" class="icon-btn"><i class="ri-send-plane-fill"></i></button>
                    </div>
                </div>
            </div>
        `;
    c.appendChild(div);
  });
}

// --- LOGIC ---
function markDirty() {
  hasUnsavedChanges = true;
  const btn = document.querySelector(".save-btn");
  btn.innerHTML = `<i class="ri-upload-cloud-2-line"></i> PUSH UPDATES*`;
  btn.style.background = "#e4e4e7";
}

function toggleProj(i) {
  document.getElementById(`p-detail-${i}`).classList.toggle("open");
}

async function addLog(i) {
  const input = document.getElementById(`log-input-${i}`);
  if (!input.value.trim()) return;
  siteData.projects[i].updates.unshift({
    date: new Date().toLocaleDateString("en-GB", {
      day: "numeric",
      month: "short",
    }),
    author: CURRENT_USER,
    text: input.value.trim(),
  });
  input.value = "";
  await saveChanges(true);
  renderProjects();
  setTimeout(
    () => document.getElementById(`p-detail-${i}`).classList.add("open"),
    50
  );
}

function updTeam(i, f, v) {
  siteData.team[i][f] = v;
  markDirty();
}
function addTeam() {
  siteData.team.push({ name: "Agent", role: "Dev" });
  renderTeam();
  markDirty();
}
function delTeam(i) {
  showConfirm("Remove this agent?", () => {
    siteData.team.splice(i, 1);
    renderTeam();
    markDirty();
  });
}

function updProj(i, f, v) {
  siteData.projects[i][f] = v;
  markDirty();
}
function updStack(i, v) {
  siteData.projects[i].stack = v.split(",").map((s) => s.trim());
  markDirty();
}
function addProject() {
  siteData.projects.unshift({ title: "New Protocol", tag: "WIP", desc: "..." });
  renderProjects();
  markDirty();
}
function delProj(i) {
  showConfirm("Delete this project protocol?", () => {
    siteData.projects.splice(i, 1);
    renderProjects();
    markDirty();
  });
}

function toggleComm() {
  siteData.config.open_for_work =
    document.getElementById("commission-toggle").checked;
  renderDashboard();
  markDirty();
}

async function saveChanges(silent = false) {
  // Sync dashboard stats explicitly just in case
  if (document.getElementById("stat-launch")) {
    siteData.stats.launch = document.getElementById("stat-launch").value;
    siteData.stats.uptime = document.getElementById("stat-uptime").value;
    siteData.stats.modules = document.getElementById("stat-modules").value;
    siteData.stats.devs = document.getElementById("stat-devs").value;
  }

  // UI Feedback
  const btn = document.querySelector(".save-btn");
  const originalText = btn.innerHTML;
  btn.innerHTML = `<i class="ri-loader-4-line spin"></i> PUSHING...`;

  try {
    await fetch("/api/update", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(siteData),
    });
    hasUnsavedChanges = false;
    btn.innerHTML = `<i class="ri-check-line"></i> UPDATED`;
    btn.style.background = "#fff";
    setTimeout(() => {
      btn.innerHTML = `<i class="ri-upload-cloud-2-line"></i> PUSH UPDATES`;
    }, 2000);
    if (!silent) showToast("System Synced");
  } catch (e) {
    btn.innerHTML = originalText;
    showToast("Sync Failed", "error");
  }
}

function delMsg(id) {
  showConfirm("Permanently delete this message?", async () => {
    await fetch(`/api/inbox/delete/${id}`, { method: "DELETE" });
    fetchInbox();
  });
}

function logoutConfirm() {
  showConfirm("Terminate session?", () => {
    fetch("/api/logout", { method: "POST" }).then(
      () => (window.location.href = "/admin")
    );
  });
}

// --- CUSTOM MODAL LOGIC ---
function showConfirm(msg, callback) {
  const modal = document.getElementById("custom-modal");
  document.getElementById("modal-msg").innerText = msg;
  modal.classList.add("active");

  // Clone button to remove old listeners
  const oldBtn = document.getElementById("modal-confirm-btn");
  const newBtn = oldBtn.cloneNode(true);
  oldBtn.parentNode.replaceChild(newBtn, oldBtn);

  newBtn.onclick = () => {
    callback();
    closeModal();
  };
}
function closeModal() {
  document.getElementById("custom-modal").classList.remove("active");
}

function showToast(msg) {
  let c = document.getElementById("toast-container");
  if (!c) {
    c = document.createElement("div");
    c.id = "toast-container";
    document.body.appendChild(c);
  }
  let t = document.createElement("div");
  t.className = "toast";
  t.innerText = msg;
  c.appendChild(t);
  setTimeout(() => t.remove(), 3000);
}
