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
let stones = [];
let membership = null;
let wallet = null;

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
      profile = null; membership = null; wallet = null;
    }
  });
}
await render("home");

async function render(route) {
  if (route === "home") return renderHome();
  if (route === "gemstone") return renderGemstones();
  if (route === "faq") return renderFaq();
  if (route === "account") return renderAccount();
}

function renderHome(){
  app.innerHTML = `
    <section class="hero">
      <div>
        <p class="eyebrow">GEMSTONE MEMBERSHIP</p>
        <h1>Build your membership one day at a time.</h1>
        <p class="lead">Visitors can explore Gemstone. Register to unlock the real membership levels, daily points, required points and expiration periods.</p>
        <div class="actions">
          <button class="primary" data-route="account">${session ? "Open Account" : "Register / Login"}</button>
          <button class="secondary" data-route="gemstone">See Gemstones</button>
        </div>
      </div>
      <div class="hero-card">
        <span>${session ? "Member access active" : "Registration required"}</span>
        <strong>${session ? "Collect your daily points" : "Unlock 11 Gemstones"}</strong>
        <p>${session ? "Open Account to see today's claim." : "Membership details remain protected until you sign in."}</p>
      </div>
    </section>`;
}

async function renderGemstones(){
  let items = [];
  if (session && supabase) {
    const { data, error } = await supabase.from("gemstones").select("*").eq("is_active", true).order("sort_order");
    if (!error) items = data || [];
  }

  const cards = (session ? items : demoStones.map((name,i)=>({name, teaser:`Gemstone Level ${i+1}`})))
    .map((s,i)=> session ? `
      <article class="card">
        <div class="stone-icon"></div>
        <span class="tag">Level ${i+1}</span>
        <h3>${escapeHtml(s.name)}</h3>
        <p class="muted">${escapeHtml(s.description || "Membership level")}</p>
        <div class="kpis">
          <div class="kpi"><small>Required</small><strong>${Number(s.required_points).toLocaleString()}</strong></div>
          <div class="kpi"><small>Daily</small><strong>+${Number(s.daily_points).toLocaleString()}</strong></div>
          <div class="kpi"><small>Expires</small><strong>${s.expiration_days}d</strong></div>
        </div>
        <button class="primary choose-stone" data-id="${s.id}">Choose Gemstone</button>
      </article>` : `
      <article class="card">
        <div class="stone-icon"></div>
        <span class="tag">${s.teaser}</span>
        <h3>${escapeHtml(s.name)}</h3>
        <p class="muted">Register to see points, daily collection and expiration.</p>
        <div class="kpis locked">
          <div class="kpi"><small>Required</small><strong>••••</strong></div>
          <div class="kpi"><small>Daily</small><strong>••</strong></div>
          <div class="kpi"><small>Expires</small><strong>••d</strong></div>
        </div>
        <button class="primary" data-route="account">Register to Unlock</button>
      </article>`).join("");

  app.innerHTML = `
    <section>
      <p class="eyebrow">11 LEVELS</p>
      <h2>Gemstone Memberships</h2>
      <p class="lead">${session ? "Choose a Gemstone membership and collect points daily." : "Membership details unlock after registration."}</p>
      <div class="grid">${cards}</div>
    </section>`;

  document.querySelectorAll(".choose-stone").forEach(btn => btn.addEventListener("click", () => chooseStone(btn.dataset.id)));
}

function renderFaq(){
  app.innerHTML = `
    <section class="faq">
      <p class="eyebrow">HELP CENTER</p>
      <h2>Frequently Asked Questions</h2>
      <details open><summary>How do daily points work?</summary><p class="muted">An active member may collect the configured daily points once per Manila calendar day.</p></details>
      <details><summary>What happens when membership expires?</summary><p class="muted">The membership is marked expired. You can start a new membership cycle and accumulate points again according to your rules.</p></details>
      <details><summary>Can visitors see membership details?</summary><p class="muted">Visitors see the website and Gemstone names, but the actual point rules are loaded only for authenticated users.</p></details>
      <details><summary>How does the wallet work?</summary><p class="muted">Deposits and withdrawals are requests recorded in Supabase. Real money movement should be connected to a licensed payment provider before production.</p></details>
    </section>`;
}

async function renderAccount(){
  if (!configured) {
    app.innerHTML = `
      <section class="form-wrap panel">
        <p class="eyebrow">SETUP REQUIRED</p>
        <h2>Connect Supabase</h2>
        <div class="notice error">Open <b>config.js</b> in GitHub and paste your Supabase Project URL and Publishable/Anon key.</div>
      </section>`;
    return;
  }

  if (!session) return renderAuth();
  await loadAccountData();

  const required = membership?.gemstones?.required_points || 0;
  const points = membership?.points || 0;
  const pct = required ? Math.min(100, Math.round(points / required * 100)) : 0;

  app.innerHTML = `
    <section>
      <p class="eyebrow">MEMBER ACCOUNT</p>
      <h2>Hello, ${escapeHtml(profile?.name || "Member")}</h2>
      <div class="account-grid">
        <div class="panel">
          <span class="tag">Wallet</span>
          <div class="balance">₱${Number(wallet?.balance || 0).toLocaleString(undefined,{minimumFractionDigits:2})}</div>
          <div class="row">
            <button class="primary" id="depositBtn">Deposit Request</button>
            <button class="secondary" id="withdrawBtn">Withdraw Request</button>
          </div>
          <div id="walletMsg"></div>
        </div>
        <div class="panel">
          <span class="tag">Membership</span>
          ${membership ? `
            <h3>${escapeHtml(membership.gemstones?.name || "Gemstone")}</h3>
            <p class="muted">${points.toLocaleString()} / ${required.toLocaleString()} points</p>
            <div class="progress"><div style="width:${pct}%"></div></div>
            <p class="muted">Daily: +${membership.gemstones?.daily_points || 0} • Expiration: ${membership.gemstones?.expiration_days || 0} days</p>
            <button class="primary" id="claimBtn">Collect Today's Points</button>
            <div id="claimMsg"></div>
          ` : `
            <h3>No Gemstone selected</h3>
            <p class="muted">Choose one of the available Gemstone memberships.</p>
            <button class="primary" data-route="gemstone">Choose Gemstone</button>
          `}
        </div>
      </div>

      <div class="panel" style="margin-top:18px">
        <h3>Profile</h3>
        <p class="muted">${escapeHtml(profile?.email || session.user.email)}<br>${escapeHtml(profile?.mobile_number || "")}</p>
        <button class="secondary" id="logoutBtn">Logout</button>
      </div>
    </section>`;

  document.querySelector("#logoutBtn")?.addEventListener("click", async()=>{ await supabase.auth.signOut(); session=null; render("home"); });
  document.querySelector("#claimBtn")?.addEventListener("click", claimPoints);
  document.querySelector("#depositBtn")?.addEventListener("click", ()=>walletRequest("deposit"));
  document.querySelector("#withdrawBtn")?.addEventListener("click", ()=>walletRequest("withdraw"));
}

function renderAuth(){
  app.innerHTML = `
    <section class="form-wrap">
      <div class="tabs">
        <button id="registerTab" class="active">Register</button>
        <button id="loginTab">Login</button>
      </div>
      <div class="panel" id="authPanel"></div>
    </section>`;
  const registerTab = document.querySelector("#registerTab");
  const loginTab = document.querySelector("#loginTab");
  registerTab.onclick=()=>{registerTab.classList.add("active");loginTab.classList.remove("active");renderRegisterForm()};
  loginTab.onclick=()=>{loginTab.classList.add("active");registerTab.classList.remove("active");renderLoginForm()};
  renderRegisterForm();
}

function renderRegisterForm(){
  document.querySelector("#authPanel").innerHTML=`
    <p class="eyebrow">NEW MEMBER</p><h2>Create account</h2>
    <form id="registerForm">
      <label>Name</label><input name="name" required />
      <label>Mobile Number</label><input name="mobile" required />
      <label>Email</label><input name="email" type="email" required />
      <label>Password</label><input name="password" type="password" minlength="6" required />
      <button class="primary" style="margin-top:18px;width:100%">Register</button>
      <div id="authMsg"></div>
    </form>`;
  document.querySelector("#registerForm").onsubmit = register;
}

function renderLoginForm(){
  document.querySelector("#authPanel").innerHTML=`
    <p class="eyebrow">WELCOME BACK</p><h2>Login</h2>
    <form id="loginForm">
      <label>Email</label><input name="email" type="email" required />
      <label>Password</label><input name="password" type="password" required />
      <button class="primary" style="margin-top:18px;width:100%">Login</button>
      <div id="authMsg"></div>
    </form>`;
  document.querySelector("#loginForm").onsubmit = login;
}

async function register(e){
  e.preventDefault();
  const f = new FormData(e.target);
  setMsg("Creating account...");
  const { data, error } = await supabase.auth.signUp({
    email: f.get("email"),
    password: f.get("password"),
    options: { data: { name: f.get("name"), mobile_number: f.get("mobile") } }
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
  const f=new FormData(e.target);
  setMsg("Signing in...");
  const { data, error } = await supabase.auth.signInWithPassword({email:f.get("email"),password:f.get("password")});
  if(error) return setMsg(error.message,true);
  session=data.session;
  renderAccount();
}

async function loadAccountData(){
  const uid=session.user.id;
  const [{data:p},{data:w},{data:m}] = await Promise.all([
    supabase.from("profiles").select("*").eq("id",uid).maybeSingle(),
    supabase.from("wallets").select("*").eq("user_id",uid).maybeSingle(),
    supabase.from("memberships").select("*, gemstones(*)").eq("user_id",uid).in("status",["collecting","active"]).order("created_at",{ascending:false}).limit(1).maybeSingle()
  ]);
  profile=p; wallet=w; membership=m;
}

async function chooseStone(stoneId){
  if(!session) return render("account");
  const { error } = await supabase.rpc("start_membership",{p_gemstone_id:stoneId});
  if(error) return alert(error.message);
  renderAccount();
}

async function claimPoints(){
  const btn=document.querySelector("#claimBtn");
  btn.disabled=true;
  const { data, error } = await supabase.rpc("claim_daily_points");
  const el=document.querySelector("#claimMsg");
  if(error){el.innerHTML=`<div class="notice error">${escapeHtml(error.message)}</div>`;btn.disabled=false;return}
  el.innerHTML=`<div class="notice ok">Collected +${data} points.</div>`;
  await loadAccountData();
  setTimeout(()=>renderAccount(),700);
}

async function walletRequest(type){
  const raw=prompt(`Enter ${type} amount:`);
  const amount=Number(raw);
  if(!Number.isFinite(amount)||amount<=0) return;
  const {error}=await supabase.from("wallet_requests").insert({user_id:session.user.id,type,amount,status:"pending"});
  const el=document.querySelector("#walletMsg");
  el.innerHTML=error?`<div class="notice error">${escapeHtml(error.message)}</div>`:`<div class="notice ok">${type} request submitted for ₱${amount.toLocaleString()}.</div>`;
}

function setMsg(text,error=false,ok=false){
  const el=document.querySelector("#authMsg");
  if(el) el.innerHTML=`<div class="notice ${error?"error":ok?"ok":""}">${escapeHtml(text)}</div>`;
}
function escapeHtml(v=""){return String(v).replace(/[&<>"']/g,m=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#039;"}[m]))}
