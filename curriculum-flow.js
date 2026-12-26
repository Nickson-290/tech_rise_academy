/* TechRise five-stage classroom journey */
(function(){
"use strict";
const API="https://techrise-ai-tutor.altigoalt.workers.dev";
const SUPABASE_URL="https://pcwyvxomogqhjlqssaop.supabase.co";
const SUPABASE_KEY="sb_publishable_5PTpCIu5Ys6Ra_mT5SL1lQ__E0YC_7G";
const db=window.supabase?.createClient(SUPABASE_URL,SUPABASE_KEY);
const $=id=>document.getElementById(id);
const escapeHtml=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const today=()=>new Date().toISOString().slice(0,10);
let user=null,record=null,expectedDay=nextRequiredIndex(),rows=[],quiz=[],quizAnswers={},quizAttempt=1,lessonStarted=false,working=false;
let thread=[];
const threadKey=()=> "techrise-flow-thread-"+(record?.id||"none");
const quizKey=()=> "techrise-flow-assessment-"+(record?.id||"none");
const answersKey=()=> "techrise-flow-answers-"+(record?.id||"none");
const setStatus=(id,msg)=>{const n=$(id);if(n)n.textContent=msg};
function switchStage(n){
 document.querySelectorAll(".journey-stage").forEach(x=>x.classList.toggle("active",x.id==="journey-stage-"+n));
 document.querySelectorAll(".journey-tab").forEach(x=>{const active=Number(x.dataset.stage)===n;x.classList.toggle("active",active);x.setAttribute("aria-selected",String(active));});
 window.scrollTo({top:$("curriculum").getBoundingClientRect().top+window.scrollY-12,behavior:"smooth"});
 if(n===3){loadFeedbackWall();updateFeedbackFormAccess();}
 if(n===5)renderResults();
}
window.switchClassroomStage=switchStage;
document.querySelectorAll(".journey-tab").forEach(b=>b.addEventListener("click",()=>{
 const n=Number(b.dataset.stage);
 if(n===2&&!user){setStatus("classAuthStatus","Sign in before entering the AI classroom.");switchStage(1);return}
 if(n===4&&!record?.feedback_text){setStatus("activityStatus","Publish your class feedback before opening the activity.");return}
 switchStage(n);
}));
async function syncAuth(){
 if(!db){setStatus("classAuthStatus","The secure account service could not load. Refresh the page.");return}
 const {data,error}=await db.auth.getSession();
 if(error){setStatus("classAuthStatus",error.message);return}
 user=data.session?.user||null;
 if(user){
  const {data:profile}=await db.from("student_onboarding_profiles").select("public_nickname").eq("user_id",user.id).maybeSingle();
  if(profile?.public_nickname){$("classNickname").value=profile.public_nickname;localStorage.setItem("techrise_class_nickname",profile.public_nickname);}
 }
 updateTabLocks();
 if(user){$("classAccountHeading").textContent="Your TechRise account is connected";$("classSignedIn").textContent="Your learner identity, classroom results and progress are linked to the account you used before entering the homepage.";await loadProgress();if(location.hash==="#classFeedbackWall")switchStage(3);}
 else{$("classAccountHeading").textContent="Your account needs attention";setStatus("classAuthStatus","Return to the homepage and complete the single TechRise sign-in to access your student account.");}
 db.auth.onAuthStateChange((_event,session)=>{user=session?.user||null;updateTabLocks();if(user){$("classAccountHeading").textContent="Your TechRise account is connected";loadProgress();}else{record=null;rows=[];completedDays.clear();expectedDay=0;refresh();renderWeek();switchStage(1);setStatus("classAuthStatus","Your TechRise sign-in has ended. Return to the homepage to sign in again.");}});
}
function nextDayFromRows(){
 const done=new Set(rows.filter(r=>r.status==="completed").map(r=>Number(r.day_index)));
 let n=0;while(n<84&&done.has(n))n++;
 return n;
}
async function loadProgress(){
 const {data,error}=await db.from("student_daily_lessons").select("*").order("lesson_date",{ascending:false});
 if(error){setStatus("classAuthStatus","Could not load your saved classroom record: "+error.message);return}
 rows=data||[];expectedDay=nextDayFromRows();
 completedDays.clear();rows.filter(r=>r.status==="completed").forEach(r=>completedDays.add(Number(r.day_index)));
 mastery.passed=[...completedDays].sort((a,b)=>a-b);saveMastery();
 record=rows.find(r=>r.lesson_date===today())||null;
 if(record){expectedDay=Number(record.day_index);activeWeek=Math.floor(expectedDay/7);activeDay=expectedDay%7;}
 refresh();renderWeek();
 updateTabLocks();
 if(record){
   if(record.status==="quiz_failed"||record.status==="activity_failed"){showLockedToday(record.status);}
   else if(record.status==="completed"){showCompletedToday();}
   else if(record.quiz_passed){updateTabLocks();switchStage(record.feedback_text?4:3);if(record.feedback_text)renderActivityStage();}
   else if(localStorage.getItem("techrise-flow-started-"+record.id)==="yes"){lessonStarted=true;thread=loadThread();switchStage(2);renderDay();if(!thread.length)await askTeacher("Continue today's lesson for this learner. Begin with the first teaching explanation and use a fresh worked example. Do not repeat the welcome.",false);}
   else{lessonStarted=false;thread=loadThread();switchStage(2);renderDay();if(!thread.length)await askTeacher("A learner has returned to the classroom for today's lesson: "+dayTitles[activeWeek][activeDay]+". Welcome them warmly and ask them to click Start class when ready. Do not teach yet.",false);}
 } else {switchStage(1);}
}
async function ensureDailyRecord(){
 if(!user){switchStage(1);setStatus("classAuthStatus","Sign in before starting your first lesson.");return null}
 if(record&&record.lesson_date===today())return record;
 const next=expectedDay;
 if(next>=84){setStatus("stageOneStatus","You have completed all 84 lessons. Congratulations.");return null}
 const {data,error}=await db.from("student_daily_lessons").insert({user_id:user.id,day_index:next,lesson_date:today()}).select("*").single();
 if(error){
   const {data:existing}=await db.from("student_daily_lessons").select("*").eq("lesson_date",today()).maybeSingle();
   if(existing){record=existing;return existing}
   setStatus("stageOneStatus","Your lesson could not be opened: "+error.message);return null;
 }
 record=data;rows.unshift(data);activeWeek=Math.floor(next/7);activeDay=next%7;return data;
}
function showLockedToday(status){updateTabLocks();
 lessonStarted=false;
 const title=status==="quiz_failed"?"You did not reach the quiz pass mark today.":"Your practical activity did not reach the pass mark today.";
 $("dayContent").innerHTML='<div class="flow-lock"><h2>Today’s lesson is locked</h2><p>'+escapeHtml(title)+'</p><p>You must return tomorrow to repeat <b>'+escapeHtml(dayTitles[activeWeek][activeDay])+'</b>. The AI teacher will prepare a different explanation and a fresh set of difficult questions.</p><p>Your next lesson remains locked. You cannot take another daily lesson today.</p></div>';
 switchStage(5);renderResults();
}
function showCompletedToday(){updateTabLocks();
 $("dayContent").innerHTML='<div class="flow-success"><h2>Excellent work — today is complete.</h2><p>You passed the quiz, submitted class feedback and achieved a passing activity score. Your next lesson unlocks tomorrow.</p></div>';
 switchStage(5);renderResults();
}
function refresh(){
 weeks.innerHTML=curriculum.map((w,i)=>{
   const count=Array.from({length:7},(_,d)=>completedDays.has(i*7+d)).filter(Boolean).length;
   const dailyBlocked=record&&record.lesson_date===today()&&["quiz_failed","activity_failed","completed"].includes(record.status);
   const allowed=i===Math.floor(expectedDay/7)&&expectedDay<84&&!dailyBlocked;
   return '<article class="week '+(count===7?'done':'')+'"><small>WEEK '+String(i+1).padStart(2,"0")+(count===7?'<span class="pill">Completed</span>':'')+'</small><h3>'+escapeHtml(w[0])+'</h3><p>'+escapeHtml(w[1])+'</p><p><b>'+count+'/7 days mastered</b></p><button class="btn '+(allowed?'':'alt')+'" type="button" '+(allowed?'':'disabled')+' onclick="openWeek('+i+')">'+(allowed?"Enter this week":"Locked")+'</button></article>';
 }).join("");
 $("progressText").textContent=completedDays.size+" of 84 days completed";
 $("progressBar").style.width=(completedDays.size/84*100)+"%";
 setStatus("stageOneStatus",expectedDay>=84?"All 84 lessons completed.":record&&record.lesson_date===today()?"Today's session is already in progress or completed. You may only work on this same day today.":"Your next required lesson is Week "+(Math.floor(expectedDay/7)+1)+", Day "+(expectedDay%7+1)+".");
}
window.refresh=refresh;
window.openWeek=async function(i){
 if(!user){switchStage(1);setStatus("classAuthStatus","Return to the homepage and use the main TechRise sign-in before starting class.");return}
 const allowed=Math.floor(expectedDay/7);
 if(i!==allowed||expectedDay>=84){setStatus("stageOneStatus","That week is locked. Complete the required day in sequence first.");return}
 activeWeek=Math.floor(expectedDay/7);activeDay=expectedDay%7;
 record=await ensureDailyRecord();if(!record)return;
 updateTabLocks();
 if(record.status==="quiz_failed"||record.status==="activity_failed"){showLockedToday(record.status);return}
 if(record.status==="completed"){showCompletedToday();return}
 if(record.quiz_passed){updateTabLocks();switchStage(record.feedback_text?4:3);if(record.feedback_text)renderActivityStage();return}
 lessonStarted=localStorage.getItem("techrise-flow-started-"+record.id)==="yes";
 thread=loadThread();
 switchStage(2);renderDay();
 if(!lessonStarted&&!thread.length)await askTeacher("A learner has just entered the classroom for today’s lesson: "+dayTitles[activeWeek][activeDay]+". Welcome them warmly, explain that you are ready to teach, and ask them to click the Start class button when ready. Do not begin the lesson or give the assessment yet.",false);
};
window.openDay=function(d){
 const expected=expectedDay%7;
 if(d!==expected){setStatus("stageOneStatus","Only today's required lesson is available. Complete it before opening another day.");return}
 openWeek(Math.floor(expectedDay/7));
};
window.resumeLearning=()=>openWeek(Math.floor(expectedDay/7));
window.openLessonResult=(w,d)=>openWeek(w);
window.goToLesson=index=>openWeek(Math.floor(index/7));
function context(){
 const w=activeWeek,d=activeDay;
 return {week:w+1,weekTitle:curriculum[w][0],day:d+1,lessonTitle:dayTitles[w][d],lessonGoal:curriculum[w][1],lessonExplanation:dailyGuides[w][d][0],practicalActivity:dailyGuides[w][d][1],reflection:dailyPrompts[w][d],retryNumber:rows.filter(r=>Number(r.day_index)===expectedDay).length};
}
function loadThread(){try{return JSON.parse(localStorage.getItem(threadKey())||"[]")}catch{return[]}}
function saveThread(){try{localStorage.setItem(threadKey(),JSON.stringify(thread.slice(-40)))}catch{}}
function appendMessage(text,role){
 const box=$("classroomMessages");if(!box)return;
 const div=document.createElement("div");div.className="classroom-message "+(role==="user"?"student":"teacher");div.textContent=text;box.append(div);box.scrollTop=box.scrollHeight;
}
function drawThread(){
 const box=$("classroomMessages");if(!box)return;box.replaceChildren();
 if(!thread.length)appendMessage("Welcome to your TechRise classroom. I’m your AI teacher for this lesson. Press Start class when you are ready, and I will prepare today's lesson for you.", "assistant");
 else thread.forEach(m=>appendMessage(m.content,m.role));
}
async function askTeacher(message,showStudent){
 const send=$("classroomSendButton"),status=$("classroomChatStatus");
 if(working)return;working=true;if(send)send.disabled=true;setStatus("classroomChatStatus","Your AI teacher is preparing a response…");
 if(showStudent){thread.push({role:"user",content:message});appendMessage(message,"user")}
 const pending=document.createElement("div");pending.className="classroom-message teacher";pending.textContent="Your teacher is thinking…";$("classroomMessages")?.append(pending);
 try{
  const response=await fetch(API+"/api/tutor",{method:"POST",headers:{"Content-Type":"text/plain;charset=UTF-8"},body:JSON.stringify({message,context:context(),history:thread.slice(-12)})});
  const data=await response.json();if(!response.ok)throw new Error(data.error||"The AI teacher is unavailable.");
  pending.remove();thread.push({role:"assistant",content:data.reply});saveThread();appendMessage(data.reply,"assistant");
  setStatus("classroomChatStatus","Your AI teacher is here. Ask questions and discuss the lesson freely.");
 }catch(e){pending.remove();setStatus("classroomChatStatus",e.message);appendMessage("I could not connect just now. Your lesson has not been marked complete. Please try again.","assistant")}
 finally{working=false;if(send)send.disabled=!lessonStarted}
}
window.startClassroomLesson=async function(){
 if(!record||record.status!=="in_progress"||working)return;
 lessonStarted=true;localStorage.setItem("techrise-flow-started-"+record.id,"yes");
 $("lessonStartPanel").hidden=true;$("classroomChatPanel").hidden=false;$("readyForQuizPanel").hidden=false;
 const reply=$("classroomReplyInput"),send=$("classroomSendButton");
 if(reply)reply.disabled=false;if(send)send.disabled=false;
 $("classroomChatForm")?.addEventListener("submit",e=>{e.preventDefault();const input=$("classroomReplyInput"),m=input.value.trim();if(m){input.value="";askTeacher(m,true)}});
 $("classroomReplyInput")?.addEventListener("keydown",e=>{if(e.key==="Enter"&&!e.shiftKey){e.preventDefault();$("classroomChatForm")?.requestSubmit()}});
 $("readyForQuizButton")?.addEventListener("click",generateQuiz);
 drawThread();
 await askTeacher("Begin today's full classroom lesson. Teach me step by step using a clear explanation, a new worked example, guided practice, a challenging independent task and checks for understanding. Do not give me the quiz yet. Ask me to respond during the lesson and adapt your teaching to my replies. When I say I am ready, help me prepare for the 10-question assessment.",false);
};
$("classroomChatForm")?.addEventListener("submit",e=>{
 e.preventDefault();const input=$("classroomReplyInput"),message=input.value.trim();if(!message||!lessonStarted)return;input.value="";askTeacher(message,true);
});
function renderDay(){
 const topic=dayTitles[activeWeek][activeDay],guide=dailyGuides[activeWeek][activeDay];
 $("dayContent").innerHTML='<div class="eyebrow">AI CLASSROOM · WEEK '+(activeWeek+1)+' · DAY '+(activeDay+1)+'</div><h2>'+escapeHtml(topic)+'</h2><p class="flow-muted">Your AI teacher will prepare a lesson specifically for this topic. You can interrupt, ask questions, challenge an explanation and discuss your work.</p>'+
 '<section class="flow-start" id="lessonStartPanel" '+(lessonStarted?'hidden':'')+'><div class="teacher-label">YOUR TEACHER IS READY</div><h3>Welcome to class.</h3><p>Today’s learning focus: <b>'+escapeHtml(topic)+'</b>.</p><p>Your teacher will teach the lesson after you press Start. The class includes explanation, examples, guided practice and a difficult independent task.</p><button class="quiz-start" type="button" onclick="startClassroomLesson()">Start class</button></section>'+
 '<section class="classroom-chat" id="classroomChatPanel"><div class="chat-heading"><div><div class="teacher-label">LIVE AI TEACHER</div><h3>Ask, answer, challenge and learn</h3><p>Keep the conversation focused on today’s lesson. Your teacher can explain concepts in another way and work through examples with you.</p></div><span class="chat-online"><i></i> AI teacher</span></div><div class="chat-context"><b>Topic:</b> '+escapeHtml(topic)+'</div><div id="classroomMessages" class="classroom-messages" role="log" aria-live="polite"></div><form id="classroomChatForm" class="classroom-chat-form"><textarea id="classroomReplyInput" rows="2" maxlength="2000" placeholder="Ask your teacher or share your thinking…" aria-label="Message your AI teacher" '+(lessonStarted?'':'disabled')+'></textarea><div class="classroom-chat-actions"><span class="chat-input-hint">Enter to send · Shift + Enter for a new line</span><button class="chat-send" id="classroomSendButton" type="submit" '+(lessonStarted?'':'disabled')+'>Send</button></div></form><p id="classroomChatStatus" class="notice" role="status">Your conversation is saved privately to your TechRise account.</p></section>'+
 '<section class="ready-panel" id="readyForQuizPanel" '+(lessonStarted?'':'hidden')+'><h3>Are you ready for the 10-question challenge?</h3><p>Only continue when you can explain the topic and complete the practical task. You get one quiz attempt today. You need at least 8/10 to proceed to feedback.</p><button id="readyForQuizButton" class="quiz-start" type="button">I am ready — generate my challenge</button></section><section id="flowQuizArea" class="quiz-area" hidden></section>';
 drawThread();
 if(lessonStarted){
  $("classroomChatForm")?.addEventListener("submit",e=>{e.preventDefault();const input=$("classroomReplyInput"),m=input.value.trim();if(m){input.value="";askTeacher(m,true)}});
  $("readyForQuizButton")?.addEventListener("click",generateQuiz);
 }
}
window.renderDay=renderDay;
async function generateQuiz(){
 if(!record||record.status!=="in_progress"||!lessonStarted||working)return;
 const savedQuiz=localStorage.getItem(quizKey());if(savedQuiz){try{quiz=JSON.parse(savedQuiz);quizAnswers=JSON.parse(localStorage.getItem(answersKey())||"{}");renderQuiz();return}catch{localStorage.removeItem(quizKey())}}
 const button=$("readyForQuizButton");button.disabled=true;button.textContent="Preparing 10 difficult questions…";
 const previous=rows.filter(r=>Number(r.day_index)===expectedDay).length;quizAttempt=previous+1;
 const bankKey="techrise-flow-quiz-bank-day-"+expectedDay;
 let avoidQuestions=[];try{avoidQuestions=JSON.parse(localStorage.getItem(bankKey)||"[]")}catch{}
 try{
  const res=await fetch(API+"/api/assessment",{method:"POST",headers:{"Content-Type":"text/plain;charset=UTF-8"},body:JSON.stringify({context:context(),attemptNumber:quizAttempt,avoidQuestions:avoidQuestions.slice(-30)})});
  const data=await res.json();if(!res.ok)throw new Error(data.error||"Could not generate your quiz.");
  quiz=data.questions;quizAnswers={};try{localStorage.setItem(bankKey,JSON.stringify(avoidQuestions.concat(quiz.map(q=>q.question)).slice(-30)));localStorage.setItem(quizKey(),JSON.stringify(quiz));localStorage.setItem(answersKey(),"{}")}catch{}renderQuiz();
 }catch(e){setStatus("classroomChatStatus",e.message);button.disabled=false;button.textContent="Try generating the challenge again"}
}
function renderQuiz(){
 const area=$("flowQuizArea");area.hidden=false;$("readyForQuizPanel").hidden=true;
 area.innerHTML='<div class="teacher-label">10-QUESTION MASTERY EXAMINATION</div><h3>'+escapeHtml(dayTitles[activeWeek][activeDay])+'</h3><p>Ten difficult scenario-based questions. Every question is worth one mark. You need at least 8/10. You have one attempt today; if you do not pass, return tomorrow to repeat this topic with a fresh lesson and question set.</p>'+
 quiz.map((q,i)=>'<fieldset class="assessment-question"><legend><b>'+ (i+1)+'. '+escapeHtml(q.question)+'</b></legend><div class="quiz-options">'+q.options.map((o,j)=>'<label class="flow-option"><input type="radio" name="flow-q-'+i+'" value="'+j+'"> '+escapeHtml(o)+'</label>').join("")+'</div></fieldset>').join("")+
 '<button class="quiz-start" type="button" id="submitFlowQuiz">Submit all 10 answers</button><p class="notice">Answer every question before submitting. You cannot retake the quiz today.</p>';
 area.querySelectorAll('input[type="radio"]').forEach(input=>input.addEventListener("change",e=>{quizAnswers[e.target.name]=Number(e.target.value);try{localStorage.setItem(answersKey(),JSON.stringify(quizAnswers))}catch{}}));
 $("submitFlowQuiz").addEventListener("click",submitQuiz);
}
async function submitQuiz(){
 if(working)return;
 if(Object.keys(quizAnswers).length!==10){setStatus("classroomChatStatus","Answer all ten questions before submitting.");return}
 working=true;$("submitFlowQuiz").disabled=true;
 const score=quiz.reduce((n,q,i)=>n+(quizAnswers["flow-q-"+i]===q.answer?1:0),0);
 const review=quiz.map((q,i)=>({question:q.question,correct:quizAnswers["flow-q-"+i]===q.answer,explanation:q.explanation}));
 const passed=score>=8;
 const {data,error}=await db.from("student_daily_lessons").update({quiz_score:score}).eq("id",record.id).select("*").single();
 working=false;
 if(error){setStatus("classroomChatStatus","Your score could not be saved: "+error.message);return}
 record=data;rows=rows.map(r=>r.id===record.id?record:r);localStorage.removeItem(answersKey());
 $("flowQuizArea").innerHTML='<div class="quiz-review"><h3>Assessment result: '+score+'/10</h3><p><b>'+(passed?"You passed. Continue to Class Feedback.":"You did not reach 8/10 today. Your lesson is locked until tomorrow.")+'</b></p>'+review.map((r,i)=>'<article class="assessment-question"><b>'+(i+1)+'. '+escapeHtml(r.question)+'</b><p>'+(r.correct?"Correct":"Review this concept")+'</p><p>'+escapeHtml(r.explanation)+'</p></article>').join("")+'</div>';
 if(passed){updateTabLocks();switchStage(3);setStatus("feedbackPrompt","You passed "+score+"/10. Write a thoughtful reflection about today's class. Your feedback will appear on the public class wall.");}
 else{switchStage(5);renderResults();setStatus("resultsMessage","You scored "+score+"/10. You need at least 8/10. Return tomorrow to repeat this same topic with a fresh lesson and a different set of questions.");}
}
$("classFeedbackForm")?.addEventListener("submit",async e=>{
 e.preventDefault();if(!record||!record.quiz_passed){setStatus("feedbackStatus","Pass today's quiz before publishing class feedback.");return}
 const feedback=$("classFeedbackText").value.trim(),nickname=$("classNickname").value.trim();
 if(!$("feedbackConsent").checked){setStatus("feedbackStatus","Confirm that you understand this feedback will be visible to other learners.");return}
 if(feedback.length<30||nickname.length<2){setStatus("feedbackStatus","Use a nickname and write at least 30 characters.");return}
 if(!/^[a-zA-Z0-9 _-]{2,40}$/.test(nickname)||/^\+?\d[\d -]{8,}\d$/.test(nickname)){setStatus("feedbackStatus","Use a nickname only — no email address, phone number or identifying details.");return}
 if(/(\+?\d[\d\s-]{8,}\d)|[\w.+-]+@[\w.-]+\.[a-z]{2,}/i.test(feedback)){setStatus("feedbackStatus","Remove phone numbers and email addresses before publishing.");return}
 setStatus("feedbackStatus","Publishing your class feedback…");
 const {data:updated,error:updateError}=await db.from("student_daily_lessons").update({feedback_text:feedback}).eq("id",record.id).select("*").single();
 if(updateError){setStatus("feedbackStatus","Could not save feedback: "+updateError.message);return}
 record=updated;
 const {error}=await db.from("student_class_feedback").insert({user_id:user.id,daily_lesson_id:record.id,day_index:record.day_index,public_nickname:nickname,feedback});
 if(error){setStatus("feedbackStatus","Your feedback is saved, but could not be posted to the class wall: "+error.message);return}
 localStorage.setItem("techrise_class_nickname",nickname);
 await db.from("student_onboarding_profiles").update({public_nickname:nickname}).eq("user_id",user.id);
 setStatus("feedbackStatus","Your feedback has been published to the class wall.");
 $("classFeedbackForm").querySelector("button[type=submit]").disabled=true;
 updateTabLocks();switchStage(4);renderActivityStage();
});
function renderActivityStage(){
 if(!record)return;
 $("activityTask").textContent=dailyGuides[activeWeek][activeDay][1];
 $("activityHeading").textContent="Class activity · "+dayTitles[activeWeek][activeDay];
 if(record.activity_score!==null&&record.activity_score!==undefined){
  $("activityReview").hidden=false;$("activityReview").innerHTML='<h3>Activity result: '+record.activity_score+'/10</h3><p>'+escapeHtml(record.activity_review||"")+'</p>';
 }
}
$("classActivityPhoto")?.addEventListener("change",()=>{
 const file=$("classActivityPhoto").files?.[0];if(!file)return;
 if(!["image/jpeg","image/png","image/webp"].includes(file.type)){setStatus("activityStatus","Choose a JPG, PNG or WebP image.");return}
 const preview=$("activityPreview");preview.src=URL.createObjectURL(file);preview.hidden=false;setStatus("activityStatus","Photo selected. Check that it clearly shows your work and contains no private personal information.");
});
function compressImage(file){
 return new Promise((resolve,reject)=>{
  const img=new Image(),url=URL.createObjectURL(file);
  img.onload=()=>{
   const scale=Math.min(1,1200/Math.max(img.width,img.height)),canvas=document.createElement("canvas");
   canvas.width=Math.round(img.width*scale);canvas.height=Math.round(img.height*scale);
   const ctx=canvas.getContext("2d");ctx.drawImage(img,0,0,canvas.width,canvas.height);URL.revokeObjectURL(url);
   canvas.toBlob(blob=>blob?resolve(blob):reject(new Error("Could not prepare the image.")),"image/jpeg",.68);
  };img.onerror=()=>{URL.revokeObjectURL(url);reject(new Error("The image could not be opened."))};img.src=url;
 });
}
$("submitActivity")?.addEventListener("click",async()=>{
 if(!record||!record.quiz_passed||!record.feedback_text){setStatus("activityStatus","Pass the quiz and publish class feedback first.");return}
 const explanation=$("activityExplanation").value.trim();if(explanation.length<20){setStatus("activityStatus","Explain your work in at least 20 characters so the examiner can assess your decisions.");return}
 const file=$("classActivityPhoto").files?.[0];if(!file){setStatus("activityStatus","Take or choose a photo of your completed class activity.");return}
 const btn=$("submitActivity");btn.disabled=true;setStatus("activityStatus","Preparing your photo for the examiner…");
 try{
  const blob=await compressImage(file);if(blob.size>3500*1024)throw new Error("The photo is still too large after compression. Choose a smaller image.");
  const base64=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(String(reader.result).split(",")[1]);reader.onerror=reject;reader.readAsDataURL(blob)});
  setStatus("activityStatus","AI examiner is reviewing the visible evidence…");
  const res=await fetch(API+"/api/assess-project",{method:"POST",headers:{"Content-Type":"text/plain;charset=UTF-8"},body:JSON.stringify({context:Object.assign(context(),{learnerExplanation:explanation}),mimeType:"image/jpeg",imageBase64:base64})});
  const assessment=await res.json();if(!res.ok)throw new Error(assessment.error||"The examiner could not assess this photo.");
  const path=user.id+"/"+record.id+"/"+Date.now()+".jpg";
  const {error:uploadError}=await db.storage.from("class-activity-evidence").upload(path,blob,{contentType:"image/jpeg",upsert:false});
  if(uploadError)throw new Error("The AI reviewed your work, but secure photo storage failed: "+uploadError.message);
  const {data,error}=await db.from("student_daily_lessons").update({activity_path:path,activity_score:assessment.score,activity_review:assessment.summary+" Strengths: "+(assessment.strengths||[]).join("; ")+" Improvements: "+(assessment.improvements||[]).join("; ")}).eq("id",record.id).select("*").single();
  if(error)throw new Error("The activity result could not be saved: "+error.message);
  record=data;rows=rows.map(r=>r.id===record.id?record:r);
  $("activityReview").hidden=false;
  $("activityReview").innerHTML='<h3>AI activity mark: '+assessment.score+'/10</h3><p>'+escapeHtml(assessment.summary)+'</p><h4>What you did well</h4><ul>'+(assessment.strengths||[]).map(x=>'<li>'+escapeHtml(x)+'</li>').join("")+'</ul><h4>What to improve</h4><ul>'+(assessment.improvements||[]).map(x=>'<li>'+escapeHtml(x)+'</li>').join("")+'</ul><p class="notice">AI photo assessment is an initial visual review, not a substitute for a human teacher checking the original work.</p>';
  if(assessment.score>=7){completedDays.add(Number(record.day_index));saveMastery();expectedDay=nextDayFromRows();refresh();renderWeek();setStatus("resultsMessage","You passed both assessments and completed today's class. Your next daily lesson unlocks tomorrow.");}
  else{setStatus("resultsMessage","Your activity scored "+assessment.score+"/10. You need at least 7/10. Return tomorrow to repeat the same topic and submit improved evidence.");}
  updateTabLocks();switchStage(5);renderResults();
 }catch(e){setStatus("activityStatus",e.message)}
 finally{btn.disabled=false}
});
function updateFeedbackFormAccess(){
 const form=$("classFeedbackForm");if(!form)return;
 const canPost=!!(user&&record?.quiz_passed&&!record?.feedback_text);
 form.hidden=!canPost;
 if(!canPost){
  let note=$("feedbackEligibilityNote");
  if(!note){note=document.createElement("p");note.id="feedbackEligibilityNote";note.className="notice";form.parentNode.insertBefore(note,form);}
  note.textContent=!user?"Sign in through the homepage to publish your own reflection. You can still read other learners' published feedback.":record?.feedback_text?"You have already published today's reflection. Explore feedback from other learners below.":"You can read the community feedback wall now. To publish your own reflection, first pass today's quiz.";
 }else{$("feedbackEligibilityNote")?.remove();}
}
function updateTabLocks(){document.querySelectorAll(".journey-tab").forEach(b=>{const n=Number(b.dataset.stage);b.disabled=(n===2&&(!user||!record||(["quiz_failed","activity_failed","completed"].includes(record.status))))||(n===4&&!record?.feedback_text);});updateFeedbackFormAccess();}
function renderResults(){
 const q=record?.quiz_score, a=record?.activity_score;
 $("resultsHeading").textContent=record?"Week "+(Math.floor(record.day_index/7)+1)+" · Day "+(record.day_index%7+1)+" results":"Your learning results";
 $("quizMark").textContent=q===null||q===undefined?"—":q+"/10";
 $("activityMark").textContent=a===null||a===undefined?"—":a+"/10";
 $("totalMark").textContent=q===null||q===undefined||a===null||a===undefined?"—":(q+a)+"/20";
 let msg="Sign in and start your current lesson to see your results.";
 if(record?.status==="completed")msg="Completed. Your next lesson unlocks tomorrow. You cannot complete two lessons in one day.";
 else if(record?.status==="quiz_failed")msg="Quiz not passed. Return tomorrow to repeat this same day with a new AI lesson and fresh questions.";
 else if(record?.status==="activity_failed")msg="Activity not passed. Return tomorrow to repeat this same day and submit stronger practical evidence.";
 else if(record?.quiz_passed&&!record.activity_score)msg="Quiz passed. Your activity submission is still required before progression.";
 else if(record?.quiz_passed&&record.activity_score>=7)msg="Both assessments passed. Your next lesson unlocks tomorrow.";
 $("resultsMessage").textContent=msg;
 $("progressText").textContent=completedDays.size+" of 84 days completed";
 $("progressBar").style.width=(completedDays.size/84*100)+"%";
}
async function loadFeedbackWall(){
 const root=$("classFeedbackWall");if(!root)return;if(!db){root.textContent="The feedback wall is temporarily unavailable. Refresh and try again.";return}root.innerHTML='<p class="notice">Loading published class reflections…</p>';
 const {data,error}=await db.from("student_class_feedback").select("day_index,public_nickname,feedback,created_at").eq("status","published").order("created_at",{ascending:false}).limit(40);
 if(error){root.innerHTML='<p class="notice">The class wall is temporarily unavailable: '+escapeHtml(error.message)+'</p>';return}
 if(!data?.length){root.innerHTML='<p class="notice">No class reflections have been published yet. Be the first learner to share thoughtful feedback after passing a class.</p>';return}
 root.innerHTML=data.map(x=>'<article class="flow-feedback-card"><div class="teacher-label">WEEK '+(Math.floor(x.day_index/7)+1)+' · DAY '+(x.day_index%7+1)+'</div><b>'+escapeHtml(x.public_nickname)+'</b><p>'+escapeHtml(x.feedback)+'</p><small>'+new Date(x.created_at).toLocaleDateString()+'</small></article>').join("");
}
function renderWeek(){
 const current=Math.min(expectedDay,83),w=Math.floor(current/7),d=current%7;
 $("dailyPanel").classList.add("show");
 $("dailyPanel").innerHTML='<div class="eyebrow">YOUR NEXT REQUIRED CLASS</div><h2>Week '+(w+1)+' · '+escapeHtml(curriculum[w][0])+'</h2><p>'+escapeHtml(curriculum[w][1])+'</p><div class="day-grid">'+dayTitles[w].map((t,i)=>{
  const idx=w*7+i,done=completedDays.has(idx),isCurrent=idx===current;
  return '<article class="day-card '+(done?"done ":"")+(isCurrent?"active":"")+'"><small>DAY '+(i+1)+(done?" · MASTERED":isCurrent?" · CURRENT":" · LOCKED")+'</small><b>'+escapeHtml(t)+'</b><span class="notice">'+(done?"Completed":isCurrent?"Today's lesson":"Complete the previous day first")+'</span></article>';
 }).join("")+'</div><p class="notice">Select the current week above to enter the AI classroom. Only one daily lesson is available per day.</p>';
}
window.renderWeek=renderWeek;
$("classNickname").value=localStorage.getItem("techrise_class_nickname")||"";
if(db)syncAuth();else setStatus("classAuthStatus","Could not connect to the learner account service.");
refresh();renderWeek();
})();
