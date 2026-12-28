/* TechRise Academy compulsory sign-in and learner onboarding gate */
(function () {
  "use strict";
  const SUPABASE_URL = "https://pcwyvxomogqhjlqssaop.supabase.co";
  const SUPABASE_KEY = "sb_publishable_5PTpCIu5Ys6Ra_mT5SL1lQ__E0YC_7G";
  const TABLE = "student_onboarding_profiles";
  const INTERESTS = ["Web development", "Artificial intelligence", "Game development", "Data and analytics", "Cybersecurity", "UI/UX and digital design", "Robotics and hardware"];
  const escapeHtml = value => String(value ?? "").replace(/[&<>"']/g, ch => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[ch]));
  let db, activeUser, root, chip, busy = false, forcePasswordChange = false, recoveryFlowActive = false, pendingEmail = "";
  const PRODUCTION_REDIRECT = "https://nickson-290.github.io/tech_rise_academy/";

  const styles = `
  #tca-access-root{position:fixed;inset:0;z-index:2147483000;display:grid;place-items:center;padding:18px;background:radial-gradient(circle at 85% 0,#e8e0ff,transparent 38%),#f5f2ff;overflow:auto;color:#202447;font:16px/1.55 system-ui,-apple-system,Segoe UI,sans-serif}
  #tca-access-root *{box-sizing:border-box}
  #tca-access-root .tca-shell{width:min(100%,650px);max-height:calc(100dvh - 36px);overflow:auto;background:#fff;border:1px solid #e5e0f1;border-radius:24px;padding:clamp(22px,4vw,38px);box-shadow:0 25px 90px #27305f25}
  #tca-access-root .tca-brand{font-weight:950;letter-spacing:-.045em;color:#27305f;font-size:1rem}
  #tca-access-root .tca-brand span{color:#6556a8}
  #tca-access-root .tca-kicker{margin:20px 0 5px;color:#92701f;font-size:.73rem;letter-spacing:.15em;text-transform:uppercase;font-weight:850}
  #tca-access-root h1{font-size:clamp(1.8rem,5vw,2.55rem);line-height:1.08;letter-spacing:-.055em;margin:5px 0 12px;color:#202447}
  #tca-access-root p{color:#68708d;margin:8px 0 18px}
  #tca-access-root label{display:block;font-size:.9rem;font-weight:750;margin:14px 0 6px}
  #tca-access-root input[type=email],#tca-access-root input[type=password],#tca-access-root input[type=text],#tca-access-root select,#tca-access-root textarea{width:100%;border:1px solid #d9d3e8;border-radius:11px;padding:12px 13px;font:inherit;color:#202447;background:#fff}
  #tca-access-root textarea{min-height:112px;resize:vertical}
  #tca-access-root input:focus,#tca-access-root select:focus,#tca-access-root textarea:focus,#tca-access-root button:focus-visible{outline:3px solid #b8a8ee;outline-offset:2px}
  #tca-access-root .tca-btn{border:0;border-radius:12px;padding:13px 18px;background:#27305f;color:#fff;font:inherit;font-weight:800;cursor:pointer;width:100%;margin-top:17px}
  #tca-access-root .tca-btn:disabled{opacity:.55;cursor:wait}
  #tca-access-root .tca-options{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:9px;margin-top:8px}
  #tca-access-root .tca-choice{display:flex;align-items:flex-start;gap:9px;border:1px solid #e5e0f1;border-radius:11px;padding:10px;font-size:.88rem;font-weight:550;cursor:pointer;margin:0}
  #tca-access-root .tca-choice input{margin-top:4px;accent-color:#6556a8}
  #tca-access-root .tca-status{border-radius:11px;background:#f5f2ff;padding:12px 14px;color:#51418d;font-size:.9rem;margin-top:14px;overflow-wrap:anywhere}
  #tca-access-root .tca-error{background:#fff1f0;color:#923d35}
  #tca-access-root .tca-privacy{font-size:.8rem;color:#68708d;margin-top:13px}
  #tca-account-chip{position:fixed;right:14px;bottom:14px;z-index:2147482000;background:#27305f;color:#fff;border-radius:999px;padding:7px 10px 7px 14px;display:flex;align-items:center;gap:10px;box-shadow:0 5px 22px #20244730;font:12px/1.3 system-ui,-apple-system,Segoe UI,sans-serif;max-width:calc(100vw - 28px)}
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
  function setLoginBusy(button,status,label) {
    busy=true;button.disabled=true;button.textContent=label;status.hidden=false;status.className="tca-status";status.textContent="Please wait while we securely process your request.";
  }
  function friendlySignInError(error) {
    const message=String(error?.message||"").toLowerCase();
    const code=String(error?.code||"").toLowerCase();
    const statusCode=Number(error?.status||error?.statusCode||0);
    if(statusCode===429||code.includes("rate_limit")||/too many requests|rate limit|over_request_rate_limit/.test(message))
      return "Too many sign-in attempts were made. Please wait a minute, then try again.";
    if(code==="email_not_confirmed"||/email not confirmed/.test(message))
      return "Please confirm your email address before signing in. Check your inbox and spam folder.";
    if(/invalid login credentials|invalid credentials/.test(message))
      return "Email or password is incorrect. Check your details and try again.";
    if(/failed to fetch|network|load failed|fetcherror/.test(message))
      return "We couldn't reach the sign-in service. Check your internet connection and try again.";
    if(/user not found/.test(message))
      return "We couldn't sign you in with those details. Check your email and password.";
    return "We couldn't sign you in right now. Please try again in a moment. If this continues, contact TechRise support.";
  }
  function authMethodReady(method) {
    const auth = db && db.auth;
    if (auth && typeof auth[method] === "function") return true;
    const status = root && root.querySelector("#tca-login-status");
    if (status) {
      status.hidden = false;
      status.className = "tca-status tca-error";
      status.textContent = "The secure sign-in service is still loading. Check your connection, wait a few seconds, then try again. If this continues, refresh the page.";
    }
    return false;
  }
  async function signInWithPassword(event) {
    event.preventDefault(); if(busy) return;
    if (!authMethodReady("signInWithPassword")) return;
    const email=root.querySelector("#tca-email").value.trim();
    const password=root.querySelector("#tca-password").value;
    const button=root.querySelector("#tca-login-submit"),status=root.querySelector("#tca-login-status");
    setLoginBusy(button,status,"Signing in…");
    try {
      // Do not make every learner wait for the external breach-check service
      // before authentication. Breach checks run when a password is created
      // or changed; existing short passwords are upgraded after sign-in.
      forcePasswordChange = password.length < 12;
      status.textContent="Connecting securely to your TechRise account…";
      const {error}=await db.auth.signInWithPassword({email,password});
      busy=false;button.disabled=false;button.textContent="Sign in";
      if(error){
        forcePasswordChange=false;
        status.className="tca-status tca-error";
        status.textContent=friendlySignInError(error);
        return;
      }
      if(forcePasswordChange){renderPasswordEditor("Update your password","For stronger account protection, choose a unique password of at least 12 characters that has not appeared in known data breaches.");return;}
      status.textContent="Signed in. Preparing your learner account…";
    } catch(err) {
      busy=false;button.disabled=false;button.textContent="Sign in";status.className="tca-status tca-error";status.textContent="Sign-in failed. Check your connection and try again. "+(err?.message||"");
    }
  }
  async function sendPasswordReset() {
    if(busy) return;
    if (!authMethodReady("resetPasswordForEmail")) return;
    const email=root.querySelector("#tca-email").value.trim();
    const status=root.querySelector("#tca-login-status");
    if(!email){status.hidden=false;status.className="tca-status tca-error";status.textContent="Enter your account email first.";return;}
    const button=root.querySelector("#tca-forgot-password");
    busy=true;button.disabled=true;button.textContent="Sending reset link…";
    status.hidden=false;status.className="tca-status";status.textContent="Contacting the email service. This may take a few seconds…";
    try {
      const request=db.auth.resetPasswordForEmail(email,{redirectTo:PRODUCTION_REDIRECT+"?auth=reset"});
      const result=await Promise.race([
        request,
        new Promise((_,reject)=>window.setTimeout(()=>reject(new Error("The email service took too long to respond. Check your connection and try again.")),20000))
      ]);
      const {error}=result;
      status.className="tca-status"+(error?" tca-error":"");
      status.textContent=error
        ?"We could not request the reset email: "+error.message
        :"If an account exists for that address, a reset link has been requested. Check your inbox and spam folder. If it does not arrive, the email provider may be rate-limited or not fully configured.";
    } catch(err){
      status.className="tca-status tca-error";
      status.textContent="Reset request failed: "+(err?.message||"Please try again.");
    } finally {
      busy=false;button.disabled=false;button.textContent="Forgot password?";
    }
  }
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
        <label for="tca-referral">2. Who told you about TechRise Academy?</label>
        <select id="tca-referral" name="referral_source" required>
          <option value="">Choose one</option><option>Friend or family</option><option>School or teacher</option><option>Social media</option><option>Search engine</option><option>Event or competition</option><option>Other</option>
        </select>
        <label for="tca-referral-detail">If you chose Other, or want to tell us more (optional)</label>
        <input id="tca-referral-detail" name="referral_detail" type="text" maxlength="160" placeholder="A name, platform, event or other source">
        <label for="tca-producer">3. Are you a producer?</label>
        <select id="tca-producer" name="producer_status" required>
          <option value="">Choose one</option><option>Yes, I am</option><option>Not yet, but I want to</option><option>No</option><option>Not sure yet</option>
        </select>
        <label for="tca-role">4. Which best describes you?</label>
        <select id="tca-role" name="learner_role" required>
          <option value="">Choose one</option><option>Student</option><option>Independent learner</option><option>Teacher or educator</option><option>Parent or guardian</option><option>Other</option>
        </select>
        <label>5. Which areas are you most interested in? Choose 1–5.</label>
        <div class="tca-options">${options}</div>
        <label for="tca-experience">6. How would you describe your current technology experience?</label>
        <select id="tca-experience" name="experience_level" required>
          <option value="">Choose one</option><option>Complete beginner</option><option>Know a little</option><option>Have built a few things</option><option>Already build projects</option>
        </select>
        <label for="tca-goal">7. What do you aim to achieve by the end of these 12 weeks?</label>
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
      referral_source:String(values.get("referral_source")||""),
      referral_detail:String(values.get("referral_detail")||"").trim(),
      producer_status:String(values.get("producer_status")||""),
      learner_role:String(values.get("learner_role")||""),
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
      chip.innerHTML='<span id="tca-account-label"></span><button type="button" id="tca-set-password">Set password</button><button type="button" id="tca-sign-out">Sign out</button>';
      document.body.appendChild(chip);
      chip.querySelector("#tca-set-password").addEventListener("click",()=>renderPasswordEditor("Set your password","Choose a strong password so you can sign in without waiting for an email."));
      chip.querySelector("#tca-sign-out").addEventListener("click",async()=>{const {error}=await db.auth.signOut();if(error)alert("Could not sign out: "+error.message);});
    }
    chip.querySelector("#tca-account-label").textContent=(name||email||"TechRise learner")+" · Signed in";
  }
  async function isPwnedPassword(password) {
    if (typeof password !== "string" || password.length === 0) throw new Error("Enter a password to check.");
    if (!window.crypto?.subtle) throw new Error("This browser cannot run the secure password check. Please use an updated browser.");
    const digest = await window.crypto.subtle.digest("SHA-1", new TextEncoder().encode(password));
    const hash = Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, "0")).join("").toUpperCase();
    const prefix = hash.slice(0, 5), suffix = hash.slice(5);
    if (!/^[A-F0-9]{5}$/.test(prefix) || !/^[A-F0-9]{35}$/.test(suffix)) throw new Error("The password safety check could not be completed.");
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 8000);
    let body;
    try {
      const response = await fetch("https://api.pwnedpasswords.com/range/" + prefix, {
        headers: { "Add-Padding": "true" },
        cache: "no-store",
        credentials: "omit",
        referrerPolicy: "no-referrer",
        signal: controller.signal
      });
      if (!response.ok) throw new Error("Password safety service returned an error.");
      body = await response.text();
      if (body.length > 256000) throw new Error("Password safety response was unexpectedly large.");
    } catch {
      throw new Error("The password safety service is temporarily unavailable. Please try again.");
    } finally {
      window.clearTimeout(timeout);
    }
    return body.split(/\r?\n/).some(row => {
      const match = /^([A-F0-9]{35}):(\d+)$/i.exec(row.trim());
      return Boolean(match && match[1].toUpperCase() === suffix && Number(match[2]) > 0);
    });
  }
  window.TCAPasswordSecurity = Object.freeze({ checkPwnedPassword: isPwnedPassword });
  function renderPasswordEditor(title,message) {
    const node=ensureRoot();
    node.innerHTML=`<section class="tca-shell"><div class="tca-brand">TECH<span>RISE</span> ACADEMY</div><h1>${escapeHtml(title)}</h1><p>${escapeHtml(message)}</p><form id="tca-password-update"><label for="tca-new-password">New password</label><input id="tca-new-password" type="password" minlength="12" autocomplete="new-password" required><label for="tca-confirm-password">Confirm new password</label><input id="tca-confirm-password" type="password" minlength="12" autocomplete="new-password" required><button class="tca-btn" type="submit">Save password</button></form><div class="tca-status" id="tca-password-status" hidden></div></section>`;
    node.querySelector("#tca-password-update").addEventListener("submit",async event=>{
      event.preventDefault();if(busy)return;
      const password=node.querySelector("#tca-new-password").value;
      const confirm=node.querySelector("#tca-confirm-password").value;
      const status=node.querySelector("#tca-password-status"),button=event.currentTarget.querySelector("button");
      if(password.length<12||password!==confirm){status.hidden=false;status.className="tca-status tca-error";status.textContent="Passwords must match and contain at least 12 characters.";return;}
      busy=true;button.disabled=true;button.textContent="Checking password…";status.hidden=false;status.className="tca-status";status.textContent="Checking this password against known breach data. Your password itself is never sent…";
      try{
        const compromised=await isPwnedPassword(password);
        if(compromised){busy=false;button.disabled=false;button.textContent="Save password";status.className="tca-status tca-error";status.textContent="Do not use this password. It has appeared in known data breaches. Choose a different, unique password.";return;}
        button.textContent="Saving…";status.textContent="Password check passed. Updating your password securely…";
        const {error}=await db.auth.updateUser({password});
        if(error){busy=false;button.disabled=false;button.textContent="Save password";status.className="tca-status tca-error";status.textContent="Could not update password: "+error.message;return;}
        const {data: refreshedUser}=await db.auth.getUser();
        activeUser=refreshedUser?.user||activeUser;
        busy=false;button.disabled=false;button.textContent="Save password";
        forcePasswordChange=false;
        status.textContent="Password saved successfully. Preparing your TechRise account…";
        recoveryFlowActive=false;
        try{window.history.replaceState({},document.title,window.location.pathname);}catch{}
        if(activeUser) setTimeout(()=>handleSession({user:activeUser}),500);
        else {status.className="tca-status tca-error";status.textContent="Your password was saved, but your session could not be restored. Please sign in with your new password.";}
      }catch(err){busy=false;button.disabled=false;button.textContent="Save password";status.className="tca-status tca-error";status.textContent="Could not update password: "+(err?.message||"");}
    });
  }
  let sessionCheckPromise=null, sessionCheckUserId=null;
  async function handleSession(session) {
    if(!session?.user){activeUser=null;sessionCheckPromise=null;sessionCheckUserId=null;renderLogin("Sign in to unlock the academy.",false);return;}
    const user=session.user;
    if(sessionCheckPromise && sessionCheckUserId===user.id) return sessionCheckPromise;
    activeUser=user;
    sessionCheckUserId=user.id;
    sessionCheckPromise=(async()=>{
      if(forcePasswordChange){renderPasswordEditor("Update your password","Your current password needs an update before you can continue. Choose a unique password of at least 12 characters that has not appeared in known data breaches.");return;}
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
          db.from(TABLE).select("preferred_name").eq("user_id",user.id).maybeSingle(),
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
      if(!data){renderOnboarding(user);return;}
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
      if (!db || !db.auth || typeof db.auth.getSession !== "function" || typeof db.auth.signInWithPassword !== "function") {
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
    db.auth.onAuthStateChange((event,session)=>{
      if(event==="PASSWORD_RECOVERY"){
        activeUser=session?.user||activeUser;
        recoveryFlowActive=true;
        setTimeout(()=>renderPasswordEditor("Reset your password","Choose a new password for your TechRise account."),0);
        return;
      }
      if(recoveryFlowActive)return;
      setTimeout(()=>handleSession(session),0);
    });
    const recoveryUrl = new URL(window.location.href);
    const recoveryMarker = recoveryUrl.searchParams.get("auth")==="reset"
      || recoveryUrl.searchParams.get("type")==="recovery"
      || new URLSearchParams(recoveryUrl.hash.replace(/^#/,"")).get("type")==="recovery";
    const {data,error}=await db.auth.getSession();
    if(error){renderLogin("We couldn't restore your sign-in session. Please sign in again.",true);return;}
    if(recoveryMarker && data.session){
      recoveryFlowActive=true;
      renderPasswordEditor("Reset your password","Choose a new password for your TechRise account.");
      return;
    }
    await handleSession(data.session);
  }
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init,{once:true});else init();
})();