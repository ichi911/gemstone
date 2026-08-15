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

const preview = [
  {name:"Quartz",max_per_user:1,required_points:300,daily_points:20,expiration_days:25},
  {name:"Amethyst",max_per_user:2,required_points:500,daily_points:25,expiration_days:30},
  {name:"Citrine",max_per_user:2,required_points:1000,daily_points:32,expiration_days:50},
  {name:"Topaz",max_per_user:5,required_points:2000,daily_points:63,expiration_days:50},
  {name:"Garnet",max_per_user:5,required_points:3000,daily_points:64,expiration_days:50},
  {name:"Aquamarine",max_per_user:5,required_points:5000,daily_points:157,expiration_days:50},
  {name:"Emerald",max_per_user:5,required_points:7500,daily_points:188,expiration_days:100},
  {name:"Sapphire",max_per_user:5,required_points:10000,daily_points:250,expiration_days:100},
  {name:"Ruby",max_per_user:3,required_points:15000,daily_points:375,expiration_days:100},
  {name:"Diamond",max_per_user:3,required_points:25000,daily_points:500,expiration_days:120},
  {name:"Black Diamond",max_per_user:3,required_points:35000,daily_points:700,expiration_days:120}
];

const photoFiles = {
  "Quartz":"Quartz Crystal.jpg",
  "Amethyst":"Amethyst Quarz J23-K32 1.jpg",
  "Citrine":"Citrine (GeoDIL number - 1785).jpg",
  "Topaz":"Blue oval topaz - Burke Museum 01.jpg",
  "Garnet":"GarnetEZ.jpg",
  "Aquamarine":"Aquamarin-G-EmpireTheWorldOfGems.jpg",
  "Emerald":"Cut Emerald.jpg",
  "Sapphire":"Sapphire Gem.jpg",
  "Ruby":"Ruby gem.JPG",
  "Diamond":"Round Brilliant Cut Diamond.jpg",
  "Black Diamond":"Black Diamond.JPG"
};

function photoUrl(name){
  const file = photoFiles[name];
  if (!file) return "";
  return `https://commons.wikimedia.org/wiki/Special:Redirect/file/${encodeURIComponent(file)}?width=700`;
}

document.addEventListener("click", event => {
  const route = event.target.closest("[data-route]")?.dataset.route;
  if (route) render(route);
});

if (supabase){
  const {data} = await supabase.auth.getSession();
  session = data.session;
  supabase.auth.onAuthStateChange((_event,newSession)=>{
    session = newSession;
    if (!session){
      profile = null;
      membership = null;
      wallet = null;
    }
  });
}

await render("gemstone");

async function render(route){
  document.querySelectorAll("[data-nav]").forEach(btn=>{
    btn.classList.toggle("active",btn.dataset.nav===route);
  });

  window.scrollTo({top:0,behavior:"smooth"});

  if(route==="home") return renderHome();
  if(route==="gemstone") return renderGemstones();
  if(route==="faq") return renderFaq();
  if(route==="account") return renderAccount();
}

function renderHome(){
  app.innerHTML=`
    <section class="membership-hero">
      <div>
        <p class="eyebrow">Gemstone Membership</p>
        <h1>Collect daily.<br>Build your Gemstone.</h1>
        <p class="lead">Choose from 11 membership levels. Register, collect your daily points and track your progress in one place.</p>
        <div class="action-row" style="max-width:420px;margin-top:20px">
          <button class="primary-btn" data-route="gemstone">View Gemstones</button>
          <button class="secondary-btn" data-route="account">${session?"My Account":"Register / Login"}</button>
        </div>
      </div>
      ${heroStats()}
    </section>
  `;
}

function heroStats(){
  return `
    <div class="hero-stats">
      <div class="hero-stat"><span class="icon">◇</span><strong>11</strong><small>Levels</small></div>
      <div class="hero-stat"><span class="icon">☆</span><strong>Daily</strong><small>Points</small></div>
      <div class="hero-stat"><span class="icon">▣</span><strong>Varied</strong><small>Expires</small></div>
      <div class="hero-stat"><span class="icon">♢</span><strong>Secure</strong><small>System</small></div>
    </div>
  `;
}

async function renderGemstones(){
  let stones = [];

  if(session && supabase){
    const {data,error}=await supabase
      .from("gemstones")
      .select("*")
      .eq("is_active",true)
      .order("sort_order");

    if(!error) stones=data||[];
  }

  if(!stones.length) stones=preview;

  app.innerHTML=`
    <section>
      <div class="membership-hero">
        <div>
          <p class="eyebrow">11 Levels</p>
          <h2>Gemstone Memberships</h2>
          <p class="lead">Choose a Gemstone membership and collect points daily.</p>
        </div>
        ${heroStats()}
      </div>

      <div class="membership-grid">
        ${stones.map((stone,index)=>stoneCard(stone,index)).join("")}
      </div>
    </section>
  `;

  document.querySelectorAll(".choose-stone").forEach(btn=>{
    btn.addEventListener("click",()=>chooseStone(btn.dataset.id));
  });
}

function stoneCard(s,index){
  const canChoose = session && s.id;
  const required=Number(s.required_points||0).toLocaleString();
  const daily=Number(s.daily_points||0).toLocaleString();
  const max=Number(s.max_per_user||1);
  const expires=Number(s.expiration_days||0);

  return `
    <article class="gem-card">
      <span class="level-badge level-${index+1}">Level ${index+1}</span>

      <div class="gem-photo-area">
        <img
          class="gem-photo"
          src="${photoUrl(s.name)}"
          alt="${escapeHtml(s.name)} gemstone"
          loading="lazy"
          referrerpolicy="no-referrer"
          onerror="this.style.display='none'"
        />
      </div>

      <h3 class="gem-name">${escapeHtml(s.name)}</h3>
      <p class="gem-desc">${escapeHtml(s.description||`${s.name} membership`)}</p>

      <div class="metrics">
        <div class="metric"><span class="metric-icon">♙</span><span>Max per user</span><strong>${max}</strong></div>
        <div class="metric"><span class="metric-icon">◎</span><span>Required</span><strong>${required}</strong></div>
        <div class="metric"><span class="metric-icon">☆</span><span>Daily</span><strong>+${daily}</strong></div>
        <div class="metric"><span class="metric-icon">▣</span><span>Expires</span><strong>${expires} days</strong></div>
      </div>

      ${
        canChoose
        ? `<button class="choose-btn choose-stone" data-id="${s.id}">Choose Gemstone ›</button>`
        : `<button class="choose-btn" data-route="account">Register to Unlock ›</button>`
      }
    </article>
  `;
}

function renderFaq(){
  app.innerHTML=`
    <section class="faq" style="max-width:850px;margin:0 auto">
      <p class="eyebrow">Help Center</p>
      <h2>Frequently Asked Questions</h2>
      <p class="lead">Everything you need to know about membership, daily points and your wallet.</p>

      <details open><summary>How do I collect points?</summary><p class="muted">Login to your Account and tap Collect Today's Points. You can claim once per Manila calendar day.</p></details>
      <details><summary>What does Required mean?</summary><p class="muted">Required is the total number of points needed to complete that Gemstone's collection target.</p></details>
      <details><summary>What does Max per user mean?</summary><p class="muted">This is the maximum membership quantity configured for that Gemstone level.</p></details>
      <details><summary>When does membership expire?</summary><p class="muted">After the required point target is reached, the membership becomes active and its expiration period begins.</p></details>
      <details><summary>How does the wallet work?</summary><p class="muted">Deposit and withdrawal actions currently submit wallet requests. Real payment processing should be connected separately before production use.</p></details>
    </section>
  `;
}

async function renderAccount(){
  if(!configured){
    app.innerHTML=`<section class="panel" style="max-width:620px;margin:0 auto"><p class="eyebrow">Setup Required</p><h2>Supabase not connected</h2><div class="notice error">Keep your existing config.js containing your Supabase Project URL and publishable/anon key.</div></section>`;
    return;
  }

  if(!session) return renderAuth();

  await loadAccountData();

  const required=Number(membership?.gemstones?.required_points||0);
  const points=Number(membership?.points||0);
  const daily=Number(membership?.gemstones?.daily_points||0);
  const pct=required?Math.min(100,Math.round(points/required*100)):0;

  app.innerHTML=`
    <section>
      <p class="eyebrow">Member Account</p>
      <h2>Hello, ${escapeHtml(profile?.name||"Member")}</h2>
      <p class="lead">Manage your wallet, membership and daily collection.</p>

      <div class="account-grid">
        <article class="panel">
          <span class="tag">Wallet</span>
          <p class="muted small">Available balance</p>
          <div class="balance">₱${Number(wallet?.balance||0).toLocaleString(undefined,{minimumFractionDigits:2,maximumFractionDigits:2})}</div>
          <div class="action-row">
            <button class="primary-btn" id="depositBtn">＋ Deposit</button>
            <button class="secondary-btn" id="withdrawBtn">－ Withdraw</button>
          </div>
          <div id="walletMsg"></div>
        </article>

        <article class="panel">
          <span class="tag">My Membership</span>
          ${
            membership ? `
              <div style="display:flex;align-items:center;gap:13px">
                <img src="${photoUrl(membership.gemstones?.name)}" alt="" style="width:64px;height:64px;object-fit:contain;border-radius:12px;background:#07121b">
                <div>
                  <h3 style="font-size:1.35rem;margin-bottom:3px">${escapeHtml(membership.gemstones?.name||"Gemstone")}</h3>
                  <span class="muted small">${escapeHtml(membership.status||"collecting")}</span>
                </div>
              </div>

              <div style="margin-top:18px;display:flex;justify-content:space-between;gap:10px">
                <strong>${points.toLocaleString()} points</strong>
                <span class="muted small">${required.toLocaleString()} required</span>
              </div>
              <div class="progress"><div class="progress-fill" style="width:${pct}%"></div></div>
              <div style="display:flex;justify-content:space-between;gap:10px">
                <span class="muted small">${pct}% complete</span>
                <span class="muted small">${membership.gemstones?.expiration_days||0} days</span>
              </div>

              <div class="claim-box">
                <strong>+${daily.toLocaleString()} points available daily</strong>
                <p class="muted small">Collect once per Manila calendar day.</p>
                <button class="primary-btn" id="claimBtn">Collect Today's Points</button>
                <div id="claimMsg"></div>
              </div>
            ` : `
              <h3>No Gemstone selected</h3>
              <p class="muted">Choose one of the 11 memberships to begin collecting points.</p>
              <button class="primary-btn" data-route="gemstone">Choose Gemstone</button>
            `
          }
        </article>

        <article class="panel profile-panel">
          <span class="tag">Profile</span>
          <div class="profile-line"><span>Name</span><strong>${escapeHtml(profile?.name||"Member")}</strong></div>
          <div class="profile-line"><span>Mobile</span><strong>${escapeHtml(profile?.mobile_number||"—")}</strong></div>
          <div class="profile-line"><span>Email</span><strong style="text-align:right;word-break:break-all">${escapeHtml(profile?.email||session.user.email||"")}</strong></div>
          <button class="ghost-btn" id="logoutBtn" style="margin-top:14px">Logout</button>
        </article>
      </div>
    </section>
  `;

  document.querySelector("#logoutBtn")?.addEventListener("click",async()=>{
    await supabase.auth.signOut();
    session=null;
    render("home");
  });
  document.querySelector("#claimBtn")?.addEventListener("click",claimPoints);
  document.querySelector("#depositBtn")?.addEventListener("click",()=>walletRequest("deposit"));
  document.querySelector("#withdrawBtn")?.addEventListener("click",()=>walletRequest("withdraw"));
}

function renderAuth(){
  app.innerHTML=`
    <section style="max-width:540px;margin:0 auto">
      <p class="eyebrow">Member Access</p>
      <h2>Welcome to Gemstone</h2>
      <p class="lead">Register to unlock all 11 membership levels and start collecting points.</p>

      <div class="tabs">
        <button id="registerTab" class="active">Register</button>
        <button id="loginTab">Login</button>
      </div>
      <div class="panel" id="authPanel"></div>
    </section>
  `;

  const reg=document.querySelector("#registerTab");
  const login=document.querySelector("#loginTab");

  reg.onclick=()=>{
    reg.classList.add("active");login.classList.remove("active");renderRegisterForm();
  };
  login.onclick=()=>{
    login.classList.add("active");reg.classList.remove("active");renderLoginForm();
  };
  renderRegisterForm();
}

function renderRegisterForm(){
  document.querySelector("#authPanel").innerHTML=`
    <h3>Create Account</h3>
    <form id="registerForm">
      <label>Name</label><input name="name" autocomplete="name" required>
      <label>Mobile Number</label><input name="mobile" inputmode="tel" autocomplete="tel" required>
      <label>Email</label><input name="email" type="email" autocomplete="email" required>
      <label>Password</label><input name="password" type="password" minlength="6" autocomplete="new-password" required>
      <button class="primary-btn" style="margin-top:17px">Create Account</button>
      <div id="authMsg"></div>
    </form>
  `;
  document.querySelector("#registerForm").onsubmit=register;
}

function renderLoginForm(){
  document.querySelector("#authPanel").innerHTML=`
    <h3>Login</h3>
    <form id="loginForm">
      <label>Email</label><input name="email" type="email" autocomplete="email" required>
      <label>Password</label><input name="password" type="password" autocomplete="current-password" required>
      <button class="primary-btn" style="margin-top:17px">Login</button>
      <div id="authMsg"></div>
    </form>
  `;
  document.querySelector("#loginForm").onsubmit=login;
}

async function register(e){
  e.preventDefault();
  const form=new FormData(e.target);
  setMsg("Creating your account...");

  const {data,error}=await supabase.auth.signUp({
    email:form.get("email"),
    password:form.get("password"),
    options:{data:{name:form.get("name"),mobile_number:form.get("mobile")}}
  });

  if(error)return setMsg(error.message,true);
  if(data.session){session=data.session;return renderAccount();}
  setMsg("Registration successful. Check your email if confirmation is enabled.",false,true);
}

async function login(e){
  e.preventDefault();
  const form=new FormData(e.target);
  setMsg("Signing in...");

  const {data,error}=await supabase.auth.signInWithPassword({
    email:form.get("email"),password:form.get("password")
  });

  if(error)return setMsg(error.message,true);
  session=data.session;
  renderAccount();
}

async function loadAccountData(){
  const uid=session.user.id;
  const [{data:p},{data:w},{data:m}]=await Promise.all([
    supabase.from("profiles").select("*").eq("id",uid).maybeSingle(),
    supabase.from("wallets").select("*").eq("user_id",uid).maybeSingle(),
    supabase.from("memberships").select("*, gemstones(*)").eq("user_id",uid).in("status",["collecting","active"]).order("created_at",{ascending:false}).limit(1).maybeSingle()
  ]);
  profile=p;wallet=w;membership=m;
}

async function chooseStone(stoneId){
  if(!session)return render("account");

  if(!confirm("Start this Gemstone membership? Your current collecting/active membership will be replaced."))return;

  const {error}=await supabase.rpc("start_membership",{p_gemstone_id:stoneId});
  if(error)return alert(error.message);
  renderAccount();
}

async function claimPoints(){
  const btn=document.querySelector("#claimBtn");
  if(!btn)return;

  btn.disabled=true;
  btn.textContent="Collecting...";

  const {data,error}=await supabase.rpc("claim_daily_points");
  const el=document.querySelector("#claimMsg");

  if(error){
    el.innerHTML=`<div class="notice error">${escapeHtml(error.message)}</div>`;
    btn.disabled=false;
    btn.textContent="Collect Today's Points";
    return;
  }

  el.innerHTML=`<div class="notice ok">Collected +${data} points.</div>`;
  await loadAccountData();
  setTimeout(()=>renderAccount(),750);
}

async function walletRequest(type){
  const raw=prompt(`Enter ${type} amount:`);
  if(raw===null)return;
  const amount=Number(raw);

  if(!Number.isFinite(amount)||amount<=0){
    alert("Enter a valid amount.");
    return;
  }

  const {error}=await supabase.from("wallet_requests").insert({
    user_id:session.user.id,type,amount,status:"pending"
  });

  const el=document.querySelector("#walletMsg");
  el.innerHTML=error
    ? `<div class="notice error">${escapeHtml(error.message)}</div>`
    : `<div class="notice ok">${type==="deposit"?"Deposit":"Withdrawal"} request submitted for ₱${amount.toLocaleString()}.</div>`;
}

function setMsg(text,error=false,ok=false){
  const el=document.querySelector("#authMsg");
  if(!el)return;
  el.innerHTML=`<div class="notice ${error?"error":ok?"ok":""}">${escapeHtml(text)}</div>`;
}

function escapeHtml(value=""){
  return String(value).replace(/[&<>"']/g,char=>({
    "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#039;"
  })[char]);
}
