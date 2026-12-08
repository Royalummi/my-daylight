const STORE_KEY="daylight-assistant-v1";
const dateKey=(date=new Date())=>{const d=new Date(date);d.setMinutes(d.getMinutes()-d.getTimezoneOffset());return d.toISOString().slice(0,10)};
const todayKey=()=>dateKey();
const mondayKey=()=>{const d=new Date();d.setHours(0,0,0,0);d.setDate(d.getDate()-((d.getDay()+6)%7));return dateKey(d)};
const makeId=()=>globalThis.crypto?.randomUUID?.()||`${Date.now()}-${Math.random()}`;
const starter=()=>({tasks:[],priorities:[],habits:[{id:makeId(),name:"Move my body",done:false,date:todayKey()},{id:makeId(),name:"MBA study",done:false,date:todayKey()},{id:makeId(),name:"Create something",done:false,date:todayKey()}],study:[],career:[],content:[],reviews:[]});
let state=loadState(),installPrompt=null,toastTimer;
function loadState(){try{const saved=JSON.parse(localStorage.getItem(STORE_KEY));return saved?{...starter(),...saved}:starter()}catch{return starter()}}
function persistState(){localStorage.setItem(STORE_KEY,JSON.stringify(state));window.dispatchEvent(new Event("daylight:local-state-changed"))}
function save(){persistState();render()}
function esc(value=""){return String(value).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function toast(message){const el=document.querySelector("#toast");if(!el)return;el.textContent=message;el.classList.add("show");clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove("show"),2600)}
function cleanDaily(){if(state.habits.some(h=>h.date!==todayKey())){state.habits=state.habits.map(h=>({...h,done:false,date:todayKey()}));persistState()}}
function renderTaskList(tasks){return tasks.length?tasks.map(t=>`<div class="task-row ${t.done?"done":""}"><button type="button" class="check-circle" data-task="${esc(t.id)}" aria-label="${t.done?"Mark incomplete":"Mark complete"}: ${esc(t.text)}" aria-pressed="${Boolean(t.done)}">${t.done?`<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="m5 12 4 4L19 6"/></svg>`:""}</button><span class="task-label">${esc(t.text)}</span><span class="task-time">${t.time?esc(formatTime(t.time)):"Today"}${t.remind?" · reminder":""}</span><button type="button" class="task-delete" data-delete-task="${esc(t.id)}" aria-label="Delete ${esc(t.text)}">×</button></div>`).join(""):`<div class="empty-state"><div class="empty-title">Nothing on your list yet</div><div class="empty-sub">Capture one priority or task above to begin.</div></div>`}
function formatTime(value){const [hour,minute]=value.split(":").map(Number);if(!Number.isFinite(hour)||!Number.isFinite(minute))return value;return new Intl.DateTimeFormat(undefined,{hour:"numeric",minute:"2-digit"}).format(new Date(2000,0,1,hour,minute))}
function renderPriorities(priorities){return priorities.map(p=>`<div class="priority-pill"><span class="priority-dot"></span><span>${esc(p.text)}</span><button type="button" data-remove-priority="${esc(p.id)}" aria-label="Remove priority ${esc(p.text)}">×</button></div>`).join("")}
function render(){
  cleanDaily();
  const tasks=state.tasks.filter(t=>t.date===todayKey()).sort((a,b)=>Number(a.done)-Number(b.done));
  const done=tasks.filter(t=>t.done).length,total=tasks.length,pct=total?Math.round(done/total*100):0;
  const progress=document.querySelector("#priorityProgress");
  progress.style.width=`${pct}%`;
  progress.closest("[role=progressbar]")?.setAttribute("aria-valuenow",String(pct));
  document.querySelector("#priorityBadge").textContent=total?`${done} / ${total} done`:"No tasks yet";
  const taskMarkup=renderTaskList(tasks);
  document.querySelector("#taskList").innerHTML=taskMarkup;
  document.querySelector("#planTaskList").innerHTML=taskMarkup;
  document.querySelectorAll("[data-task]").forEach(button=>button.onclick=()=>{const task=state.tasks.find(t=>t.id===button.dataset.task);if(task){task.done=!task.done;save()}});
  document.querySelectorAll("[data-delete-task]").forEach(button=>button.onclick=()=>{state.tasks=state.tasks.filter(t=>t.id!==button.dataset.deleteTask);save()});

  const priorities=state.priorities.filter(p=>p.date===todayKey());
  document.querySelector("#priorityList").innerHTML=renderPriorities(priorities);
  document.querySelector("#planPriorityList").innerHTML=renderPriorities(priorities);
  document.querySelectorAll("[data-remove-priority]").forEach(button=>button.onclick=()=>{state.priorities=state.priorities.filter(p=>p.id!==button.dataset.removePriority);save()});

  const habitsMarkup=state.habits.map(h=>`<button type="button" class="habit-pill ${h.done?"done":""}" data-habit="${esc(h.id)}" aria-pressed="${Boolean(h.done)}"><span class="habit-dot"></span>${esc(h.name)}</button>`).join("")||`<p class="empty-state">Add one small habit to check in on.</p>`;
  document.querySelector("#habitList").innerHTML=habitsMarkup;
  document.querySelector("#todayHabitList").innerHTML=habitsMarkup;
  const habitsDone=state.habits.filter(h=>h.done).length;
  document.querySelector("#habitBadge").textContent=`${habitsDone}/${state.habits.length} done`;
  document.querySelectorAll("[data-habit]").forEach(button=>button.onclick=()=>{const habit=state.habits.find(h=>h.id===button.dataset.habit);if(habit){habit.done=!habit.done;save()}});

  const week=mondayKey();
  const studyMinutes=state.study.filter(s=>s.week===week).reduce((sum,s)=>sum+Number(s.minutes||0),0);
  const careerCount=state.career.filter(c=>c.week===week).length;
  const reviewCount=state.reviews.length;
  const studyTotalEl=document.querySelector("#studyTotal"),careerTotalEl=document.querySelector("#careerTotal"),contentCountEl=document.querySelector("#contentCount"),reviewCountEl=document.querySelector("#reviewCount");
  if(studyTotalEl)studyTotalEl.textContent=`${studyMinutes} min`;
  if(careerTotalEl)careerTotalEl.textContent=String(careerCount);
  if(contentCountEl)contentCountEl.textContent=String(state.content.length);
  if(reviewCountEl)reviewCountEl.textContent=String(reviewCount);
  document.querySelector("#growthStudyTotal").textContent=`${studyMinutes} min this week`;
  document.querySelector("#growthCareerTotal").textContent=`${careerCount} action${careerCount===1?"":"s"} this week`;
  document.querySelector("#growthContentCount").textContent=state.content.length?`${state.content.length} idea${state.content.length===1?"":"s"} captured`:"Your ideas";
  document.querySelector("#contentList").innerHTML=state.content.slice(0,6).map(c=>`<div class="content-item"><span class="content-status">${esc(c.status||"Idea")}</span><span>${esc(c.text)}</span></div>`).join("")||`<p class="empty-state">Your saved content ideas will appear here.</p>`;
  document.querySelector("#reviewHistory").innerHTML=state.reviews.slice(0,5).map(item=>{const title=item.kind==="daily"?"Evening review":"Weekly review",answer=Object.values(item.answers||{}).find(value=>String(value).trim());return `<div class="content-item"><span class="content-status">${title}</span><span>${esc(item.date||"")}${answer?` · ${esc(answer)}`:""}</span></div>`}).join("")||`<p class="empty-state">Your saved reflections will appear here.</p>`;
}
function openEntry(title,fields,onSave){const dialog=document.querySelector("#entryDialog"),holder=document.querySelector("#dialogFields");document.querySelector("#dialogTitle").textContent=title;holder.innerHTML=fields.map(f=>`<label class="field-label">${esc(f.label)}${f.type==="select"?`<select name="${f.name}">${f.options.map(o=>`<option>${esc(o)}</option>`).join("")}</select>`:f.type==="textarea"?`<textarea name="${f.name}" rows="3" placeholder="${esc(f.placeholder||"")}" ${f.required===false?"":"required"}></textarea>`:`<input name="${f.name}" type="${f.type||"text"}" placeholder="${esc(f.placeholder||"")}" ${f.required===false?"":"required"} ${f.max?`max="${f.max}"`:""}>`}</label>`).join("");dialog.showModal();document.querySelector("#entryForm").onsubmit=e=>{if(e.submitter?.value!=="save")return;e.preventDefault();const values=Object.fromEntries(new FormData(e.currentTarget));if(onSave(values))dialog.close()}}
function addTask(prefill=""){openEntry("Add to today",[{name:"text",label:"What do you need to do?",placeholder:"A clear, small next step"},{name:"time",label:"Time (optional)",type:"time",required:false},{name:"remind",label:"Reminder",type:"select",options:["No reminder","App reminder"]}],v=>{state.tasks.unshift({id:makeId(),text:v.text.trim(),time:v.time,date:todayKey(),done:false,remind:v.remind!=="No reminder"});save();toast(v.remind==="No reminder"?"Added to today.":"Added. Daylight checks reminders while it is open.");return true});if(prefill)setTimeout(()=>{const input=document.querySelector('#dialogFields [name="text"]');if(input)input.value=prefill},0)}
function addPriority(){if(state.priorities.filter(p=>p.date===todayKey()).length>=3){toast("Keep your focus to three priorities.");return}openEntry("Choose a priority",[{name:"text",label:"What matters most today?",placeholder:"One meaningful outcome"}],v=>{state.priorities.push({id:makeId(),text:v.text.trim(),date:todayKey()});save();return true})}
function capture(text){if(text.trim())addTask(text.trim())}
document.querySelector("#captureForm").addEventListener("submit",e=>{e.preventDefault();const input=document.querySelector("#captureInput");capture(input.value);input.value=""});
document.querySelectorAll("#addTaskBtn,#todayAddTaskBtn").forEach(button=>button.onclick=()=>addTask());
document.querySelectorAll("#addPriorityBtn,#todayAddPriorityBtn").forEach(button=>button.onclick=()=>addPriority());
document.querySelector("#addHabitBtn").onclick=()=>openEntry("Add a habit",[{name:"name",label:"A small habit",placeholder:"e.g. Read for 10 minutes"}],v=>{state.habits.push({id:makeId(),name:v.name.trim(),done:false,date:todayKey()});save();return true});
function logStudy(){openEntry("Log MBA study",[{name:"topic",label:"What did you study?",placeholder:"Topic or course"},{name:"minutes",label:"Minutes",type:"number",max:1440}],v=>{state.study.unshift({id:makeId(),topic:v.topic.trim(),minutes:Number(v.minutes),week:mondayKey()});save();toast("Study session logged.");return true})}
function addCareer(){openEntry("Career next step",[{name:"text",label:"What action did you take?",placeholder:"e.g. Practised an interview answer"}],v=>{state.career.unshift({id:makeId(),text:v.text.trim(),week:mondayKey()});save();toast("Career action logged.");return true})}
function addContent(){openEntry("Capture a content idea",[{name:"text",label:"Your idea",type:"textarea",placeholder:"Hook, topic, or story"},{name:"status",label:"Stage",type:"select",options:["Idea","Drafting","Ready to publish"]}],v=>{state.content.unshift({id:makeId(),text:v.text.trim(),status:v.status});save();toast("Idea saved.");return true})}
  document.querySelectorAll("#logStudyBtn,#todayLogStudyBtn").forEach(button=>button.onclick=logStudy);
document.querySelectorAll("#addCareerBtn,#todayAddCareerBtn").forEach(button=>button.onclick=addCareer);
document.querySelectorAll("#addContentBtn,#todayAddContentBtn").forEach(button=>button.onclick=addContent);
function review(kind){const daily=kind==="daily",questions=daily?["What went well today?","What felt difficult or unfinished?","What is one kind next step for tomorrow?"]:["What are you proud of this week?","What did you learn about your energy or habits?","What are next week’s three priorities?"];const dialog=document.querySelector("#reviewDialog");document.querySelector("#reviewEyebrow").textContent=daily?"END OF DAY":"WEEKLY RESET";document.querySelector("#reviewTitle").textContent=daily?"Close today gently.":"Make room for next week.";document.querySelector("#reviewPrompts").innerHTML=questions.map((q,i)=>`<label class="field-label">${q}<textarea name="q${i}" rows="2"></textarea></label>`).join("");dialog.showModal();document.querySelector("#reviewForm").onsubmit=e=>{if(e.submitter?.value!=="save")return;e.preventDefault();state.reviews.unshift({kind,date:todayKey(),answers:Object.fromEntries(new FormData(e.currentTarget))});persistState();dialog.close();toast("Your reflection is saved on this device.")}}
document.querySelector("#eveningReviewBtn").onclick=()=>review("daily");document.querySelector("#weeklyReviewBtn").onclick=()=>review("weekly");
const SpeechRecognition=window.SpeechRecognition||window.webkitSpeechRecognition,voiceBtn=document.querySelector("#voiceBtn"),voiceStatus=document.querySelector("#voiceStatus");if(!SpeechRecognition){voiceBtn.disabled=true;voiceStatus.textContent="Voice input is unavailable here. Type instead."}else{voiceBtn.onclick=()=>{const recognition=new SpeechRecognition();recognition.lang=navigator.language||"en-IN";recognition.interimResults=false;recognition.maxAlternatives=1;voiceStatus.textContent="Listening…";voiceBtn.classList.add("recording");recognition.onresult=e=>{const phrase=e.results[0][0].transcript;document.querySelector("#captureInput").value=phrase;voiceStatus.textContent="Review your words, then tap add.";document.querySelector("#captureInput").focus()};recognition.onerror=e=>{voiceStatus.textContent=e.error==="not-allowed"?"Microphone permission denied. Type instead.":"Voice capture paused. Try again or type."};recognition.onend=()=>voiceBtn.classList.remove("recording");try{recognition.start()}catch{voiceStatus.textContent="Voice capture could not start. Try again.";voiceBtn.classList.remove("recording")}}}
function setView(id){const view=document.getElementById(id);if(!view)return;document.querySelectorAll(".dashboard-view").forEach(section=>section.classList.toggle("active",section===view));document.body.dataset.view=id.replace("Section","").toLowerCase();document.querySelectorAll(".nav-item").forEach(button=>{const active=button.dataset.target===id;button.classList.toggle("active",active);if(active)button.setAttribute("aria-current","page");else button.removeAttribute("aria-current")});window.scrollTo({top:0,behavior:"smooth"})}
document.querySelectorAll(".nav-item").forEach(button=>button.onclick=()=>setView(button.dataset.target));
document.querySelector("#todayReviewBtn").onclick=()=>setView("reviewSection");
document.querySelector("#settingsBtn").onclick=()=>document.querySelector("#dataBtn").click();
document.querySelector("#dataBtn").onclick=()=>{const choice=prompt("Type EXPORT to download a backup, or CLEAR to erase all Daylight data.");if(choice?.toUpperCase()==="EXPORT"){const blob=new Blob([JSON.stringify(state,null,2)],{type:"application/json"}),link=document.createElement("a");link.href=URL.createObjectURL(blob);link.download=`daylight-backup-${todayKey()}.json`;link.click();URL.revokeObjectURL(link.href)}else if(choice?.toUpperCase()==="CLEAR"&&confirm("Erase all tasks, habits, notes, and reviews from this device?")){localStorage.removeItem(STORE_KEY);state=starter();save();toast("Your Daylight data was cleared.")}};
document.querySelector("#installBtn").onclick=async()=>{if(!installPrompt)return;installPrompt.prompt();await installPrompt.userChoice;installPrompt=null;document.querySelector("#installBtn").hidden=true};window.addEventListener("beforeinstallprompt",event=>{event.preventDefault();installPrompt=event;document.querySelector("#installBtn").hidden=false});
function checkReminders(){if(document.visibilityState!=="visible")return;const now=new Date(),time=now.toTimeString().slice(0,5),due=state.tasks.filter(task=>task.remind&&!task.done&&task.date===todayKey()&&task.time&&task.time<=time);if(!due.length)return;due.forEach(task=>task.remind=false);persistState();if("Notification"in window&&Notification.permission==="granted")due.forEach(task=>new Notification("Daylight reminder",{body:task.text,icon:"icon.svg"}));else toast(`Reminder: ${due[0].text}`)}
window.addEventListener("storage",event=>{if(event.key!==STORE_KEY||!event.newValue)return;try{const incoming=JSON.parse(event.newValue);if(incoming&&typeof incoming==="object"){state={...starter(),...incoming};render();window.dispatchEvent(new Event("daylight:local-state-changed"))}}catch{}});
window.addEventListener("daylight:state-updated",event=>{const incoming=event.detail;if(incoming&&typeof incoming==="object"&&!Array.isArray(incoming)){state={...starter(),...incoming};render()}});
const now=new Date(),hour=now.getHours();document.querySelector("#greetingTitle").textContent=hour<12?"Good morning":hour<17?"Good afternoon":"Good evening";document.querySelector("#todayDate").textContent=new Intl.DateTimeFormat(undefined,{weekday:"short",month:"short",day:"numeric"}).format(now);render();checkReminders();setInterval(checkReminders,60000);
