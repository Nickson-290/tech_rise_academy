/* TechRise Academy compulsory sign-in and learner onboarding gate */
(function () {
  "use strict";
  const SUPABASE_URL = "https://pcwyvxomogqhjlqssaop.supabase.co";
  const SUPABASE_KEY = "sb_publishable_5PTpCIu5Ys6Ra_mT5SL1lQ__E0YC_7G";
  const TABLE = "student_onboarding_profiles";
  const INTERESTS = ["Web development", "Artificial intelligence", "Game development", "Data and analytics", "Cybersecurity", "UI/UX and digital design", "Robotics and hardware"];
  const escapeHtml = value => String(value ?? "").replace(/[&<>"']/g, ch => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[ch]));
  let db, activeUser, root, chip, busy = false, pendingEmail = "";

  const styles = `
  #tca-access-root{position:fixed;inset:0;z-index:2147483000;display:grid;place-items:center;padding:18px;background:radial-gradient(circle at 85% 0,#3b0b10,transparent 38%),#08090c;overflow:auto;color:#f5f5f6;font:16px/1.55 system-ui,-apple-system,Segoe UI,sans-serif}
  #tca-access-root *{box-sizing:border-box}
  #tca-access-root .tca-shell{width:min(100%,650px);max-height:calc(100dvh - 36px);overflow:auto;background:#15161b;border:1px solid #34353d;border-radius:24px;padding:clamp(22px,4vw,38px);box-shadow:0 25px 90px #0009}
  #tca-access-root .tca-brand{font-weight:950;letter-spacing:-.045em;color:#f5f5f6;font-size:1rem}
  #tca-access-root .tca-brand span{color:#ef3340}
  #tca-access-root .tca-kicker{margin:20px 0 5px;color:#ff7279;font-size:.73rem;letter-spacing:.15em;text-transform:uppercase;font-weight:850}
  #tca-access-root h1{font-size:clamp(1.8rem,5vw,2.55rem);line-height:1.08;letter-spacing:-.055em;margin:5px 0 12px;color:#202447}
  #tca-access-root p{color:#b9bbc3;margin:8px 0 18px}
  #tca-access-root label{display:block;font-size:.9rem;font-weight:750;margin:14px 0 6px}
  #tca-access-root input[type=email],#tca-access-root input[type=text],#tca-access-root select,#tca-access-root textarea{width:100%;border:1px solid #444650;border-radius:11px;padding:12px 13px;font:inherit;color:#f5f5f6;background:#0e0f13}
  #tca-access-root textarea{min-height:112px;resize:vertical}
  #tca-access-root input:focus,#tca-access-root select:focus,#tca-access-root textarea:focus,#tca-access-root button:focus-visible{outline:3px solid #ef3340;outline-offset:2px}
  #tca-access-root .tca-btn{border:0;border-radius:12px;padding:13px 18px;background:#d71920;color:#fff;font:inherit;font-weight:800;cursor:pointer;width:100%;margin-top:17px}
  #tca-access-root .tca-btn:disabled{opacity:.55;cursor:wait}
  #tca-access-root .tca-options{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:9px;margin-top:8px}
  #tca-access-root .tca-choice{display:flex;align-items:flex-start;gap:9px;border:1px solid #393a43;border-radius:11px;padding:10px;font-size:.88rem;font-weight:550;cursor:pointer;margin:0}
  #tca-access-root .tca-choice input{margin-top:4px;accent-color:#ef3340}
  #tca-access-root .tca-status{border-radius:11px;background:#2a1519;padding:12px 14px;color:#ffdadd;font-size:.9rem;margin-top:14px;overflow-wrap:anywhere}
  #tca-access-root .tca-error{background:#3b171b;color:#ffc4c8}
  #tca-access-root .tca-privacy{font-size:.8rem;color:#aeb1ba;margin-top:13px}
  #tca-account-chip{position:fixed;right:14px;bottom:14px;z-index:2147482000;background:#d71920;color:#fff;border-radius:999px;padding:7px 10px 7px 14px;display:flex;align-items:center;gap:10px;box-shadow:0 5px 22px #20244730;font:12px/1.3 system-ui,-apple-system,Segoe UI,sans-serif;max-width:calc(100vw - 28px)}
  #tca-account-chip span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:190px}
  #tca-account-chip button{border:1px solid #ffffff55;background:#ffffff18;color:#fff;border-radius:999px;padding:6px 9px;font:inherit;font-weight:750;cursor:pointer}
  @media(max-width:520px){#tca-access-root{padding:10px}#tca-access-root .tca-shell{max-height:calc(100dvh - 20px);border-radius:18px;padding:20px}.tca-options{grid-template-columns:1fr!important}#tca-account-chip{right:8px;bottom:8px}}
  `;
  function addStyle() {
    if (document.getElementById("tca-access-styles")) return;
    const style = document.createElement("style"); style.id = "tca-access-styles"; style.textContent = styles; document.head.appendChild(style);
  }
  function ensureRoot() {
    if (root) return root;
    root = document.createElement("div"); root.id = "tca-access-root"; root.setAttribute("role","dialog"); root.setAttribute("aria-modal","true");
    document.body.appendChild(root);
    document.documentElement.setAttribute("data-tca-access","ready");
    return root;
  }
  function renderLogin(message, isError) {
    const node = ensureRoot();
    node.innerHTML = '<section class="tca-shell" aria-labelledby="tca-title"><div class="tca-brand">TECH<span>RISE</span> ACADEMY</div><div class="tca-kicker">Your 12-week journey starts here</div><h1 id="tca-title">Welcome to TechRise.</h1><p>Enter your email and we will send you a six-digit sign-in code. No password to create or remember.</p><form id="tca-login-form"><label for="tca-email">Email address</label><input id="tca-email" name="email" type="email" autocomplete="email" placeholder="you@example.com" required maxlength="254"><button class="tca-btn" id="tca-login-submit" type="submit">Send me a code</button></form><form id="tca-otp-form" hidden><label for="tca-otp-code">Six-digit email code</label><input id="tca-otp-code" name="token" type="text" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]{6}" maxlength="6" placeholder="000000" required><button class="tca-btn" id="tca-verify-submit" type="submit">Verify code and continue</button><button id="tca-change-email" type="button" style="display:block;margin:12px auto 0;border:0;background:transparent;color:#b91c1c;text-decoration:underline;cursor:pointer">Use a different email</button><button id="tca-resend-code" type="button" style="display:block;margin:10px auto 0;border:0;background:transparent;color:#b91c1c;text-decoration:underline;cursor:pointer">Resend code</button></form><div class="tca-status" id="tca-login-status" hidden></div><div class="tca-privacy">Your email secures your learner account. Your profile and learning progress are private.</div></section>';
    const status=node.querySelector("#tca-login-status");
    if(message){status.hidden=false;status.className="tca-status"+(isError?" tca-error":"");status.textContent=message;}
    node.querySelector("#tca-login-form").addEventListener("submit",sendEmailOtp);
    node.querySelector("#tca-otp-form").addEventListener("submit",verifyEmailOtp);
    node.querySelector("#tca-change-email").addEventListener("click",function(){pendingEmail="";node.querySelector("#tca-otp-form").hidden=true;node.querySelector("#tca-login-form").hidden=false;node.querySelector("#tca-otp-code").value="";status.hidden=true;node.querySelector("#tca-email").focus();});
    node.querySelector("#tca-resend-code").addEventListener("click",resendEmailOtp);
    node.querySelector("#tca-email").focus();
  }
  function showOtpStatus(message,isError){const status=root&&root.querySelector("#tca-login-status");if(!status)return;status.hidden=false;status.className="tca-status"+(isError?" tca-error":"");status.textContent=message;}
  function otpErrorMessage(error){const m=String(error&&error.message||"").toLowerCase(),code=String(error&&error.code||"").toLowerCase();if(Number(error&&error.status)===429||code.includes("rate_limit")||/too many requests|rate limit/.test(m))return "Too many code requests. Please wait about a minute before trying again.";if(/expired|otp_expired/.test(m))return "That code has expired. Request a new code and try again.";if(/invalid.*(otp|token)|otp.*invalid|token.*invalid/.test(m))return "That code is not correct. Check the six digits in your email and try again.";if(/failed to fetch|network|load failed/.test(m))return "We could not reach the email sign-in service. Check your internet connection and try again.";return "We could not complete email sign-in. The email service may need configuration. Please try again later.";}
  async function sendEmailOtp(event){if(event)event.preventDefault();if(busy)return;if(!db||!db.auth||typeof db.auth.signInWithOtp!=="function"){showOtpStatus("The secure email sign-in service is still loading. Wait a few seconds and try again.",true);return;}const email=String(root.querySelector("#tca-email").value||"").trim().toLowerCase();if(!email)return;const button=root.querySelector("#tca-login-submit");busy=true;button.disabled=true;button.textContent="Sending code…";showOtpStatus("Requesting a secure sign-in code…",false);try{const result=await db.auth.signInWithOtp({email:email,options:{shouldCreateUser:true}});if(result.error)throw result.error;pendingEmail=email;root.querySelector("#tca-login-form").hidden=true;root.querySelector("#tca-otp-form").hidden=false;root.querySelector("#tca-otp-code").focus();showOtpStatus("A six-digit code has been requested. Check your inbox and spam folder.",false);}catch(error){showOtpStatus(otpErrorMessage(error),true);}finally{busy=false;if(button){button.disabled=false;button.textContent="Send me a code";}}}
  async function resendEmailOtp(){if(busy||!pendingEmail)return;const button=root.querySelector("#tca-resend-code");busy=true;button.disabled=true;button.textContent="Sending…";try{const result=await db.auth.signInWithOtp({email:pendingEmail,options:{shouldCreateUser:true}});if(result.error)throw result.error;showOtpStatus("A new code has been requested. Check your inbox. Only the latest code will work.",false);}catch(error){showOtpStatus(otpErrorMessage(error),true);}finally{busy=false;button.disabled=false;button.textContent="Resend code";}}
  async function verifyEmailOtp(event){event.preventDefault();if(busy)return;const token=String(root.querySelector("#tca-otp-code").value||"").trim();if(!/^\d{6}$/.test(token)){showOtpStatus("Enter the six-digit code from your email.",true);return;}const button=root.querySelector("#tca-verify-submit");busy=true;button.disabled=true;button.textContent="Verifying…";showOtpStatus("Verifying your email code securely…",false);try{const result=await db.auth.verifyOtp({email:pendingEmail,token:token,type:"email"});if(result.error)throw result.error;if(!result.data||!result.data.session||!result.data.session.user)throw new Error("No learner session was returned.");showOtpStatus("Email verified. Preparing your learner account…",false);await handleSession(result.data.session);}catch(error){showOtpStatus(otpErrorMessage(error),true);}finally{busy=false;if(button){button.disabled=false;button.textContent="Verify code and continue";}}}
  function renderOnboarding(user) {
    const node=ensureRoot();
    const options=INTERESTS.map((name,i)=>`<label class="tca-choice"><input type="checkbox" name="interest_areas" value="${escapeHtml(name)}"><span>${escapeHtml(name)}</span></label>`).join("");
    node.innerHTML=`<section class="tca-shell" aria-labelledby="tca-onboard-title">
      <div class="tca-brand">TECH<span>RISE</span> ACADEMY</div>
      <div class="tca-kicker">Learner welcome questionnaire · 12 weeks</div>
      <h1 id="tca-onboard-title">Let's get to know you.</h1>
      <p>Before you enter, tell us a little about yourself and what you want to achieve. Your answers help us understand our learners and improve the programme.</p>
      <form id="tca-onboarding-form">
        <label for="tca-name">1. What should we call you?</label>
        <input id="tca-name" name="preferred_name" type="text" maxlength="60" autocomplete="given-name" placeholder="Your preferred name" required>
        <label for="tca-class">2. Which class are you in?</label>
        <select id="tca-class" name="school_class" required><option value="">Choose your class</option><option value="SS1">SS1</option><option value="SS2">SS2</option><option value="SS3">SS3</option></select>
        <label for="tca-age">3. Which age range are you in?</label>
        <select id="tca-age" name="age_range" required><option value="">Choose your age range</option><option value="13–15">13–15</option><option value="16–17">16–17</option><option value="18+">18 or older</option></select>
        <label>4. Which areas are you most interested in? Choose 1–5.</label>
        <div class="tca-options">        <div class="tca-options">${options}</div>
        <label for="tca-experience">5. How would you describe your current technology experience?</label>
        <select id="tca-experience" name="experience_level" required>
          <option value="">Choose one</option><option>Complete beginner</option><option>Know a little</option><option>Have built a few things</option><option>Already build projects</option>
        </select>
        <label for="tca-goal">6. What do you aim to achieve by the end of these 12 weeks?</label>
        <textarea id="tca-goal" name="twelve_week_goal" minlength="20" maxlength="1000" required placeholder="For example: I want to learn web development, build and publish my first working website, and feel confident explaining how it works."></textarea>
        <button class="tca-btn" id="tca-onboarding-submit" type="submit">Save my answers and enter TechRise</button>
        <div class="tca-status" id="tca-onboarding-status" hidden></div>
      </form>
      <div class="tca-privacy">Your answers are saved to your private TechRise learner profile. They are not displayed on public pages. You can sign out at any time.</div>
    </section>`;
    node.querySelector("#tca-onboarding-form").addEventListener("submit", saveOnboarding);
  }
  async function saveOnboarding(event) {
    event.preventDefault(); if(busy||!activeUser) return;
    const form=event.currentTarget, values=new FormData(form);
    const interests=values.getAll("interest_areas");
    const status=root.querySelector("#tca-onboarding-status"), button=root.querySelector("#tca-onboarding-submit");
    if(interests.length<1||interests.length>5){status.hidden=false;status.className="tca-status tca-error";status.textContent="Choose between one and five interest areas.";return;}
    const goal=String(values.get("twelve_week_goal")||"").trim();
    if(goal.length<20){status.hidden=false;status.className="tca-status tca-error";status.textContent="Please write at least 20 characters about your 12-week goal.";return;}
    const payload={
      user_id:activeUser.id,
      preferred_name:String(values.get("preferred_name")||"").trim(),
      school_class:String(values.get("school_class")||""),
      age_range:String(values.get("age_range")||""),
      learner_role:"Student",
      interest_areas:interests,
      experience_level:String(values.get("experience_level")||""),
      twelve_week_goal:goal,
      updated_at:new Date().toISOString(),
      onboarding_completed_at:new Date().toISOString()
    };
    busy=true;button.disabled=true;button.textContent="Saving your learner profile…";status.hidden=false;status.className="tca-status";status.textContent="Saving your answers securely…";
    const {error}=await db.from(TABLE).upsert(payload,{onConflict:"user_id"});
    busy=false;button.disabled=false;button.textContent="Save my answers and enter TechRise";
    if(error){status.className="tca-status tca-error";status.textContent="We couldn't save your answers: "+error.message+" Please try again.";return;}
    await syncFeatureProgress();
    closeGate(payload.preferred_name,activeUser.email);
  }
  const featureForKey = key => key.startsWith("techrise-lab-") ? "coding-lab-projects" : key === "techrise-skills-check-v1" ? "skills-check" : key === "techrise-community-project-v1" ? "community-challenge" : (key === "techrise-days" || key === "techrise-completed") ? "ai-tutor-progress" : key === "techrise-mastery-v1" ? null : (key.startsWith("techrise-flow-") || key.startsWith("techrise-flow-quiz-bank-day-")) ? "daily-classroom-support" : ["techrise-daily-assessments-v2","techrise-classroom-conversations-v1","techrise-journal-v1","techrise-last-lesson"].includes(key) ? "curriculum-local-progress" : key === "techrise-student-showcase-v1" ? "project-showcase-drafts" : null;
  let progressCache = {}, progressUserId = null, progressSaveTimer = null, storagePatched = false;
  function localFeaturePayload(feature) {
    const payload = {};
    for (let i=0;i<localStorage.length;i++) {
      const key=localStorage.key(i);
      if (key && featureForKey(key)===feature) payload[key]=localStorage.getItem(key);
    }
    return payload;
  }
  async function persistFeature(feature) {
    if (!activeUser || !db || progressUserId!==activeUser.id) return;
    const payload=progressCache[feature]||{};
    const {error}=await db.from("student_feature_progress").upsert({user_id:activeUser.id,feature_key:feature,payload,updated_at:new Date().toISOString()},{onConflict:"user_id,feature_key"});
    if(error) console.warn("TechRise progress sync:",feature,error.message);
  }
  function queueFeatureSave(feature) {
    if(progressSaveTimer) clearTimeout(progressSaveTimer);
    progressSaveTimer=setTimeout(()=>{persistFeature(feature).catch(()=>{});},450);
  }
  function installProgressSync() {
    if(storagePatched || !window.Storage) return;
    storagePatched=true;
    const nativeSet=Storage.prototype.setItem, nativeRemove=Storage.prototype.removeItem;
    Storage.prototype.setItem=function(key,value) {
      nativeSet.call(this,key,value);
      if(this===window.localStorage){const feature=featureForKey(String(key));if(feature&&progressUserId===activeUser?.id){progressCache[feature]=progressCache[feature]||{};progressCache[feature][String(key)]=String(value);queueFeatureSave(feature);}}
    };
    Storage.prototype.removeItem=function(key) {
      nativeRemove.call(this,key);
      if(this===window.localStorage){const feature=featureForKey(String(key));if(feature&&progressUserId===activeUser?.id){progressCache[feature]=progressCache[feature]||{};delete progressCache[feature][String(key)];queueFeatureSave(feature);}}
    };
  }
  async function syncFeatureProgress() {
    if(!activeUser || !db) return;
    const ownerKey="tca-progress-owner";
    const previousOwner=localStorage.getItem(ownerKey);
    if(previousOwner && previousOwner!==activeUser.id){
      for(let i=localStorage.length-1;i>=0;i--){const key=localStorage.key(i);if(key&&featureForKey(key))localStorage.removeItem(key);}
      progressCache={};
    }
    const {data,error}=await db.from("student_feature_progress").select("feature_key,payload").eq("user_id",activeUser.id);
    if(error){console.warn("TechRise account progress could not be loaded:",error.message);installProgressSync();return;}
    const remote={};(data||[]).forEach(row=>{remote[row.feature_key]=row.payload&&typeof row.payload==="object"&&!Array.isArray(row.payload)?row.payload:{};});
    progressUserId=activeUser.id;
    const features=["coding-lab-projects","skills-check","community-challenge","ai-tutor-progress","curriculum-local-progress","daily-classroom-support","project-showcase-drafts"];
    let remoteChanged=false;
    progressCache={};
    for(const feature of features){
      if(Object.prototype.hasOwnProperty.call(remote,feature)){
        progressCache[feature]={...remote[feature]};
        Object.entries(remote[feature]).forEach(([key,value])=>{if(featureForKey(key)===feature&&typeof value==="string"&&localStorage.getItem(key)!==value){remoteChanged=true;localStorage.setItem(key,value);}});
        for(let i=localStorage.length-1;i>=0;i--){const key=localStorage.key(i);if(key&&featureForKey(key)===feature&&!Object.prototype.hasOwnProperty.call(remote[feature],key)){remoteChanged=true;localStorage.removeItem(key);}}
      } else {
        progressCache[feature]=localFeaturePayload(feature);
        if(Object.keys(progressCache[feature]).length) await persistFeature(feature);
      }
    }
    progressUserId=activeUser.id;
    localStorage.setItem(ownerKey,activeUser.id);
    installProgressSync();
    if(remoteChanged) window.location.reload();
  }
  function closeGate(name,email) {
    const greeting=document.getElementById("home-greeting");
    if(greeting) greeting.textContent="Hi, "+(name||"there")+"!";
    if(root){root.remove();root=null;}
    if(!chip){
      chip=document.createElement("div");chip.id="tca-account-chip";
      chip.innerHTML='<span id="tca-account-label"></span><button type="button" <button type="button" id="tca-sign-out">Sign out</button>';
      document.body.appendChild(chip);
      chip.querySelector("#tca-sign-out").addEventListener("click",async()=>{const {error}=await db.auth.signOut();if(error)alert("Could not sign out: "+error.message);});
    }
    chip.querySelector("#tca-account-label").textContent=(name||email||"TechRise learner")+" · Email verified";
  }
  let sessionCheckPromise=null, sessionCheckUserId=null;
  async function handleSession(session) {
    if(!session?.user){activeUser=null;sessionCheckPromise=null;sessionCheckUserId=null;renderLogin("Enter your email to receive a secure sign-in code.",false);return;}
    const user=session.user;
    if(sessionCheckPromise && sessionCheckUserId===user.id) return sessionCheckPromise;
    activeUser=user;
    sessionCheckUserId=user.id;
    sessionCheckPromise=(async()=>{
      if(user.app_metadata?.techrise_role==="moderator"){
        ensureRoot();
        closeGate("TechRise Moderator",user.email);
        return;
      }
      const node=ensureRoot();
      node.innerHTML='<section class="tca-shell"><div class="tca-brand">TECH<span>RISE</span> ACADEMY</div><h1>Checking your learner account…</h1><p>One moment while we securely prepare your academy access.</p></section>';
      let profileResult;
      try {
        profileResult=await Promise.race([
          db.from(TABLE).select("preferred_name,school_class,age_range").eq("user_id",user.id).maybeSingle(),
          new Promise((_,reject)=>window.setTimeout(()=>reject(new Error("Learner profile verification timed out. Check your connection and try again.")),15000))
        ]);
      } catch(error) {
        profileResult={data:null,error};
      }
      if(activeUser?.id!==user.id)return;
      const {data,error}=profileResult;
      if(error){
        node.innerHTML='<section class="tca-shell"><div class="tca-brand">TECH<span>RISE</span> ACADEMY</div><h1>We could not verify your learner profile.</h1><p id="tca-profile-error" class="tca-status tca-error"></p><button class="tca-btn" id="tca-retry-profile">Try again</button><button class="tca-btn" id="tca-profile-signout" style="background:#fff;color:#27305f;border:1px solid #e5e0f1">Sign out</button></section>';
        node.querySelector("#tca-profile-error").textContent=error.message;
        node.querySelector("#tca-retry-profile").addEventListener("click",()=>handleSession({user}));
        node.querySelector("#tca-profile-signout").addEventListener("click",()=>db.auth.signOut());
        return;
      }
      if(!data||!data.school_class||!data.age_range){renderOnboarding(user);return;}
      try {
        await Promise.race([
          syncFeatureProgress(),
          new Promise((_,reject)=>window.setTimeout(()=>reject(new Error("Learner progress sync timed out.")),12000))
        ]);
      } catch(error) {
        console.warn("TechRise learner progress sync will retry in the background:",error.message);
        installProgressSync();
      }
      if(activeUser?.id!==user.id)return;
      closeGate(data.preferred_name,user.email);
    })();
    try { await sessionCheckPromise; }
    finally { if(sessionCheckUserId===user.id){sessionCheckPromise=null;sessionCheckUserId=null;} }
  }
  async function loadSupabaseSdk() {
    if (window.supabase && typeof window.supabase.createClient === "function") return window.supabase;
    const sources = [
      "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2",
      "https://unpkg.com/@supabase/supabase-js@2"
    ];
    let lastError = null;
    for (const source of sources) {
      try {
        await new Promise((resolve, reject) => {
          const script = document.createElement("script");
          let settled = false;
          const finish = (error) => {
            if (settled) return;
            settled = true;
            window.clearTimeout(timer);
            script.onload = null;
            script.onerror = null;
            if (error) { script.remove(); reject(error); }
            else if (window.supabase && typeof window.supabase.createClient === "function") resolve();
            else { script.remove(); reject(new Error("The authentication library loaded without its client API.")); }
          };
          const timer = window.setTimeout(() => finish(new Error("Authentication library request timed out.")), 15000);
          script.async = true;
          script.crossOrigin = "anonymous";
          script.dataset.tcaSupabase = "true";
          script.onload = () => finish();
          script.onerror = () => finish(new Error("Could not load authentication library from " + new URL(source).hostname));
          script.src = source;
          document.head.appendChild(script);
        });
        return window.supabase;
      } catch (error) { lastError = error; }
    }
    throw lastError || new Error("Authentication library unavailable.");
  }

  async function init() {
    addStyle();
    if (root) return;
    try {
      await loadSupabaseSdk();
      if (!db && window.TCASupabaseClient?.auth?.getSession) db = window.TCASupabaseClient;
      if (!db) {
        const sharedStorageKey = "techrise-academy-auth-v1";
        if (!window.localStorage.getItem(sharedStorageKey)) {
          const legacySession = window.localStorage.getItem("sb-pcwyvxomogqhjlqssaop-auth-token");
          if (legacySession) {
            try { JSON.parse(legacySession); window.localStorage.setItem(sharedStorageKey, legacySession); }
            catch (_) { console.warn("[TechRise auth] Ignored malformed legacy session."); }
          }
        }
        db = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY, {
          auth: {
            persistSession: true,
            autoRefreshToken: true,
            detectSessionInUrl: true,
            storage: window.localStorage,
            storageKey: "techrise-academy-auth-v1"
          },
          global: { headers: { "X-Client-Info": "techrise-academy-web" } }
        });
      }
      window.TCASupabaseClient = db;
      if (!db || !db.auth || typeof db.auth.getSession !== "function" || typeof db.auth.signInWithOtp !== "function" || typeof db.auth.verifyOtp !== "function") {
        db = null;
        throw new Error("The authentication client did not initialize correctly.");
      }
    } catch (error) {
      renderLogin("We couldn't load the secure sign-in service. Check your internet connection, then refresh this page. If the problem continues, try another network.", true);
      if (window.TCARuntime?.report) window.TCARuntime.report("auth.initialization", error);
      return;
    }
    window.techriseFetchAI = async function(path, body) {
      if (!/^\/api\/(tutor|assessment|assess-project)$/.test(path)) throw new Error("Invalid TechRise AI route.");
      const {data,error}=await db.auth.getSession();
      if(error || !data.session?.access_token) {
        const authError=new Error("Your sign-in session has expired. Please sign in again.");
        authError.code="TCA_AUTH_REQUIRED";
        throw authError;
      }
      const controller=new AbortController();
      const timeoutMs=path==="/api/tutor"?35000:70000;
      const timeout=setTimeout(()=>controller.abort(),timeoutMs);
      try {
        return await fetch("https://techrise-ai-tutor.altigoalt.workers.dev"+path,{
          method:"POST",
          headers:{"Content-Type":"text/plain;charset=UTF-8","Authorization":"Bearer "+data.session.access_token},
          body:JSON.stringify(body),
          cache:"no-store",
          signal:controller.signal
        });
      } catch(error) {
        if(controller.signal.aborted) {
          const timeoutError=new Error(path==="/api/tutor"?"The AI teacher took too long to respond. Please try again.":"The AI service took too long to respond. Please try again.");
          timeoutError.code="TCA_AI_TIMEOUT";
          throw timeoutError;
        }
        throw error;
      } finally {
        clearTimeout(timeout);
      }
    };
    db.auth.onAuthStateChange((_event,session)=>{setTimeout(()=>handleSession(session),0);});
    const {data,error}=await db.auth.getSession();
    if(error){renderLogin("We couldn't restore your sign-in session. Please sign in again.",true);return;}
    await handleSession(data.session);
  }
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init,{once:true});else init();
})();