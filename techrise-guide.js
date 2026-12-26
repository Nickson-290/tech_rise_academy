/* TechRise Student Guide: curated platform/rules information only; never an academic tutor. */
(function(){
"use strict";
const URL="https://pcwyvxomogqhjlqssaop.supabase.co",KEY="sb_publishable_5PTpCIu5Ys6Ra_mT5SL1lQ__E0YC_7G";
const $=id=>document.getElementById(id);
const topics=[
{q:"What is TechRise Academy?",a:"TechRise Academy is a 12-week technology learning programme built around Learn, Build, Test and Share. It helps learners practise skills, create projects and grow confidence. This guide explains the programme and how to use the platform; it does not teach academic subjects."},
{q:"What are the learner rules?",a:"Be respectful to other learners and staff. Share only work and information you have permission to share. Do not bully, harass, threaten, impersonate others, post hateful or sexual content, upload harmful files, or share another person's private information. Use your own account, submit honest work, and report unsafe or inappropriate content to the TechRise team."},
{q:"How should I behave in the community?",a:"Communicate respectfully, give constructive feedback, credit other people's work, and disagree without insults. Do not spam, advertise unrelated services, expose personal contact details, or pressure anyone to share private information."},
{q:"Can I copy another learner's project?",a:"Do not present someone else's work as your own. You may learn from examples, but clearly acknowledge sources, respect licences and permissions, and explain what you personally created."},
{q:"How does sign-in work?",a:"Sign in once on the TechRise homepage using your email and the secure link sent to you. First-time learners complete the welcome questionnaire. The same student account is then used across the curriculum, AI Tutor, Coding Lab, Skills Check and other learning spaces; you should not need to create another account or sign in again on each page. Never forward your sign-in link or share its code."},
{q:"What happens in the 12-week curriculum?",a:"The curriculum is organised into 84 daily sessions. Work through the required lesson in order. The classroom includes teacher-led explanations, a quiz, class feedback, a practical activity and results. Your next lesson is controlled by the programme's daily progression rules."},
{q:"Why is my next lesson locked?",a:"Lessons unlock in sequence. You must pass the current quiz and practical activity and complete the required class feedback. A new lesson becomes available on the next scheduled day; passing early does not open multiple lessons on the same day."},
{q:"How are daily marks calculated?",a:"The daily quiz is marked out of 10 and requires at least 8 to pass. The practical activity is also marked out of 10 and requires at least 7 to pass. Both must be passed, and the required feedback must be completed, before the lesson is marked complete."},
{q:"What is the AI Teacher?",a:"The AI Teacher is the learning space for lesson-specific classroom explanations and discussion. Use it for questions about the subject being taught. This Student Guide does not teach subjects and will direct academic questions to the AI Teacher or lesson."},
{q:"What is the separate AI Tutor?",a:"The AI Tutor is a separate learning assistant for academic questions and explanations. Open the AI Tutor from its dedicated page. It is not the official source for company policies or private company information."},
{q:"How do I use Coding Lab?",a:"Open Coding Lab from the homepage or its direct link. Choose a project, edit the HTML, CSS or JavaScript panels, run your work and inspect the preview. Save or export your work when available. Coding Lab practice does not automatically change your curriculum marks."},
{q:"How do I share a project?",a:"Open Project Showcase, follow the submission instructions, describe the problem and your solution, and provide a working demo or evidence where requested. Do not include passwords, private contact details or information belonging to someone else."},
{q:"Where can I read other learners’ feedback?",a:"Open the Class Feedback Wall from the homepage or the curriculum page. You can read reflections that learners have chosen to publish. Only the learner’s public nickname is shown; private account details are not displayed."},
{q:"How do I use Skills Check?",a:"Open Skills Check and follow the on-screen instructions. Use the result to reflect on your current skills and progress; it is not a formal qualification or accredited examination."},
{q:"Are certificates accredited?",a:"A TechRise completion certificate is a programme completion record. Do not describe it as a government licence, university qualification or externally accredited credential unless TechRise publishes an official confirmation."},
{q:"Where do I find official updates?",a:"Student-facing updates approved by TechRise administrators appear in the Announcements area of this guide. Follow the dates and instructions shown there. If no notice is listed, there may be no current announcement."},
{q:"Can this guide teach me programming or give company secrets?",a:"No. This guide only explains published TechRise rules, platform use, programme information and approved student announcements. It does not teach coding or other academic subjects, and it will not provide confidential company information, internal discussions, credentials, private records, security details or unpublished business plans."},
{q:"What if I ask something outside this guide?",a:"This guide is intentionally limited to approved student-facing information. For academic help, use the lesson or AI Tutor. For account or safety concerns, use the TechRise Help Centre or contact the authorised TechRise support channel."}
];
function esc(s){return String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function addStyles(){if($("tca-guide-styles"))return;const s=document.createElement("style");s.id="tca-guide-styles";s.textContent=`
#quick-help-panel{width:min(410px,calc(100vw - 30px));padding:18px}
#quick-help-panel .guide-tabs{display:flex;gap:7px;margin:12px 0}
#quick-help-panel .guide-tab{border:1px solid #e5e0f1;background:#f7f5fc;border-radius:9px;padding:8px 10px;font:inherit;font-size:.85rem;font-weight:750;cursor:pointer}
#quick-help-panel .guide-tab[aria-selected="true"]{background:#27305f;color:#fff}
#quick-help-panel .guide-list{display:grid;gap:8px}
#quick-help-panel .guide-item{border:1px solid #e9e4f2;border-radius:11px;padding:10px 12px;background:#fff}
#quick-help-panel .guide-item summary{font-weight:750;cursor:pointer}
#quick-help-panel .guide-item p{margin:8px 0 0;color:#59617e;font-size:.9rem}
#quick-help-panel .guide-notice{border:1px solid #e5e0f1;border-radius:12px;padding:12px;margin:9px 0;background:#faf9fe}
#quick-help-panel .guide-notice h3{font-size:.98rem;margin:0 0 4px}
#quick-help-panel .guide-notice p{white-space:pre-wrap;margin:5px 0;color:#505875;font-size:.9rem}
#quick-help-panel .guide-scope{font-size:.78rem!important;color:#737b96!important;border-top:1px solid #e5e0f1;padding-top:10px;margin-top:12px!important}
`;document.head.appendChild(s)}
function init(){
 const panel=$("quick-help-panel");
 if(!panel)return;
 addStyles();
 panel.innerHTML=`<h2 id="quick-help-title">TechRise Student Guide</h2>
 <p>Official student-facing guidance on TechRise rules, programme information and how to use the academy.</p>
 <div class="guide-tabs" role="tablist" aria-label="Guide sections">
 <button class="guide-tab" type="button" role="tab" aria-selected="true" data-tab="guide">Rules & how-to</button>
 <button class="guide-tab" type="button" role="tab" aria-selected="false" data-tab="notices">Announcements</button>
 </div>
 <section id="guide-view"><label for="help-search">Search the student guide</label><input class="help-search" id="help-search" type="search" placeholder="Try “locked lesson”, “sign in”, “rules”…" autocomplete="off"><div class="guide-list" id="guide-faq"></div><div class="help-links" id="help-links"><a href="curriculum.html">📚 Daily lessons & curriculum</a><a href="tutor-v2.html">🤖 AI Tutor — academic questions</a><a href="coding-lab.html">💻 Coding Lab</a><a href="curriculum.html#classFeedbackWall">💬 Learner Feedback Wall</a><a href="help.html">🧭 TechRise Help Centre</a></div><p class="guide-scope">Scope: this guide does not teach academic subjects or disclose confidential TechRise company information.</p></section>
 <section id="notices-view" hidden><div id="guide-notices"><p>Loading approved student announcements…</p></div><p class="guide-scope">Only notices published for students are shown here. Internal staff notes and private company records are not part of this feed.</p></section>`;
 const faq=$("guide-faq"),q=$("help-search");
 function renderFaq(filter=""){const f=filter.toLowerCase();const rows=topics.filter(t=>(t.q+" "+t.a).toLowerCase().includes(f));faq.innerHTML=rows.length?rows.map(t=>`<details class="guide-item"><summary>${esc(t.q)}</summary><p>${esc(t.a)}</p></details>`).join(""):'<p class="help-no-results">No matching guide topic. Try another phrase or use TechRise Help Centre.</p>'}
 renderFaq();q.addEventListener("input",()=>renderFaq(q.value.trim()));
 panel.querySelectorAll("[data-tab]").forEach(btn=>btn.addEventListener("click",()=>{panel.querySelectorAll("[data-tab]").forEach(b=>b.setAttribute("aria-selected",String(b===btn)));$("guide-view").hidden=btn.dataset.tab!=="guide";$("notices-view").hidden=btn.dataset.tab!=="notices";if(btn.dataset.tab==="notices")loadNotices()}));
 async function loadNotices(){
 const root=$("guide-notices");root.innerHTML="<p>Loading approved student announcements…</p>";
 if(!window.supabase?.createClient){root.textContent="Announcements are temporarily unavailable.";return}
 try{const db=window.supabase.createClient(URL,KEY);const {data:{session}}=await db.auth.getSession();if(!session){root.textContent="Sign in to view student announcements.";return}
 const {data,error}=await db.from("techrise_student_notices").select("id,title,message,category,publish_at,expires_at,created_at").eq("is_published",true).or("publish_at.is.null,publish_at.lte."+new Date().toISOString()).order("publish_at",{ascending:false,nullsFirst:false}).limit(20);
 if(error)throw error;
 const active=(data||[]).filter(n=>!n.expires_at||new Date(n.expires_at)>new Date());
 root.innerHTML=active.length?active.map(n=>`<article class="guide-notice"><small>${esc(n.category)} · ${esc(new Date(n.publish_at||n.created_at).toLocaleDateString())}</small><h3>${esc(n.title)}</h3><p>${esc(n.message)}</p></article>`).join(""):"<p>There are no current student announcements.</p>";
 }catch(e){root.textContent="Student announcements could not be loaded right now. Please try again later."}
 }
 const oldButton=$("help-fab");
 if(oldButton){
  oldButton.setAttribute("aria-label","Open TechRise Student Guide");oldButton.setAttribute("title","TechRise Student Guide");
  const setOpen=open=>{panel.hidden=!open;oldButton.setAttribute("aria-expanded",String(open));oldButton.setAttribute("aria-label",open?"Close TechRise Student Guide":"Open TechRise Student Guide");oldButton.textContent=open?"×":"?";if(open)q.focus()};
  oldButton.addEventListener("click",()=>setOpen(panel.hidden));
  document.addEventListener("keydown",event=>{if(event.key==="Escape"&&!panel.hidden){setOpen(false);oldButton.focus()}});
 }
 const linksBox=$("help-links");if(linksBox){linksBox.addEventListener("click",e=>{const a=e.target.closest("a");if(a&&a.href)panel.hidden=true})}
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init,{once:true});else init();
})();
