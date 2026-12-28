/* TechRise five-stage classroom journey */
(function(){
"use strict";
const API="https://techrise-ai-tutor.altigoalt.workers.dev";
const SUPABASE_URL="https://pcwyvxomogqhjlqssaop.supabase.co";
const SUPABASE_KEY="sb_publishable_5PTpCIu5Ys6Ra_mT5SL1lQ__E0YC_7G";
let db=null,authListenerAttached=false;
async function ensureSupabaseClient(){
 if(db?.auth?.getSession)return db;
 if(window.TCASupabaseClient?.auth?.getSession){db=window.TCASupabaseClient;return db;}
 if(!window.supabase?.createClient){
  const sources=["https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2","https://unpkg.com/@supabase/supabase-js@2"];
  for(const src of sources){
   try{
    await new Promise((resolve,reject)=>{
     const script=document.createElement("script");let settled=false;
     const timer=setTimeout(()=>finish(new Error("Supabase SDK load timed out")),12000);
     function finish(error){if(settled)return;settled=true;clearTimeout(timer);error?reject(error):resolve();}
     script.src=src;script.onload=()=>finish();script.onerror=()=>finish(new Error("Could not load "+src));
     document.head.appendChild(script);
    });
    if(window.supabase?.createClient)break;
   }catch(error){console.warn("[TechRise auth] SDK source failed:",error);}
  }
 }
 if(!window.supabase?.createClient)throw new Error("The secure sign-in service could not load. Check your connection and refresh.");
 const storageKey="techrise-academy-auth-v1";
 // Migrate a previous Supabase v2 default-key session into the shared academy key.
 if(!localStorage.getItem(storageKey)){
  const legacy=localStorage.getItem("sb-pcwyvxomogqhjlqssaop-auth-token");
  if(legacy){try{JSON.parse(legacy);localStorage.setItem(storageKey,legacy);}catch(_){console.warn("[TechRise auth] Ignored malformed legacy session.");}}
 }
 db=window.supabase.createClient(SUPABASE_URL,SUPABASE_KEY,{
  auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true,storage:window.localStorage,storageKey},
  global:{headers:{"X-Client-Info":"techrise-academy-curriculum"}}
 });
 window.TCASupabaseClient=db;
 return db;
}
const $=id=>document.getElementById(id);
const escapeHtml=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const today=()=>new Date().toISOString().slice(0,10);
let user=null,record=null,expectedDay=nextRequiredIndex(),rows=[],quiz=[],quizAnswers={},quizAttempt=1,examId="",lessonStarted=false,working=false,pendingQuiz=false,quizTimerInterval=null,quizDeadline=0,quizTimeExpired=false;
let thread=[],selectedWeek=Math.floor(expectedDay/7),classTimerInterval=null;
const CLASS_LESSON_MINUTES=30;
const classStartedKey=()=> "techrise-flow-class-started-"+(record?.id||"none");
function startClassTimer(){
 const display=$("classTimerDisplay"),button=$("readyForQuizButton");
 if(!record||!display)return;
 const stored=Number(localStorage.getItem(classStartedKey())||0);
 const startedAt=stored||Date.now();
 if(!stored)localStorage.setItem(classStartedKey(),String(startedAt));
 const deadline=startedAt+CLASS_LESSON_MINUTES*60*1000;
 const tick=()=>{
  const remaining=Math.max(0,deadline-Date.now()),minutes=Math.floor(remaining/60000),seconds=Math.floor((remaining%60000)/1000);
  display.textContent=remaining>0?"Class time remaining: "+String(minutes).padStart(2,"0")+":"+String(seconds).padStart(2,"0"):"Class time complete. Preparing your mandatory quiz…";
  if(remaining<=0){if(working){display.textContent="Class time complete. Waiting for your teacher to finish before opening the quiz…";return;}clearInterval(classTimerInterval);classTimerInterval=null;finishClassAndStartQuiz();}
 };
 if(classTimerInterval)clearInterval(classTimerInterval);
 tick();if(Date.now()<deadline)classTimerInterval=setInterval(tick,1000);
}
const threadKey=()=> "techrise-flow-thread-"+(record?.id||"none");
const quizKey=()=> "techrise-flow-assessment-v2-"+(record?.id||"none");
const answersKey=()=> "techrise-flow-answers-v2-"+(record?.id||"none");
const examKey=()=> "techrise-flow-exam-v2-"+(record?.id||"none");
const setStatus=(id,msg)=>{const n=$(id);if(n)n.textContent=msg};
function switchStage(n){
 const landing=$("curriculum-overview"),list=$("curriculum-list-view"),teacher=$("curriculum-teacher-view"),weeksView=$("weeks"),panel=$("dailyPanel");
 const status=$("stageOneStatus");
 const showLanding=n===0,showWeeks=n===1,showDays=n===2,showClassroom=n===3||n===4;
 landing?.toggleAttribute("hidden",!showLanding);
 list?.toggleAttribute("hidden",showLanding||showClassroom);
 teacher?.toggleAttribute("hidden",!showClassroom);
 weeksView?.toggleAttribute("hidden",!showWeeks);
 panel?.toggleAttribute("hidden",!showDays);
 status?.toggleAttribute("hidden",showClassroom);
 if(showDays)panel?.classList.add("show");else panel?.classList.remove("show");
 const target=showLanding?landing:showDays?panel:showClassroom?teacher:list;
 target?.scrollIntoView({behavior:"auto",block:"start"});
}
window.switchClassroomStage=switchStage;
async function syncAuth(){
 try{await ensureSupabaseClient();}
 catch(error){setStatus("classAuthStatus",error.message||"The secure account service could not load. Refresh the page.");return;}
 const {data,error}=await db.auth.getSession();
 if(error){setStatus("classAuthStatus","We could not restore your saved sign-in: "+error.message+". Return to the homepage only if the problem continues.");return;}
 user=data.session?.user||null;
 if(user){
  const {data:profile}=await db.from("student_onboarding_profiles").select("public_nickname").eq("user_id",user.id).maybeSingle();
  if(profile?.public_nickname){$("classNickname").value=profile.public_nickname;localStorage.setItem("techrise_class_nickname",profile.public_nickname);}
 }
 updateTabLocks();
 if(user){$("classAccountHeading").hidden=false;$("classSignedIn").hidden=false;$("classAccountHeading").textContent="Your TechRise account is connected";$("classSignedIn").textContent="Your learner identity, classroom results and progress are linked to the account you used before entering the homepage.";$("classAuthStatus").textContent="You are signed in. Your curriculum is ready.";await loadProgress();if(location.hash==="#classFeedbackWall")switchStage(3);}
 else{$("classAccountHeading").textContent="Your account needs attention";setStatus("classAuthStatus","Return to the homepage and complete the single TechRise sign-in to access your student account.");}
 if(!authListenerAttached){authListenerAttached=true;db.auth.onAuthStateChange((_event,session)=>{const nextUser=session?.user||null;const userChanged=nextUser?.id!==user?.id;user=nextUser;updateTabLocks();if(user){$("classAccountHeading").hidden=false;$("classSignedIn").hidden=false;$("classAccountHeading").textContent="Your TechRise account is connected";if(userChanged){$("classAuthStatus").textContent="You are signed in. Your curriculum is ready.";loadProgress();}}else if(userChanged||record){record=null;rows=[];completedDays.clear();expectedDay=0;refresh();renderWeek(Math.floor(expectedDay/7));switchStage(0);setStatus("classAuthStatus","Your TechRise sign-in has ended. Return to the homepage to sign in again.");}});
}
}
function nextDayFromRows(){
 const done=new Set(rows.filter(r=>r.status==="completed").map(r=>Number(r.day_index)));
 let n=0;while(n<84&&done.has(n))n++;
 return n;
}
async function loadProgress(){
 const {data,error}=await db.from("student_daily_lessons").select("*").order("lesson_date",{ascending:false});
 if(error){setStatus("classAuthStatus","Could not load your saved classroom record: "+error.message+" You can still view your curriculum while we reconnect.");switchStage(0);refresh();return}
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
   else{
     // Returning to the curriculum always starts at the Weeks screen.
     // The learner explicitly opens their current day to resume the classroom.
     lessonStarted=localStorage.getItem("techrise-flow-started-"+record.id)==="yes";
     thread=loadThread();
     switchStage(0);
     setStatus("stageOneStatus","You have a lesson in progress today. Open your current week and day to resume your classroom.");
   }
 } else {switchStage(0);}
}
async function ensureDailyRecord(){
 if(!user){switchStage(0);setStatus("classAuthStatus","Sign in before starting your first lesson.");return null}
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
function showLockedToday(status){
 lessonStarted=false;
 const title=status==="activity_failed"?"Your practical activity needs improvement.":"You did not reach 8/10 on the quiz.";
 setStatus("stageOneStatus",title+" Your next attempt unlocks tomorrow. You can review your progress, but cannot submit another attempt today.");
 switchStage(0);renderWeek();
}
function showCompletedToday(){
 lessonStarted=false;
 setStatus("stageOneStatus","Lesson completed. Your next day unlocks tomorrow.");
 switchStage(0);renderWeek();
}
function refresh(){
 weeks.innerHTML=curriculum.map((w,i)=>{
   const count=Array.from({length:7},(_,d)=>completedDays.has(i*7+d)).filter(Boolean).length;
   const dailyBlocked=record&&record.lesson_date===today()&&["quiz_failed","activity_failed","completed"].includes(record.status);
   const allowed=i===Math.floor(expectedDay/7)&&expectedDay<84&&!dailyBlocked;
   return '<article class="week '+(count===7?'done':'')+'"><small>WEEK '+String(i+1).padStart(2,"0")+(count===7?'<span class="pill">Completed</span>':'')+'</small><h3>'+escapeHtml(w[0])+'</h3><p>'+escapeHtml(w[1])+'</p><p><b>'+count+'/7 days completed</b></p><button class="btn '+(allowed?'':'alt')+'" type="button" '+(allowed?'':'disabled')+' onclick="openWeek('+i+')">'+(allowed?"View days":"Locked")+'</button></article>';
 }).join("");
 $("progressText").textContent=completedDays.size+" of 84 days completed";
 $("progressBar").style.width=(completedDays.size/84*100)+"%";
 setStatus("stageOneStatus",expectedDay>=84?"All 84 lessons completed.":record&&record.lesson_date===today()?"Today's session is already in progress or completed. You may only work on this same day today.":"Your next required lesson is Week "+(Math.floor(expectedDay/7)+1)+", Day "+(expectedDay%7+1)+".");
}
window.refresh=refresh;
window.openWeek=function(i){
 if(!user){switchStage(0);setStatus('classAuthStatus','Sign in through the homepage before opening your curriculum.');return}
 const currentWeek=Math.floor(expectedDay/7);
 if(i<0||i>currentWeek||i>=curriculum.length){setStatus('stageOneStatus','That week is locked. Complete the earlier lessons first.');return}
 selectedWeek=i;activeWeek=i;activeDay=Math.max(0,Math.min(6,expectedDay-i*7));renderWeek(i);
 switchStage(2);
};
window.openDay=async function(d){
 const idx=selectedWeek*7+d;
 if(idx!==expectedDay){setStatus('stageOneStatus',idx<expectedDay?'That day is already completed. Choose your current available day.':'That day is locked. Complete the previous day first.');return}
 activeWeek=selectedWeek;activeDay=d;record=await ensureDailyRecord();if(!record)return;updateTabLocks();
 if(record.status==='quiz_failed'||record.status==='activity_failed'){showLockedToday(record.status);return}
 if(record.status==='completed'){showCompletedToday();return}
 if(record.quiz_passed){lessonStarted=true;thread=loadThread();switchStage(3);renderDay();return}
 lessonStarted=localStorage.getItem('techrise-flow-started-'+record.id)==='yes';thread=loadThread();switchStage(3);renderDay();
 if(!lessonStarted&&!thread.length)await askTeacher('Welcome the learner to '+dayTitles[activeWeek][activeDay]+'. Ask them to press Start class; do not teach yet.',false);
};
window.resumeLearning=()=>openWeek(Math.floor(expectedDay/7));
window.openLessonResult=(w,d)=>openWeek(w);
window.goToLesson=index=>openWeek(Math.floor(index/7));
function context(){
 const w=activeWeek,d=activeDay,topic=dayTitles[w][d],lessonGoal=curriculum[w][1],lessonExplanation=dailyGuides[w][d][0],practicalActivity=dailyGuides[w][d][1];
 return {week:w+1,weekTitle:curriculum[w][0],day:d+1,dayIndex:record?.day_index,recordId:record?.id,lessonTitle:topic,lessonGoal,lessonExplanation,practicalActivity,reflection:dailyPrompts[w][d],retryNumber:rows.filter(r=>Number(r.day_index)===expectedDay).length,
  teachingScope:{mode:"strict_single_day",currentLessonOnly:true,allowedTopic:topic,allowedGoal:lessonGoal,allowedExplanation:lessonExplanation,allowedPracticalActivity:practicalActivity,allowNextDay:false,allowOtherDays:false,allowUnrelatedTopics:false,
   instructions:"You are teaching ONLY the currently selected lesson shown in this context. Stay inside this exact day's lesson title, goal, explanation and practical activity. Do not preview, teach, mention as lesson content, or move into the next day or any other day. Do not introduce unrelated topics, extra modules, or advanced material outside this day's stated scope. You may answer a learner's question only when it directly helps them understand the current day's topic. If a question is outside scope, briefly say it belongs to another topic/day and guide the learner back to the current lesson. Use new examples only to explain the current topic; examples must not introduce a new topic. Never claim the learner has advanced to another day. Continue teaching this same lesson until the class ends and the mandatory assessment begins."}};
}
function scopedTeacherMessage(message){
 const scope=context().teachingScope;
 return "[STRICT TECHRISE CLASSROOM SCOPE]\nTeach only: "+scope.allowedTopic+".\nToday's goal: "+scope.allowedGoal+".\nToday's lesson material: "+scope.allowedExplanation+".\nToday's practical activity: "+scope.allowedPracticalActivity+".\nDo not teach Day "+(activeDay+2)+" or any other day, preview future lessons, or introduce unrelated topics. If asked about something outside this exact lesson, politely redirect to today's topic. Keep every example and explanation relevant to today's lesson.\n[LEARNER MESSAGE]\n"+message;
}
function loadThread(){try{return JSON.parse(localStorage.getItem(threadKey())||"[]")}catch{return[]}}
function saveThread(){try{localStorage.setItem(threadKey(),JSON.stringify(thread.slice(-40)))}catch{}}
function appendMessage(text,role){
 const box=$("classroomMessages");if(!box)return;
 const div=document.createElement("div");div.className="classroom-message "+(role==="user"?"student":"teacher");div.textContent=text;box.append(div);box.scrollTop=box.scrollHeight;
}
function drawThread(){
 const box=$("classroomMessages");if(!box)return;box.replaceChildren();
 if(!thread.length)appendMessage("Welcome to your TechRise classroom. I’m your AI teacher for this lesson. Press Start class when you are ready, and I will prepare today’s lesson for you.", "assistant");
 else thread.forEach(m=>appendMessage(m.content,m.role));
}
async function askTeacher(message,showStudent){
 const send=$("classroomSendButton"),status=$("classroomChatStatus");
 if(working)return;working=true;if(send)send.disabled=true;setStatus("classroomChatStatus","Your AI teacher is preparing a response…");
 if(showStudent){thread.push({role:"user",content:message});saveThread();appendMessage(message,"user")}
 const pending=document.createElement("div");pending.className="classroom-message teacher";pending.textContent="Your teacher is thinking…";$("classroomMessages")?.append(pending);
 let lastError=null;
 try{
  let data=null;
  for(let attempt=0;attempt<3;attempt++){
   try{
    if(attempt>0){pending.textContent="Connection interrupted. Reconnecting to your teacher… (attempt "+(attempt+1)+" of 3)";setStatus("classroomChatStatus","Reconnecting securely to your AI teacher…");await new Promise(resolve=>setTimeout(resolve,900*attempt));}
    const response=await window.techriseFetchAI("/api/tutor",{message:scopedTeacherMessage(message),context:context(),history:thread.slice(-12)});
    let payload={};try{payload=await response.json()}catch(_){throw new Error("The AI teacher returned an unreadable response.")}
    if(!response.ok){const error=new Error(payload.error||"The AI teacher is temporarily unavailable.");error.status=response.status;error.retryable=payload.retryable;throw error;}
    if(typeof payload.reply!=="string"||!payload.reply.trim())throw new Error("The AI teacher returned an empty response. Please try again.");
    data=payload;lastError=null;break;
   }catch(error){
    lastError=error;
    const retryable=error?.retryable===true||error?.code==="TCA_AI_TIMEOUT"||error instanceof TypeError||error.status===408||(error.status>=500&&error.retryable!==false);
    if(!retryable||attempt===2)throw error;
   }
  }
  if(!data)throw lastError||new Error("The AI teacher is temporarily unavailable.");
  pending.remove();thread.push({role:"assistant",content:data.reply});saveThread();appendMessage(data.reply,"assistant");
  setStatus("classroomChatStatus","Your AI teacher is here. Ask questions and discuss the lesson freely.");
 }catch(e){
  pending.remove();
  const messageText=e?.message||"The AI teacher is temporarily unavailable.";
  const safeReason=String(messageText).slice(0,180);
  const needsSignIn=e?.code==="TCA_AUTH_REQUIRED"||e?.status===401;
  const usageLimit=e?.status===429;
  const dailyLimit=usageLimit&&/daily AI allowance|shared daily AI allowance/i.test(messageText);
  const minuteLimit=usageLimit&&/per minute|wait a little/i.test(messageText);
  const quotaNotice=dailyLimit
    ?"Your daily AI allowance has been used. This is an expected usage limit, not a connection or sign-in error. It will reset tomorrow. Your lesson progress is safe."
    :minuteLimit
      ?"You have reached the short-term AI usage limit. This is an expected usage limit, not a connection error. Please wait a minute before trying again."
      :usageLimit
        ?"The AI service has reached a usage limit. This is an expected limit, not a connection error. Please try again after the limit resets."
        :"";
  const currentLesson=context();
  const savedLessonFallback=needsSignIn?"":"\n\nSaved lesson notes:\n"+String(currentLesson.lessonExplanation||"").slice(0,1400)+"\n\nToday's practical activity:\n"+String(currentLesson.practicalActivity||"").slice(0,700);
  if(usageLimit){
    setStatus("classroomChatStatus",quotaNotice+" Your saved lesson and progress remain available.");
    appendMessage(quotaNotice+"\n\nYou can continue reading today's lesson and complete the non-AI learning tasks."+savedLessonFallback,"assistant");
  }else{
    setStatus("classroomChatStatus",safeReason+" Your lesson progress is safe. "+(needsSignIn?"Please sign in again.":"You can continue with the saved lesson notes and retry the live teacher."));
    appendMessage("I’m having trouble connecting to the live AI teacher: "+safeReason+" Your lesson has not been marked complete, and your progress is safe."+savedLessonFallback, "assistant");
    if(!needsSignIn){
      const retry=document.createElement("button");retry.type="button";retry.className="quiz-start";retry.textContent="Try teacher again";retry.addEventListener("click",()=>{retry.remove();askTeacher(message,false)},{once:true});$("classroomMessages")?.append(retry);
    }
  }
  console.warn("[TechRise classroom] AI teacher request failed:",messageText);
 }finally{working=false;if(send)send.disabled=!lessonStarted}
}
window.startClassroomLesson=async function(){
 if(!record||record.status!=="in_progress"||working)return;
 lessonStarted=true;localStorage.setItem("techrise-flow-started-"+record.id,"yes");
 localStorage.setItem(classStartedKey(),String(Date.now()));
 $("lessonStartPanel").hidden=true;$("classroomChatPanel").hidden=false;$("readyForQuizPanel").hidden=false;
 const reply=$("classroomReplyInput"),send=$("classroomSendButton");
 if(reply)reply.disabled=false;if(send)send.disabled=false;
 $("classroomChatForm")?.addEventListener("submit",e=>{e.preventDefault();const input=$("classroomReplyInput"),m=input.value.trim();if(m){input.value="";askTeacher(m,true)}});
 $("classroomReplyInput")?.addEventListener("keydown",e=>{if(e.key==="Enter"&&!e.shiftKey){e.preventDefault();$("classroomChatForm")?.requestSubmit()}});
 $("readyForQuizButton")?.addEventListener("click",finishClassAndStartQuiz);
 drawThread();
 startClassTimer();
 await askTeacher("Begin today’s full classroom lesson. Teach me step by step using a clear explanation, a new worked example, guided practice, a challenging independent task and checks for understanding. Do not give me the quiz yet. Use the topic-relevant visual shown above as one reference, but vary your teaching aids across lessons: when useful, describe a fresh labelled diagram, comparison, flowchart, real-world photo or worked visual example. Do not force images into topics where they add no learning value. Ask me to respond during the lesson and adapt your teaching to my replies. When I say I am ready, help me prepare for the 10-question assessment.",false);
};
$("classroomChatForm")?.addEventListener("submit",e=>{
 e.preventDefault();const input=$("classroomReplyInput"),message=input.value.trim();if(!message||!lessonStarted)return;input.value="";askTeacher(message,true);
});
function renderDay(){
 document.body.classList.remove("tca-quiz-fullscreen");
 if(record?.quiz_passed){renderActivityStep();return}
 const topic=dayTitles[activeWeek][activeDay],guide=dailyGuides[activeWeek][activeDay],lessonImage=visualFor(activeWeek,activeDay+2);
 $("dayContent").innerHTML='<div class="eyebrow">STEP 1 OF 3 · AI TEACHER</div><h2>'+escapeHtml(topic)+'</h2><p class="flow-muted">Learn with your teacher, then complete the quiz and practical activity.</p><figure class="lesson-visual-image"><img src="'+lessonImage[0]+'" alt="'+escapeHtml(lessonImage[1])+'" loading="lazy"><figcaption>'+escapeHtml(lessonImage[1])+'</figcaption></figure>'+
 '<section class="flow-start" id="lessonStartPanel" '+(lessonStarted?'hidden':'')+'><div class="teacher-label">YOUR TEACHER IS READY</div><h3>Welcome to class.</h3><p>Today’s learning focus: <b>'+escapeHtml(topic)+'</b>.</p><p>Your teacher will teach the lesson after you press Start. The class includes explanation, examples, guided practice and a difficult independent task.</p><button class="quiz-start" type="button" onclick="startClassroomLesson()">Start class</button></section>'+
 '<section class="classroom-chat" id="classroomChatPanel"><div class="chat-heading"><button class="classroom-mobile-back" type="button" onclick="switchClassroomStage(2)">← Back to week days</button><div><div class="teacher-label">LIVE AI TEACHER</div><h3>Ask, answer, challenge and learn</h3><p>Keep the conversation focused on today’s lesson. Your teacher can explain concepts in another way and work through examples with you.</p></div><span class="chat-online"><i></i> AI teacher</span></div><div class="chat-context"><b>Topic:</b> '+escapeHtml(topic)+'</div><div id="classroomMessages" class="classroom-messages" role="log" aria-live="polite"></div><form id="classroomChatForm" class="classroom-chat-form"><textarea id="classroomReplyInput" rows="2" maxlength="2000" placeholder="Ask your teacher or share your thinking…" aria-label="Message your AI teacher" '+(lessonStarted?'':'disabled')+'></textarea><div class="classroom-chat-actions"><span class="chat-input-hint">Enter to send · Shift + Enter for a new line</span><button class="chat-send" id="classroomSendButton" type="submit" '+(lessonStarted?'':'disabled')+'>Send</button></div></form><p id="classroomChatStatus" class="notice" role="status">Your conversation is saved privately to your TechRise account.</p></section>'+
 '<div class="notice">Next: 2. Quiz · 3. Practical activity</div><section class="ready-panel" id="readyForQuizPanel" '+(lessonStarted?'':'hidden')+'><h3>Step 2 · Mandatory mastery quiz</h3><p>Your quiz is compulsory. It starts automatically after the 30-minute class period, or immediately when you finish the lesson early. You need at least 8/10 to continue.</p><p id="classTimerDisplay" class="notice" role="timer" aria-live="off">Class timer starts when class begins.</p><button id="readyForQuizButton" class="quiz-start" type="button">Finish class &amp; start mandatory quiz</button></section><section id="flowQuizArea" class="quiz-area" hidden></section>';
 drawThread();
 if(lessonStarted){
  $("classroomChatForm")?.addEventListener("submit",e=>{e.preventDefault();const input=$("classroomReplyInput"),m=input.value.trim();if(m){input.value="";askTeacher(m,true)}});
  $("readyForQuizButton")?.addEventListener("click",finishClassAndStartQuiz);
  startClassTimer();
 }
}
window.renderDay=renderDay;
function finishClassAndStartQuiz(){
 if(!record||record.status!=="in_progress"||record.quiz_passed)return;
 if(classTimerInterval){clearInterval(classTimerInterval);classTimerInterval=null;}
 pendingQuiz=false;
 const button=$("readyForQuizButton");
 if(button){button.disabled=true;button.textContent="Preparing your mandatory quiz…";}
 generateQuiz();
}
async function generateQuiz(){
 if(!record||record.status!=="in_progress"||record.quiz_passed||!lessonStarted)return;
 const button=$("readyForQuizButton");
 try{
  const savedQuiz=localStorage.getItem(quizKey()),savedExam=localStorage.getItem(examKey());
  if(savedQuiz&&savedExam){try{const cached=JSON.parse(savedQuiz);if(Array.isArray(cached)&&cached.length===10){quiz=cached;examId=savedExam;quizAnswers=JSON.parse(localStorage.getItem(answersKey())||"{}");renderQuiz();return;}}catch{}localStorage.removeItem(quizKey());localStorage.removeItem(examKey());}
  if(!db?.functions?.invoke)throw new Error("Your secure classroom connection is still starting. Please try again.");
  if(button){button.disabled=true;button.textContent="Preparing 10 difficult questions…";}
  document.body.classList.add("tca-quiz-fullscreen");
  const quizArea=$("flowQuizArea");if(quizArea){quizArea.hidden=false;quizArea.innerHTML=`<div class="quiz-loading"><h2>Preparing your quiz…</h2><p>Your AI teacher has finished. Please wait while your 10 questions are prepared.</p></div>`;}
  setStatus("classroomChatStatus","Building your 10-question mastery quiz…");
  const previous=rows.filter(r=>Number(r.day_index)===expectedDay).length;quizAttempt=previous+1;
  const bankKey="techrise-flow-quiz-bank-day-"+expectedDay;
  let avoidQuestions=[];try{avoidQuestions=JSON.parse(localStorage.getItem(bankKey)||"[]")}catch{}
  const {data,error}=await db.functions.invoke("techrise-assessment",{body:{action:"create-quiz",recordId:record.id,context:context(),attemptNumber:quizAttempt,avoidQuestions:avoidQuestions.slice(-30)}});
  if(error||data?.error)throw new Error(data?.error||error?.message||"The quiz service could not generate your questions.");
  if(!Array.isArray(data?.questions)||data.questions.length!==10||!data.questions.every(q=>typeof q.question==="string"&&Array.isArray(q.options)&&q.options.length>=2))throw new Error("The quiz service returned an incomplete question set. Please try again.");
  if(typeof data.examId!=="string"||!data.examId)throw new Error("The secure quiz session was not created. Please try again.");
  quiz=data.questions;examId=data.examId;quizAnswers={};
  try{localStorage.setItem(bankKey,JSON.stringify(avoidQuestions.concat(quiz.map(q=>q.question)).slice(-30)));localStorage.setItem(quizKey(),JSON.stringify(quiz));localStorage.setItem(examKey(),examId);localStorage.setItem(answersKey(),"{}")}catch{}
  renderQuiz();setStatus("classroomChatStatus",data.fallback?"Your quiz is ready from the secure TechRise lesson question bank. Answer all ten questions.":"Your mandatory quiz is ready. Answer all ten questions.");
 }catch(e){
  console.error("[TechRise quiz] Generation failed:",e);
  const message=e?.message||"Quiz generation failed. Please try again."; 
  document.body.classList.add("tca-quiz-fullscreen");
  const area=$("flowQuizArea");
  if(area){area.hidden=false;area.innerHTML=`<div class="quiz-error"><h2>We could not prepare your quiz</h2><p>${escapeHtml(message)}</p><button class="quiz-start" type="button" id="retryQuizGeneration">Try generating the quiz again</button></div>`;area.querySelector("#retryQuizGeneration").addEventListener("click",generateQuiz);}
  if(button){button.disabled=false;button.textContent="Try generating the challenge again";}
 }
}
function startQuizTimer(){
 if(quizTimerInterval)clearInterval(quizTimerInterval);
 quizTimeExpired=false;quizDeadline=Date.now()+10*60*1000;
 const display=$("quizCountdown");
 const tick=()=>{
  const remaining=Math.max(0,quizDeadline-Date.now()),m=Math.floor(remaining/60000),s=Math.floor((remaining%60000)/1000);
  if(display)display.textContent=remaining>0?"Time remaining: "+String(m).padStart(2,"0")+":"+String(s).padStart(2,"0"):"Time is up — submit your answers now.";
  if(remaining<=0){clearInterval(quizTimerInterval);quizTimerInterval=null;quizTimeExpired=true;
   $("flowQuizArea")?.querySelectorAll('input[type="radio"]').forEach(input=>input.disabled=true);
   const submit=$("submitFlowQuiz");if(submit){submit.disabled=false;submit.textContent="Submit answers before leaving";submit.scrollIntoView({behavior:"smooth",block:"center"});}
  }
 };
 tick();quizTimerInterval=setInterval(tick,1000);
}
function renderQuiz(){
 if(quizTimerInterval)clearInterval(quizTimerInterval);
 const area=$("flowQuizArea");document.body.classList.add("tca-quiz-fullscreen");area.hidden=false;$("readyForQuizPanel").hidden=true;
 area.innerHTML='<div class="teacher-label">10-QUESTION MASTERY EXAMINATION</div><div id="quizCountdown" role="timer" aria-live="polite">Time remaining: 10:00</div><h3>'+escapeHtml(dayTitles[activeWeek][activeDay])+'</h3><p>Ten difficult scenario-based questions. Every question is worth one mark. You need at least 8/10. You have 10 minutes to complete this assessment. You have one attempt today; if you do not pass, return tomorrow to repeat this topic with a fresh lesson and question set.</p>'+
 quiz.map((q,i)=>'<fieldset class="assessment-question"><legend><b>'+ (i+1)+'. '+escapeHtml(q.question)+'</b></legend><div class="quiz-options">'+q.options.map((o,j)=>'<label class="flow-option"><input type="radio" name="flow-q-'+i+'" value="'+j+'"> '+escapeHtml(o)+'</label>').join("")+'</div></fieldset>').join("")+
 '<button class="quiz-start" type="button" id="submitFlowQuiz">Submit all 10 answers</button><p class="notice">Answer every question before submitting. You cannot retake the quiz today.</p>';
 area.querySelectorAll('input[type="radio"]').forEach(input=>input.addEventListener("change",e=>{quizAnswers[e.target.name]=Number(e.target.value);try{localStorage.setItem(answersKey(),JSON.stringify(quizAnswers))}catch{}}));
 $("submitFlowQuiz").addEventListener("click",submitQuiz);
 startQuizTimer();
}
async function submitQuiz(){
 if(working)return;
 if(Object.keys(quizAnswers).length!==10){setStatus("classroomChatStatus",quizTimeExpired?"Time is up. Please answer every question to submit your assessment.":"Answer all ten questions before submitting.");return}
 if(!examId){setStatus("classroomChatStatus","The secure assessment session is missing. Reopen today’s challenge.");return}
 if(quizTimerInterval){clearInterval(quizTimerInterval);quizTimerInterval=null;}
 working=true;$("submitFlowQuiz").disabled=true;
 try{
  const answers=Array.from({length:10},(_,i)=>quizAnswers["flow-q-"+i]);
  const {data,error}=await db.functions.invoke("techrise-assessment",{body:{action:"submit-quiz",recordId:record.id,examId,answers}});
  if(error||data?.error)throw new Error(data?.error||error?.message||"The server could not grade this quiz.");
  const {score,passed,review,record:updated}=data;
  record=updated;rows=rows.map(r=>r.id===record.id?record:r);localStorage.removeItem(answersKey());
  $("flowQuizArea").innerHTML='<div class="quiz-review"><h3>Quiz result: '+score+'/10</h3><p><b>'+(passed?"Passed. Your practical activity is next.":"Not passed. You need 8/10. Return tomorrow to try again.")+'</b></p><details><summary>Review your answers</summary>'+review.map((r,i)=>'<article class="assessment-question"><b>'+(i+1)+'. '+escapeHtml(r.question)+'</b><p>'+(r.correct?"Correct":"Review this concept")+'</p><p>'+escapeHtml(r.explanation)+'</p></article>').join("")+'</details></div>';
  if(passed){
   localStorage.removeItem("techrise-flow-started-"+record.id);
   lessonStarted=false;
   renderActivityStep();
  }else{
   setStatus("stageOneStatus","Quiz not passed. Return tomorrow to repeat this lesson.");
   switchStage(0);renderWeek();
  }
 }catch(e){setStatus("classroomChatStatus",e.message);$("submitFlowQuiz").disabled=false}
 finally{working=false}
}
$("classFeedbackForm")?.addEventListener("submit",async e=>{
 e.preventDefault();if(!record||!record.quiz_passed){setStatus("feedbackStatus","Pass today’s quiz before publishing class feedback.");return}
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
function renderActivityStep(){
 document.body.classList.remove("tca-quiz-fullscreen");
 if(!record||!record.quiz_passed)return;
 const task=dailyGuides[activeWeek][activeDay][1];
 $("dayContent").innerHTML='<div class="eyebrow">STEP 3 OF 3 · PRACTICAL ACTIVITY</div><h2>'+escapeHtml(dayTitles[activeWeek][activeDay])+'</h2><p class="flow-muted">Quiz passed: '+record.quiz_score+'/10. Complete the task below and submit your work to finish today’s lesson.</p><section class="lesson-step"><h3>Your task</h3><p id="activityTask">'+escapeHtml(task)+'</p></section><section class="lesson-step"><h3>Submit your work</h3><ol><li>Complete the task above.</li><li>Take a clear photo or screenshot of your finished work.</li><li>Briefly explain what you did.</li><li>Submit both below for assessment.</li></ol><label for="activityExplanation"><b>What did you do?</b></label><textarea id="activityExplanation" rows="3" maxlength="700" placeholder="Explain the steps you took and what your work shows." style="display:block;width:100%;margin:8px 0 14px;padding:12px;border:1px solid var(--line);border-radius:10px;font:inherit"></textarea><label for="classActivityPhoto"><b>Photo or screenshot of your work</b></label><input id="classActivityPhoto" type="file" accept="image/jpeg,image/png,image/webp" capture="environment" style="display:block;margin:8px 0"><img id="activityPreview" alt="Preview of your submitted work" hidden style="max-width:100%;max-height:260px;border-radius:12px;margin-top:8px"><p class="notice">Accepted: JPG, PNG or WebP. Do not include passwords, phone numbers, addresses or other private information.</p><button id="submitActivity" class="quiz-start" type="button">Submit activity</button><p id="activityStatus" class="notice" role="status">You need at least 7/10 on this activity to complete today’s lesson.</p></section>';
 const photo=$("classActivityPhoto");
 photo?.addEventListener("change",()=>{
  const file=photo.files?.[0];if(!file)return;
  if(!["image/jpeg","image/png","image/webp"].includes(file.type)){photo.value="";setStatus("activityStatus","Choose a JPG, PNG or WebP image.");return}
  const preview=$("activityPreview");preview.src=URL.createObjectURL(file);preview.hidden=false;
 });
 $("submitActivity")?.addEventListener("click",submitActivityEvidence);
 switchStage(3);
}
function compressImage(file){
 return new Promise((resolve,reject)=>{
  const img=new Image(),url=URL.createObjectURL(file);
  img.onload=()=>{
   const scale=Math.min(1,1200/Math.max(img.width,img.height)),canvas=document.createElement("canvas");
   canvas.width=Math.round(img.width*scale);canvas.height=Math.round(img.height*scale);
   const ctx=canvas.getContext("2d");ctx.drawImage(img,0,0,canvas.width,canvas.height);URL.revokeObjectURL(url);
   canvas.toBlob(blob=>blob?resolve(blob):reject(new Error("Could not prepare the image.")),"image/jpeg",.68);
  };
  img.onerror=()=>{URL.revokeObjectURL(url);reject(new Error("The image could not be opened."))};
  img.src=url;
 });
}
async function submitActivityEvidence(){
 if(working||!record?.quiz_passed||record.activity_score!==null&&record.activity_score!==undefined)return;
 const explanation=$("activityExplanation").value.trim(),file=$("classActivityPhoto").files?.[0];
 if(explanation.length<20){setStatus("activityStatus","Please explain your work in at least 20 characters.");return}
 if(!file){setStatus("activityStatus","Please add a photo or screenshot of your completed work.");return}
 const btn=$("submitActivity");working=true;btn.disabled=true;setStatus("activityStatus","Preparing your submission…");
 try{
  const blob=await compressImage(file);if(blob.size>3500*1024)throw new Error("The image is too large. Choose a smaller photo or screenshot.");
  const path=user.id+"/"+record.id+"/"+Date.now()+".jpg";
  const {error:uploadError}=await db.storage.from("class-activity-evidence").upload(path,blob,{contentType:"image/jpeg",upsert:false});
  if(uploadError)throw new Error("Could not upload your work: "+uploadError.message);
  setStatus("activityStatus","Your work is being assessed…");
  const {data,error}=await db.functions.invoke("techrise-assessment",{body:{action:"submit-activity",recordId:record.id,activityPath:path,learnerExplanation:explanation,context:context()}});
  if(error||data?.error)throw new Error(data?.error||error?.message||"Your activity could not be assessed.");
  record=data.record;rows=rows.map(r=>r.id===record.id?record:r);
  const a=data.assessment;
  $("dayContent").innerHTML='<div class="eyebrow">PRACTICAL ACTIVITY RESULT</div><h2>'+a.score+'/10</h2><p>'+escapeHtml(a.summary||"Your work has been assessed.")+'</p><p><b>'+(a.score>=7?"Activity passed. You have completed today’s lesson.":"You need at least 7/10. Your next attempt unlocks tomorrow.")+'</b></p><details><summary>View feedback</summary><p><b>What went well</b></p><ul>'+(a.strengths||[]).map(x=>'<li>'+escapeHtml(x)+'</li>').join("")+'</ul><p><b>What to improve</b></p><ul>'+(a.improvements||[]).map(x=>'<li>'+escapeHtml(x)+'</li>').join("")+'</ul></details><p class="notice">Activity review is AI-assisted and may not replace a teacher’s review.</p><button class="btn alt" type="button" onclick="switchClassroomStage(1)">Back to curriculum</button>';
  if(a.score>=7){
   await loadProgress();
   setStatus("stageOneStatus","You passed the quiz and activity. Today’s lesson is complete. Your next lesson unlocks tomorrow.");
  }else{
   await loadProgress();
   setStatus("stageOneStatus","Activity not passed. Return tomorrow to repeat this lesson and submit improved work.");
  }
 }catch(e){setStatus("activityStatus",e.message);btn.disabled=false}
 finally{working=false}
}
function updateFeedbackFormAccess(){
 const form=$("classFeedbackForm");if(!form)return;
 const canPost=!!(user&&record?.quiz_passed&&!record?.feedback_text);
 form.hidden=!canPost;
 if(!canPost){
  let note=$("feedbackEligibilityNote");
  if(!note){note=document.createElement("p");note.id="feedbackEligibilityNote";note.className="notice";form.parentNode.insertBefore(note,form);}
  note.textContent=!user?"Sign in through the homepage to publish your own reflection. You can still read other learners' published feedback.":record?.feedback_text?"You have already published today’s reflection. Explore feedback from other learners below.":"You can read the community feedback wall now. To publish your own reflection, first pass today’s quiz.";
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
function visualFor(index,day){
 const options=[
 ['https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&w=1200&q=80','Digital learning'],
 ['https://images.unsplash.com/photo-1550751827-4bd374c3f58b?auto=format&fit=crop&w=1200&q=80','Cybersecurity'],
 ['https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=1200&q=80','Computer hardware'],
 ['https://images.unsplash.com/photo-1555949963-aa79dcee981c?auto=format&fit=crop&w=1200&q=80','Programming'],
 ['https://images.unsplash.com/photo-1547658719-da2b51169166?auto=format&fit=crop&w=1200&q=80','Web design'],
 ['https://images.unsplash.com/photo-1559028012-481c04fa702d?auto=format&fit=crop&w=1200&q=80','Project collaboration'],
 ['https://images.unsplash.com/photo-1509062522246-3755977927d7?auto=format&fit=crop&w=1200&q=80','Classroom learning']];
 const title=(curriculum[index]?.[0]||'').toLowerCase();
 const base=/safe|privacy|security/.test(title)?1:/computer|hardware|internet|data/.test(title)?2:/web|design|graphic|creative/.test(title)?4:/project|team|career/.test(title)?5:/coding|program|app|software/.test(title)?3:0;
 return options[(base+(day||0))%options.length];
}
function renderWeek(weekIndex=selectedWeek){
 const w=Math.max(0,Math.min(curriculum.length-1,Number(weekIndex)||0));selectedWeek=w;activeWeek=w;
 const current=Math.min(expectedDay,83),currentWeek=Math.floor(current/7);
 const wi=visualFor(w,0);$('dailyPanel').classList.add('show');
 $('dailyPanel').innerHTML='<button class="btn alt" type="button" onclick="switchClassroomStage(1)">← Back to weeks</button><div class="eyebrow">WEEK '+(w+1)+' · '+(w<currentWeek?'COMPLETED CONTENT':w===currentWeek?'CURRENT WEEK':'LOCKED')+'</div><h2>Week '+(w+1)+' · '+escapeHtml(curriculum[w][0])+'</h2><p>'+escapeHtml(curriculum[w][1])+'</p><figure class="week-visual"><img src="'+wi[0]+'" alt="'+escapeHtml(wi[1])+'" loading="lazy"><figcaption>'+escapeHtml(wi[1])+'</figcaption></figure><div class="day-grid">'+dayTitles[w].map((t,i)=>{
  const idx=w*7+i,done=completedDays.has(idx),available=idx===current,locked=idx>current,di=visualFor(w,i+1);
  const label=done?'COMPLETED':available?'AVAILABLE':'LOCKED';
  const detail=done?'Mastered':available?(record?.quiz_passed?'Quiz passed · activity due':'Ready to begin'):'Complete the previous day first';
  return '<button class="day-card '+(done?'done ':'')+(available?'active ':'')+(locked?'locked':'')+'" type="button" '+(available?'onclick="openDay('+i+')"':'disabled')+'><img class="day-thumb" src="'+di[0]+'" alt="" loading="lazy"><small>DAY '+(i+1)+' · '+label+'</small><b>'+escapeHtml(t)+'</b><span class="notice">'+detail+'</span><span class="day-open">'+(available?'Open classroom':done?'Completed':'Locked')+'</span></button>';
 }).join('')+'</div><p class="notice">Choose an available day to enter its classroom. Each day opens its own lesson, AI teacher, quiz and practical activity.</p>';
}
window.renderWeek=renderWeek;
$("classNickname").value=localStorage.getItem("techrise_class_nickname")||"";
// Always render the curriculum landing stage immediately. Authentication and progress
// restoration happen asynchronously and must never leave the page stuck on a hidden view.
switchStage(0);
syncAuth();
refresh();renderWeek();
})();
