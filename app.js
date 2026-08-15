import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { SUPABASE_URL, SUPABASE_KEY } from "./config.js";

const configured =
  SUPABASE_URL &&
  SUPABASE_KEY &&
  !SUPABASE_URL.includes("PASTE_") &&
  !SUPABASE_KEY.includes("PASTE_");

const supabase = configured ? createClient(SUPABASE_URL, SUPABASE_KEY) : null;
const app = document.querySelector("#app");

let session = null;
let profile = null;
let membership = null;
let wallet = null;
let currentRoute = "home";

const demoStones = [
  "Quartz","Amethyst","Citrine","Topaz","Garnet","Aquamarine",
  "Emerald","Sapphire","Ruby","Diamond","Black Diamond"
];

document.addEventListener("click", e => {
  const route = e.target.closest("[data-route]")?.dataset.route;
  if (route) render(route);
});

if (supabase) {
  const { data } = await supabase.auth.getSession();
  session = data.session;

  supabase.auth.onAuthStateChange((_event, newSession) => {
    session = newSession;
    if (!session) {
      profile = null;
      membership = null;
      wallet = null;
    }
  });
}

await render("home");

async function render(route) {
  currentRoute = route;
  setActiveNav(route);
  window.scrollTo({ top: 0, behavior: "smooth" });

  if (route === "home") return renderHome();
  if (route === "gemstone") return renderGemstones();
  if (route === "faq") return renderFaq();
  if (route === "account") return renderAccount();
}

function setActiveNav(route){
  document.querySelectorAll("[data-nav]").forEach(btn => {
    btn.classList.toggle("active", btn.dataset.nav === route);
  });
}

function renderHome(){
  app.innerHTML = `
    <section class="hero-mobile">
      <div>
        <p class="eyebrow">Gemstone Membership</p>
        <h1>Your daily path to a stronger membership.</h1>
        <p class="lead">
          Explore the Gemstone levels. Register to unlock point requirements,
          daily collection values and expiration periods.
        </p>

        <div class="hero-actions">
          <button class="primary" data-route="account">
            ${session ? "Open Account" : "Register / Login"}
          </button>
          <button class="secondary" data-route="gemstone">View Gemstones</button>
        </div>

        <div class="stat-strip">
          <div class="stat"><small>Levels</small><strong>11</strong></div>
          <div class="stat"><small>Collection</small><strong>Daily</strong></div>
          <div class="stat"><small>Access</small><strong>${session ? "Unlocked" : "Register"}</strong></div>
        </div>
      </div>

      <div class="hero-card">
        <div class="hero-gem"></div>
        <div>
          <span class="tag">${session ? "Member access active" : "Members only"}</span>
          <h3>${session ? "Collect today's points" : "Unlock your Gemstone journey"}</h3>
          <p class="muted small">
            ${session
              ? "Open your account to view your progress and collect today's points."
              : "Create a free account to see the complete membership details."}
          </p>
        </div>
      </div>
    </section>
  `;
}

async function renderGemstones(){
  let items = [];

  if (session && supabase) {
    const { data, error } = await supabase
      .from("gemstones")
      .select("*")
      .eq("is_active", true)
      .order("sort_order");

    if (!error) items = data || [];
  }

  const list = session
    ? items
    : demoStones.map((name, i) => ({
        name,
        teaser: `Level ${i + 1}`
      }));

  app.innerHTML = `
    <section>
      <div class="section-head">
        <p class="eyebrow">11 Membership Levels</p>
        <h2>Choose your Gemstone</h2>
        <p class="lead">
          ${session
            ? "Select a membership and start building points through daily collection."
            : "Register to unlock the real point targets, daily rewards and expiration periods."}
        </p>
      </div>

      <div class="stone-list">
        ${list.map((s, i) => session ? memberStoneCard(s, i) : visitorStoneCard(s, i)).join("")}
      </div>
    </section>
  `;

  document.querySelectorAll(".choose-stone").forEach(btn => {
    btn.addEventListener("click", () => chooseStone(btn.dataset.id));
  });
}

function memberStoneCard(s, i){
  return `
    <article class="stone-card">
      <div class="stone-icon"></div>
      <div class="content">
        <span class="tag">Level ${i + 1}</span>
        <h3 class="stone-name">${escapeHtml(s.name)}</h3>
        <p class="muted small">${escapeHtml(s.description || "Gemstone membership level")}</p>

        <div class="stone-meta">
          <span class="meta-chip">${Number(s.required_points).toLocaleString()} pts</span>
          <span class="meta-chip">+${Number(s.daily_points).toLocaleString()} / day</span>
          <span class="meta-chip">${s.expiration_days} days</span>
        </div>
      </div>

      <div class="actions">
        <button class="primary choose-stone" data-id="${s.id}" style="width:100%">
          Choose ${escapeHtml(s.name)}
        </button>
      </div>
    </article>
  `;
}

function visitorStoneCard(s, i){
  return `
    <article class="stone-card">
      <div class="stone-icon"></div>
      <div class="content">
        <span class="tag">${s.teaser}</span>
        <h3 class="stone-name">${escapeHtml(s.name)}</h3>
        <p class="muted small">Membership details are available after registration.</p>

        <div class="stone-meta locked">
          <span class="meta-chip">•••• pts</span>
          <span class="meta-chip">+•• / day</span>
          <span class="meta-chip">•• days</span>
        </div>
      </div>

      <div class="actions">
        <button class="primary" data-route="account" style="width:100%">Register to Unlock</button>
      </div>
    </article>
  `;
}

function renderFaq(){
  app.innerHTML = `
    <section class="faq">
      <div class="section-head">
        <p class="eyebrow">Help Center</p>
        <h2>Frequently Asked Questions</h2>
        <p class="lead">Quick answers about points, membership and wallet requests.</p>
      </div>

      <details open>
        <summary>How do daily points work?</summary>
        <p class="muted">An active member can collect the configured daily points once per Manila calendar day.</p>
      </details>

      <details>
        <summary>What happens when my membership reaches the point target?</summary>
        <p class="muted">The membership becomes active and the expiration period begins based on that Gemstone's configured duration.</p>
      </details>

      <details>
        <summary>What happens after expiration?</summary>
        <p class="muted">The membership expires. You can begin a new membership cycle and accumulate points again according to your rules.</p>
      </details>

      <details>
        <summary>Can visitors see all membership details?</summary>
        <p class="muted">No. Visitors can see the website and Gemstone names, but the actual membership values are loaded only after login.</p>
      </details>

      <details>
        <summary>How does the wallet work?</summary>
        <p class="muted">Deposit and withdrawal buttons create requests in Supabase. Real money movement still requires a proper payment or payout provider before production.</p>
      </details>
    </section>
  `;
}

async function renderAccount(){
  if (!configured) {
    app.innerHTML = `
      <section class="panel">
        <p class="eyebrow">Setup Required</p>
        <h2>Supabase is not connected</h2>
        <div class="notice error">
          Your existing <b>config.js</b> must contain your Supabase Project URL and Publishable/Anon key.
        </div>
      </section>
    `;
    return;
  }

  if (!session) return renderAuth();

  await loadAccountData();

  const required = Number(membership?.gemstones?.required_points || 0);
  const points = Number(membership?.points || 0);
  const daily = Number(membership?.gemstones?.daily_points || 0);
  const pct = required ? Math.min(100, Math.round((points / required) * 100)) : 0;

  app.innerHTML = `
    <section>
      <div class="section-head">
        <p class="eyebrow">Member Account</p>
        <h2>Hello, ${escapeHtml(profile?.name || "Member")} 👋</h2>
        <p class="muted small">Manage your wallet, membership and daily points.</p>
      </div>

      <div class="account-stack">
        <article class="panel balance-card">
          <span class="tag">Wallet</span>
          <div class="balance-label">Available balance</div>
          <div class="balance">
            ₱${Number(wallet?.balance || 0).toLocaleString(undefined, {minimumFractionDigits:2, maximumFractionDigits:2})}
          </div>

          <div class="action-row">
            <button class="primary" id="depositBtn">＋ Deposit</button>
            <button class="secondary" id="withdrawBtn">－ Withdraw</button>
          </div>

          <div id="walletMsg"></div>
        </article>

        <article class="panel membership-card">
          <span class="tag">My Membership</span>

          ${
            membership
              ? `
                <div class="stone-title">
                  <div class="mini-gem"></div>
                  <div>
                    <h3 style="margin-bottom:3px">${escapeHtml(membership.gemstones?.name || "Gemstone")}</h3>
                    <span class="muted small">${escapeHtml(membership.status || "collecting")}</span>
                  </div>
                </div>

                <div style="margin-top:18px">
                  <div style="display:flex;justify-content:space-between;gap:10px">
                    <strong>${points.toLocaleString()} points</strong>
                    <span class="muted small">${required.toLocaleString()} target</span>
                  </div>

                  <div class="progress-shell">
                    <div class="progress-fill" style="width:${pct}%"></div>
                  </div>

                  <div style="display:flex;justify-content:space-between;gap:10px">
                    <span class="muted small">${pct}% complete</span>
                    <span class="muted small">${membership.gemstones?.expiration_days || 0} days</span>
                  </div>
                </div>

                <div class="claim-box">
                  <strong>+${daily.toLocaleString()} points available daily</strong>
                  <p class="muted small">Collect once per Manila calendar day.</p>
                  <button class="primary" id="claimBtn" style="width:100%">
                    Collect Today's Points
                  </button>
                  <div id="claimMsg"></div>
                </div>
              `
              : `
                <h3>No Gemstone selected</h3>
                <p class="muted">Choose one of the available Gemstone memberships to begin collecting points.</p>
                <button class="primary" data-route="gemstone" style="width:100%">Choose Gemstone</button>
              `
          }
        </article>

        <article class="panel profile-panel">
          <span class="tag">Profile</span>

          <div class="profile-line">
            <span>Name</span>
            <strong>${escapeHtml(profile?.name || "Member")}</strong>
          </div>

          <div class="profile-line">
            <span>Mobile</span>
            <strong>${escapeHtml(profile?.mobile_number || "—")}</strong>
          </div>

          <div class="profile-line">
            <span>Email</span>
            <strong style="text-align:right;word-break:break-all">${escapeHtml(profile?.email || session.user.email || "")}</strong>
          </div>

          <button class="ghost" id="logoutBtn" style="width:100%;margin-top:14px">Logout</button>
        </article>
      </div>
    </section>
  `;

  document.querySelector("#logoutBtn")?.addEventListener("click", async () => {
    await supabase.auth.signOut();
    session = null;
    render("home");
  });

  document.querySelector("#claimBtn")?.addEventListener("click", claimPoints);
  document.querySelector("#depositBtn")?.addEventListener("click", () => walletRequest("deposit"));
  document.querySelector("#withdrawBtn")?.addEventListener("click", () => walletRequest("withdraw"));
}

function renderAuth(){
  app.innerHTML = `
    <section style="max-width:540px;margin:0 auto">
      <div class="section-head">
        <p class="eyebrow">Member Access</p>
        <h2>Welcome to Gemstone</h2>
        <p class="lead">Register to unlock membership details and start collecting points.</p>
      </div>

      <div class="tabs">
        <button id="registerTab" class="active">Register</button>
        <button id="loginTab">Login</button>
      </div>

      <div class="panel" id="authPanel"></div>
    </section>
  `;

  const registerTab = document.querySelector("#registerTab");
  const loginTab = document.querySelector("#loginTab");

  registerTab.onclick = () => {
    registerTab.classList.add("active");
    loginTab.classList.remove("active");
    renderRegisterForm();
  };

  loginTab.onclick = () => {
    loginTab.classList.add("active");
    registerTab.classList.remove("active");
    renderLoginForm();
  };

  renderRegisterForm();
}

function renderRegisterForm(){
  document.querySelector("#authPanel").innerHTML = `
    <h3>Create your account</h3>
    <form id="registerForm">
      <label>Name</label>
      <input name="name" autocomplete="name" required />

      <label>Mobile Number</label>
      <input name="mobile" inputmode="tel" autocomplete="tel" required />

      <label>Email</label>
      <input name="email" type="email" autocomplete="email" required />

      <label>Password</label>
      <input name="password" type="password" autocomplete="new-password" minlength="6" required />

      <button class="primary" style="width:100%;margin-top:18px">Create Account</button>
      <div id="authMsg"></div>
    </form>
  `;

  document.querySelector("#registerForm").onsubmit = register;
}

function renderLoginForm(){
  document.querySelector("#authPanel").innerHTML = `
    <h3>Login to your account</h3>
    <form id="loginForm">
      <label>Email</label>
      <input name="email" type="email" autocomplete="email" required />

      <label>Password</label>
      <input name="password" type="password" autocomplete="current-password" required />

      <button class="primary" style="width:100%;margin-top:18px">Login</button>
      <div id="authMsg"></div>
    </form>
  `;

  document.querySelector("#loginForm").onsubmit = login;
}

async function register(e){
  e.preventDefault();
  const form = new FormData(e.target);
  setMsg("Creating your account...");

  const { data, error } = await supabase.auth.signUp({
    email: form.get("email"),
    password: form.get("password"),
    options: {
      data: {
        name: form.get("name"),
        mobile_number: form.get("mobile")
      }
    }
  });

  if (error) return setMsg(error.message, true);

  if (data.session) {
    session = data.session;
    return renderAccount();
  }

  setMsg("Registration successful. Check your email if email confirmation is enabled.", false, true);
}

async function login(e){
  e.preventDefault();
  const form = new FormData(e.target);
  setMsg("Signing in...");

  const { data, error } = await supabase.auth.signInWithPassword({
    email: form.get("email"),
    password: form.get("password")
  });

  if (error) return setMsg(error.message, true);

  session = data.session;
  renderAccount();
}

async function loadAccountData(){
  const uid = session.user.id;

  const [
    { data: p },
    { data: w },
    { data: m }
  ] = await Promise.all([
    supabase.from("profiles").select("*").eq("id", uid).maybeSingle(),
    supabase.from("wallets").select("*").eq("user_id", uid).maybeSingle(),
    supabase
      .from("memberships")
      .select("*, gemstones(*)")
      .eq("user_id", uid)
      .in("status", ["collecting", "active"])
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle()
  ]);

  profile = p;
  wallet = w;
  membership = m;
}

async function chooseStone(stoneId){
  if (!session) return render("account");

  const ok = confirm("Start this Gemstone membership? Your current collecting/active membership will be replaced.");
  if (!ok) return;

  const { error } = await supabase.rpc("start_membership", {
    p_gemstone_id: stoneId
  });

  if (error) {
    alert(error.message);
    return;
  }

  renderAccount();
}

async function claimPoints(){
  const btn = document.querySelector("#claimBtn");
  if (!btn) return;

  btn.disabled = true;
  btn.textContent = "Collecting...";

  const { data, error } = await supabase.rpc("claim_daily_points");
  const el = document.querySelector("#claimMsg");

  if (error) {
    el.innerHTML = `<div class="notice error">${escapeHtml(error.message)}</div>`;
    btn.disabled = false;
    btn.textContent = "Collect Today's Points";
    return;
  }

  el.innerHTML = `<div class="notice ok">Success! You collected +${data} points.</div>`;

  await loadAccountData();
  setTimeout(() => renderAccount(), 900);
}

async function walletRequest(type){
  const raw = prompt(`Enter ${type} amount:`);
  if (raw === null) return;

  const amount = Number(raw);

  if (!Number.isFinite(amount) || amount <= 0) {
    alert("Enter a valid amount.");
    return;
  }

  const { error } = await supabase.from("wallet_requests").insert({
    user_id: session.user.id,
    type,
    amount,
    status: "pending"
  });

  const el = document.querySelector("#walletMsg");

  if (error) {
    el.innerHTML = `<div class="notice error">${escapeHtml(error.message)}</div>`;
    return;
  }

  el.innerHTML = `
    <div class="notice ok">
      ${type === "deposit" ? "Deposit" : "Withdrawal"} request submitted for
      ₱${amount.toLocaleString()}.
    </div>
  `;
}

function setMsg(text, error = false, ok = false){
  const el = document.querySelector("#authMsg");
  if (!el) return;

  el.innerHTML = `
    <div class="notice ${error ? "error" : ok ? "ok" : ""}">
      ${escapeHtml(text)}
    </div>
  `;
}

function escapeHtml(value = ""){
  return String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
  })[char]);
}
