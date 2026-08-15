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

const gemstoneMedia = {
  "Quartz": {
    file: "Quartz_crystal.jpg",
    credit: "Sanjay Acharya",
    source: "https://commons.wikimedia.org/wiki/File:Quartz_crystal.jpg"
  },
  "Amethyst": {
    file: "Amethystvb.jpg",
    credit: "Yuval Gelber",
    source: "https://commons.wikimedia.org/wiki/File:Amethystvb.jpg"
  },
  "Citrine": {
    file: "Citrine_cabochon_gemstone.JPG",
    credit: "Gemstones~commonswiki",
    source: "https://commons.wikimedia.org/wiki/File:Citrine_cabochon_gemstone.JPG"
  },
  "Topaz": {
    file: "Large_Topaz_Gemstones.jpg",
    credit: "Michelle Jo",
    source: "https://commons.wikimedia.org/wiki/File:Large_Topaz_Gemstones.jpg"
  },
  "Garnet": {
    file: "GarnetEZ.jpg",
    credit: "Eurico Zimbres",
    source: "https://commons.wikimedia.org/wiki/File:GarnetEZ.jpg"
  },
  "Aquamarine": {
    file: "Aquamarine_(GeoDIL_number_-_2244).jpg",
    credit: "Darla Sondrol",
    source: "https://commons.wikimedia.org/wiki/File:Aquamarine_(GeoDIL_number_-_2244).jpg"
  },
  "Emerald": {
    file: "Cut_Emerald.jpg",
    credit: "Gaumania",
    source: "https://commons.wikimedia.org/wiki/File:Cut_Emerald.jpg"
  },
  "Sapphire": {
    file: "Sapphire_Gem.jpg",
    credit: "Sapphiredge",
    source: "https://commons.wikimedia.org/wiki/File:Sapphire_Gem.jpg"
  },
  "Ruby": {
    file: "Ruby_gem.JPG",
    credit: "Humanfeather",
    source: "https://commons.wikimedia.org/wiki/File:Ruby_gem.JPG"
  },
  "Diamond": {
    file: "Round_Brilliant_Cut_Diamond.jpg",
    credit: "Petragems",
    source: "https://commons.wikimedia.org/wiki/File:Round_Brilliant_Cut_Diamond.jpg"
  },
  "Black Diamond": {
    file: "Black_Diamond.JPG",
    credit: "Trishtha",
    source: "https://commons.wikimedia.org/wiki/File:Black_Diamond.JPG"
  }
};

const membershipPreview = [
  { name:"Quartz", max_per_user:1, required_points:300, daily_points:20, expiration_days:25 },
  { name:"Amethyst", max_per_user:2, required_points:500, daily_points:25, expiration_days:30 },
  { name:"Citrine", max_per_user:2, required_points:1000, daily_points:32, expiration_days:50 },
  { name:"Topaz", max_per_user:5, required_points:2000, daily_points:63, expiration_days:50 },
  { name:"Garnet", max_per_user:5, required_points:3000, daily_points:64, expiration_days:50 },
  { name:"Aquamarine", max_per_user:5, required_points:5000, daily_points:157, expiration_days:50 },
  { name:"Emerald", max_per_user:5, required_points:7500, daily_points:188, expiration_days:100 },
  { name:"Sapphire", max_per_user:5, required_points:10000, daily_points:250, expiration_days:100 },
  { name:"Ruby", max_per_user:3, required_points:15000, daily_points:375, expiration_days:100 },
  { name:"Diamond", max_per_user:3, required_points:25000, daily_points:500, expiration_days:120 },
  { name:"Black Diamond", max_per_user:3, required_points:35000, daily_points:700, expiration_days:120 }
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

function imageUrl(name){
  const media = gemstoneMedia[name];
  if (!media) return "";
  return `https://commons.wikimedia.org/wiki/Special:Redirect/file/${encodeURIComponent(media.file)}?width=700`;
}

function photoMarkup(name){
  const media = gemstoneMedia[name];
  if (!media) return `<div class="stone-photo-wrap"></div>`;

  return `
    <div>
      <div class="stone-photo-wrap">
        <img
          class="stone-photo"
          src="${imageUrl(name)}"
          alt="${escapeHtml(name)} gemstone"
          loading="lazy"
          referrerpolicy="no-referrer"
        />
      </div>
      <span class="photo-credit">
        Photo: <a href="${media.source}" target="_blank" rel="noopener">${escapeHtml(media.credit)}</a> / Wikimedia Commons
      </span>
    </div>
  `;
}

function renderHome(){
  app.innerHTML = `
    <section class="hero-mobile">
      <div>
        <p class="eyebrow">Gemstone Membership</p>
        <h1>Your daily path to a stronger membership.</h1>
        <p class="lead">
          Choose from 11 Gemstone levels, collect points every day and build toward your membership target.
        </p>

        <div class="hero-actions">
          <button class="primary" data-route="account">${session ? "Open Account" : "Register / Login"}</button>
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
          <h3>${session ? "Collect today's points" : "Unlock the complete membership table"}</h3>
          <p class="muted small">
            ${session
              ? "Open your account to view progress and collect today's points."
              : "Register to view required points, daily collection, maximum per user and expiration."}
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

  const list = session ? items : membershipPreview;

  app.innerHTML = `
    <section>
      <div class="section-head">
        <p class="eyebrow">11 Membership Levels</p>
        <h2>Gemstone Membership</h2>
        <p class="lead">
          ${session
            ? "Your updated membership values are shown below."
            : "Create an account to unlock the full membership values."}
        </p>
      </div>

      ${session ? `
        <div class="membership-table-note">
          Each level now shows <b>Max per User</b>, <b>Required Points</b>,
          <b>Daily Points</b> and <b>Expiration</b>.
        </div>
      ` : ""}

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
      ${photoMarkup(s.name)}

      <div class="content">
        <span class="tag">Level ${i + 1}</span>
        <h3 class="stone-name">${escapeHtml(s.name)}</h3>
        <p class="muted small">${escapeHtml(s.description || "Gemstone membership level")}</p>
      </div>

      <div class="membership-specs">
        <div class="membership-spec">
          <small>Max / User</small>
          <strong>${Number(s.max_per_user || 1)}</strong>
        </div>
        <div class="membership-spec">
          <small>Required</small>
          <strong>${Number(s.required_points).toLocaleString()}</strong>
        </div>
        <div class="membership-spec">
          <small>Daily</small>
          <strong>+${Number(s.daily_points).toLocaleString()}</strong>
        </div>
        <div class="membership-spec">
          <small>Expires</small>
          <strong>${Number(s.expiration_days)} days</strong>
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
      ${photoMarkup(s.name)}

      <div class="content">
        <span class="tag">Level ${i + 1}</span>
        <h3 class="stone-name">${escapeHtml(s.name)}</h3>
        <p class="muted small">Register to unlock this membership's complete values.</p>
      </div>

      <div class="membership-specs locked">
        <div class="membership-spec"><small>Max / User</small><strong>••</strong></div>
        <div class="membership-spec"><small>Required</small><strong>••••</strong></div>
        <div class="membership-spec"><small>Daily</small><strong>+••</strong></div>
        <div class="membership-spec"><small>Expires</small><strong>•• days</strong></div>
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
      </div>

      <details open>
        <summary>How do daily points work?</summary>
        <p class="muted">A member can collect the configured daily points once per Manila calendar day.</p>
      </details>

      <details>
        <summary>What does Max per User mean?</summary>
        <p class="muted">It is the membership limit assigned to that Gemstone level. The current website stores and displays this value.</p>
      </details>

      <details>
        <summary>When does membership expire?</summary>
        <p class="muted">Once the required point target is reached, the membership becomes active and its configured expiration period begins.</p>
      </details>

      <details>
        <summary>Where are the Gemstone photos from?</summary>
        <p class="muted">The membership cards use real gemstone photography from Wikimedia Commons. Photo credits are shown directly below each image.</p>
      </details>

      <details>
        <summary>How does the wallet work?</summary>
        <p class="muted">Deposit and withdrawal actions currently create requests. Real money movement should use a proper payment/payout provider before production.</p>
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
          Keep your existing <b>config.js</b> with your Supabase URL and publishable/anon key.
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
                  <div class="mini-gem" style="overflow:hidden">
                    <img src="${imageUrl(membership.gemstones?.name)}"
                         alt="${escapeHtml(membership.gemstones?.name || "Gemstone")}"
                         style="width:100%;height:100%;object-fit:cover">
                  </div>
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

                  <div style="display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap">
                    <span class="muted small">${pct}% complete</span>
                    <span class="muted small">Max/User: ${membership.gemstones?.max_per_user || 1}</span>
                    <span class="muted small">${membership.gemstones?.expiration_days || 0} days</span>
                  </div>
                </div>

                <div class="claim-box">
                  <strong>+${daily.toLocaleString()} points available daily</strong>
                  <p class="muted small">Collect once per Manila calendar day.</p>
                  <button class="primary" id="claimBtn" style="width:100%">Collect Today's Points</button>
                  <div id="claimMsg"></div>
                </div>
              `
              : `
                <h3>No Gemstone selected</h3>
                <p class="muted">Choose one of the 11 Gemstone memberships to start collecting.</p>
                <button class="primary" data-route="gemstone" style="width:100%">Choose Gemstone</button>
              `
          }
        </article>

        <article class="panel profile-panel">
          <span class="tag">Profile</span>
          <div class="profile-line"><span>Name</span><strong>${escapeHtml(profile?.name || "Member")}</strong></div>
          <div class="profile-line"><span>Mobile</span><strong>${escapeHtml(profile?.mobile_number || "—")}</strong></div>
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
