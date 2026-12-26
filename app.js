"use strict";
const $ = s => document.querySelector(s);
const app = $('#app'), modal = $('#modal'), content = $('#modal-content');
const colors = ['#F4A7BB','#A7C7E7','#CDB4DB','#A2E8DD','#FFDAC1','#E1CEF5'];
const weekdays = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
const priorities = ['Low','Medium','High'];
const key = 'meowplan-portfolio-demo-v1';
const id = () => globalThis.crypto?.randomUUID?.() || Date.now().toString(36)+Math.random().toString(36).slice(2);
const esc = v => String(v ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const localDate = d => [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
const dateFrom = s => new Date(s+'T12:00:00');
const addDays = (d,n) => { const x=new Date(d);x.setDate(x.getDate()+n);return x; };
const today = () => localDate(new Date());
const formatDate = (d,opts={month:'short',day:'numeric',year:'numeric'}) => new Intl.DateTimeFormat('en-US',opts).format(d);
const shortDue = t => t.due ? formatDate(new Date(t.due),{month:'short',day:'numeric',hour:'numeric',minute:'2-digit'}) : 'No due date';
const overdue = t => !t.done && t.due && new Date(t.due).getTime()<Date.now();
const dayOf = d => weekdays[dateFrom(d).getDay()];
const classOnDate = (c,d) => c.repeat ? c.day===dayOf(d) : c.date===d;
const nextDayDate = day => localDate(addDays(new Date(),(weekdays.indexOf(day)-new Date().getDay()+7)%7));
const subjectsById = sid => state.subjects.find(x=>x.id===sid);
const subjectName = sid => subjectsById(sid)?.name || 'No subject';
const subjectColor = sid => colors.includes(subjectsById(sid)?.color) ? subjectsById(sid).color : colors[0];
const nextId = () => id();
function seed(){
 const now = new Date();
 const dt = (offset,time) => localDate(addDays(now,offset))+'T'+time;
 return {logged:true,name:'Student',subjects:[
  {id:'s1',name:'Mobile Application',teacher:'',color:colors[0]},
  {id:'s2',name:'Database Systems',teacher:'',color:colors[1]},
  {id:'s3',name:'Web Technology',teacher:'',color:colors[2]}
 ],tasks:[
  {id:'t1',title:'Finish UI assignment',subject:'s1',description:'Complete the Jetpack Compose screen and review the layout.',due:dt(0,'23:30'),priority:'High',reminder:1,done:false},
  {id:'t2',title:'Review SQL exercises',subject:'s2',description:'Practice database queries and normalization.',due:dt(1,'18:00'),priority:'Medium',reminder:1,done:false},
  {id:'t3',title:'Submit lab report',subject:'s3',description:'Review the report before submitting.',due:dt(-1,'17:00'),priority:'High',reminder:1,done:false},
  {id:'t4',title:'Read class notes',subject:'s1',description:'Review the previous lecture.',due:dt(-2,'17:00'),priority:'Low',reminder:0,done:true},
  {id:'t5',title:'Plan next week',subject:'s3',description:'Prepare the study schedule.',due:dt(3,'20:00'),priority:'Low',reminder:0,done:false}
 ],classes:[
  {id:'c1',subject:'s1',day:dayOf(today()),start:'09:00',end:'12:00',room:'4-301',repeat:true},
  {id:'c2',subject:'s2',day:dayOf(localDate(addDays(now,1))),start:'13:00',end:'15:00',room:'3-205',repeat:true},
  {id:'c3',subject:'s3',day:dayOf(localDate(addDays(now,3))),start:'10:00',end:'12:00',room:'Lab 2',repeat:true}
 ],prefs:{task:true,classes:true,summary:true}};
}
let state;
try{state=JSON.parse(localStorage.getItem(key))||seed();if(!Array.isArray(state.tasks)||!Array.isArray(state.classes)||!Array.isArray(state.subjects))state=seed()}catch{state=seed()}
let screen='home', status='All', priority='All', query='', dayFilter='All', selectedDate=today(), month=dateFrom(today()), toastTimer;
let priorScreen='home';
function save(){try{localStorage.setItem(key,JSON.stringify(state))}catch{}}
function notify(msg){clearTimeout(toastTimer);const el=$('#toast');el.textContent=msg;el.classList.add('visible');toastTimer=setTimeout(()=>el.classList.remove('visible'),2600)}
const icons={home:'🏠',calendar:'📅',tasks:'📝',classes:'📚'};
const actions=(name,label,cls='')=>'<button type="button" class="'+cls+'" data-action="'+name+'">'+label+'</button>';
const goButton=(page,label,cls='')=>'<button type="button" class="'+cls+'" data-go="'+page+'">'+label+'</button>';
const empty=(title,sub='')=>'<div class="empty"><strong>'+esc(title)+'</strong>'+esc(sub)+'</div>';
function go(to,opts={}){
 if(!state.logged && to!=='signin'){to='signin'}
 if(to==='tasks' && screen!=='tasks'){status=opts.status||'All';priority='All';query=''}
 if(to==='classes'&&screen!=='classes')dayFilter='All';
 priorScreen=screen;screen=to;render();window.scrollTo({top:0,behavior:'auto'});
}
function shell(body){
 const nav=Object.entries(icons).map(([s,i])=>'<button type="button" data-go="'+s+'"'+(screen===s?' aria-current="page"':'')+'><span class="nav-icon">'+i+'</span><span>'+s[0].toUpperCase()+s.slice(1)+'</span></button>').join('');
 return '<div class="app-shell"><header class="topbar"><button class="brand" type="button" data-go="home"><img src="iconapp.png" alt="">MeowPlan</button><div class="top-actions">'+(state.logged?'<button type="button" class="icon-button" data-go="notifications" aria-label="Notifications">🔔</button><button type="button" class="icon-button" data-go="profile" aria-label="Profile"><img src="cat_mascot.png" alt=""></button>':'')+'</div></header><main id="main">'+body+'</main></div>'+(state.logged?'<nav class="nav" aria-label="Main navigation"><div class="nav-inner">'+nav+'</div></nav>':'');
}
function heading(title,sub='',action=''){return '<div class="main-heading"><div><h1>'+esc(title)+'</h1>'+(sub?'<p class="muted">'+esc(sub)+'</p>':'')+'</div>'+action+'</div>'}
function taskCard(t){
 const ov=overdue(t);
 return '<article class="card task-card '+(t.done?'done':'')+'"><input class="task-check" type="checkbox" data-toggle="'+esc(t.id)+'" aria-label="Mark '+esc(t.title)+' complete" '+(t.done?'checked':'')+'><div class="item-main"><button type="button" class="item-link" data-detail="'+esc(t.id)+'">'+esc(t.title)+'</button><p>'+esc(subjectName(t.subject))+'</p><div class="date-line"><span>'+esc(shortDue(t))+'</span><span class="badge '+t.priority.toLowerCase()+'">'+esc(t.priority)+'</span>'+(ov?'<span class="badge overdue">OVERDUE</span>':'')+'</div></div><div class="item-actions"><button type="button" data-edit-task="'+esc(t.id)+'" aria-label="Edit '+esc(t.title)+'">Edit</button><button type="button" class="delete" data-delete-task="'+esc(t.id)+'" aria-label="Delete '+esc(t.title)+'">Delete</button></div></article>';
}
function classCard(c){return '<article class="card class-card"><div class="swatch" style="background:'+subjectColor(c.subject)+'"></div><div class="item-main"><h3>'+esc(subjectName(c.subject))+'</h3><p>'+esc(c.day)+' · '+esc(c.start)+'–'+esc(c.end)+'</p>'+(c.room?'<p>Room: '+esc(c.room)+'</p>':'')+(c.repeat?'<div class="date-line"><span class="badge low">Repeats every week</span></div>':c.date?'<div class="date-line">'+esc(formatDate(dateFrom(c.date)))+'</div>':'')+'</div><div class="item-actions"><button data-edit-class="'+esc(c.id)+'">Edit</button><button class="delete" data-delete-class="'+esc(c.id)+'">Delete</button></div></article>'}
function subjectCard(s){return '<article class="card subject-card"><div class="swatch" style="background:'+(colors.includes(s.color)?s.color:colors[0])+'"></div><div class="item-main"><h3>'+esc(s.name)+'</h3>'+(s.teacher?'<p>Teacher: '+esc(s.teacher)+'</p>':'')+'<p>'+state.tasks.filter(t=>t.subject===s.id).length+' tasks · '+state.classes.filter(c=>c.subject===s.id).length+' classes</p></div><div class="item-actions"><button data-edit-subject="'+esc(s.id)+'">Edit</button><button class="delete" data-delete-subject="'+esc(s.id)+'">Delete</button></div></article>'}
function byDue(a,b){return (a.due||'9999').localeCompare(b.due||'9999')}
function stats(){const vals=[state.tasks.filter(t=>!t.done).length,state.tasks.filter(t=>t.done).length,state.tasks.filter(overdue).length,state.classes.length];return '<div class="stats">'+['To Do','Completed','Overdue','Classes'].map((x,i)=>'<button type="button" class="stat" '+(i===3?'data-go="classes"':'data-status="'+x+'" data-stat="true"')+'><span class="stat-number">'+vals[i]+'</span>'+x+'</button>').join('')+'</div>'}
function home(){
 const pending=state.tasks.filter(t=>!t.done&&(!t.due||t.due.slice(0,10)<=today())).sort(byDue);
 const cl=state.classes.filter(c=>classOnDate(c,today())).sort((a,b)=>a.start.localeCompare(b.start));
 return heading('Hello, '+state.name+'! 🩷',formatDate(new Date(),{weekday:'long',month:'long',day:'numeric',year:'numeric'}))+
 '<div class="quick-nav">'+goButton('calendar','Calendar 📅')+goButton('tasks','Tasks 📝')+goButton('classes','Classes 📚')+'</div><section class="card overview"><h2>Today’s Overview</h2>'+stats()+'</section>'+
 '<div class="home-columns"><section><div class="section-header"><h2>Today’s Classes 📚</h2>'+actions('add-class','+ Class','btn')+'</div><div class="stack">'+(cl.length?cl.map(classCard).join(''):empty('No classes today 🐱','Add a class to your schedule.'))+'</div></section><section><div class="section-header"><h2>Pending Tasks 📝</h2>'+actions('add-task','+ Task','btn')+'</div><div class="stack">'+(pending.length?pending.map(taskCard).join(''):empty('All clear! 🐱','No pending tasks due today.'))+'</div></section></div>';
}
function tabs(values,selected,attr){return '<div class="tab-row" role="group">'+values.map(v=>'<button type="button" class="tab '+(selected===v?'active':'')+'" '+attr+'="'+esc(v)+'" aria-pressed="'+(selected===v)+'">'+esc(v)+'</button>').join('')+'</div>'}
function tasksList(){
 return heading('Tasks 📝','Manage assignments and deadlines.',actions('add-task','+ Add Task','btn'))+
 '<input class="search" type="search" id="search" aria-label="Search tasks" placeholder="Search tasks or subjects…" value="'+esc(query)+'">'+tabs(['All','To Do','Completed','Overdue'],status,'data-status')+
 '<div class="filters"><label>Priority<select id="priority">'+['All',...priorities].map(x=>'<option '+(x===priority?'selected':'')+'>'+x+'</option>').join('')+'</select></label></div><div id="task-results"></div>';
}
function updateTaskResults(){
 const box=$('#task-results');if(!box)return;
 const q=query.trim().toLowerCase();
 const filtered=state.tasks.filter(t=>(!q||(t.title+' '+subjectName(t.subject)).toLowerCase().includes(q))&&(priority==='All'||t.priority===priority)&&(status==='All'||status==='To Do'&&!t.done||status==='Completed'&&t.done||status==='Overdue'&&overdue(t))).sort(byDue);
 box.innerHTML='<p class="count">'+filtered.length+' '+(filtered.length===1?'task':'tasks')+'</p><div class="stack">'+(filtered.length?filtered.map(taskCard).join(''):empty('No tasks found 🐱','Try another filter or add a task.'))+'</div>';
}
function classesList(){const x=state.classes.filter(c=>dayFilter==='All'||c.day===dayFilter).sort((a,b)=>weekdays.indexOf(a.day)-weekdays.indexOf(b.day)||a.start.localeCompare(b.start));return heading('Class Schedule 📚','Your weekly study timetable.',actions('add-class','+ Add Class','btn'))+tabs(['All',...weekdays],dayFilter,'data-day')+'<div class="stack">'+(x.length?x.map(classCard).join(''):empty('No classes yet 🐱','Tap + Add Class to plan your schedule.'))+'</div><div class="profile-menu">'+goButton('subjects','My Subjects 🎨 <span>›</span>','profile-btn')+'</div>'}
function subjectsList(){return goButton('profile','← Back','back')+heading('My Subjects 🎨','Organize classes and tasks by subject.',actions('add-subject','+ Add Subject','btn'))+'<div class="stack">'+(state.subjects.length?state.subjects.map(subjectCard).join(''):empty('No subjects yet 🐱','Add a subject to get started.'))+'</div>'}
function calendar(){
 const y=month.getFullYear(),m=month.getMonth(),first=new Date(y,m,1).getDay(),total=new Date(y,m+1,0).getDate();
 let grid=weekdays.map(d=>'<div class="weekday">'+d.slice(0,3)+'</div>').join('')+'<div></div>'.repeat(first);
 for(let i=1;i<=total;i++){const d=localDate(new Date(y,m,i));const hasClass=state.classes.some(c=>classOnDate(c,d)),hasTask=state.tasks.some(t=>t.due?.slice(0,10)===d&&!t.done);grid+='<button type="button" data-date="'+d+'" class="cal-day '+(d===today()?'today ':'')+(d===selectedDate?'selected':'')+'" aria-label="'+esc(formatDate(dateFrom(d)))+'" aria-pressed="'+(d===selectedDate)+'">'+i+'<span class="dots">'+(hasClass?'<span class="dot"></span>':'')+(hasTask?'<span class="dot task"></span>':'')+'</span></button>'}
 const cl=state.classes.filter(c=>classOnDate(c,selectedDate)).sort((a,b)=>a.start.localeCompare(b.start));
 const ts=state.tasks.filter(t=>t.due?.slice(0,10)===selectedDate).sort(byDue);
 return heading('Calendar 📅','See your tasks and classes by date.',actions('today','Today','btn secondary'))+'<div class="card calendar"><div class="month-head"><button type="button" data-action="prev-month" aria-label="Previous month">‹</button><h2>'+esc(formatDate(month,{month:'long',year:'numeric'}))+'</h2><button type="button" data-action="next-month" aria-label="Next month">›</button></div><div class="cal-grid">'+grid+'</div><div class="calendar-legend"><span><i class="dot"></i> Class</span><span><i class="dot task"></i> Task due</span></div></div><h2>Schedule for '+esc(formatDate(dateFrom(selectedDate)))+'</h2><div class="calendar-results"><section><h3>Classes ('+dayOf(selectedDate)+')</h3><div class="stack">'+(cl.length?cl.map(classCard).join(''):empty('No classes on this date 🐱'))+'</div></section><section><h3>Tasks Due On This Date</h3><div class="stack">'+(ts.length?ts.map(taskCard).join(''):empty('No tasks due on this date 🐱'))+'</div></section></div>';
}
function profile(){return goButton('home','← Back','back')+'<div class="profile-head"><img src="cat_mascot.png" alt="MeowPlan cat mascot"><h1>'+esc(state.name)+'</h1><p class="muted">Demo student account</p>'+actions('edit-name','Edit username','text-button')+'</div><div class="card overview"><h2>My Overview</h2>'+stats()+'</div><div class="profile-menu">'+goButton('subjects','My Subjects 🎨 <span>›</span>','profile-btn')+goButton('settings','Settings ⚙️ <span>›</span>','profile-btn')+goButton('notifications','Notifications 🔔 <span>›</span>','profile-btn')+actions('logout','Sign out <span>›</span>','profile-btn')+'</div>'}
function settings(){return goButton('profile','← Back','back')+heading('Settings ⚙️')+'<div class="notice">This web demo uses local browser storage. It does not connect to Firebase or send push notifications.</div><div class="card"><h2>Notification Preferences 🔔</h2>'+[['task','Task reminders','Notify before task due date'],['classes','Class reminders','Notify before class starts'],['summary','Daily summary','Show a summary of today’s schedule']].map(([k,t,d])=>'<label class="info-row"><span><strong>'+t+'</strong><br><small>'+d+'</small></span><input type="checkbox" data-pref="'+k+'" '+(state.prefs[k]?'checked':'')+' aria-label="'+t+'"></label>').join('')+'</div><div class="card" style="margin-top:15px"><h2>About MeowPlan</h2><p class="muted">Student Planner · Browser demo of the original Kotlin / Jetpack Compose app.</p><div class="profile-menu"><a href="https://github.com/phonchaip-rgb/MeowPlan" target="_blank" rel="noopener">Original Android source code ↗</a><a href="https://youtu.be/_gdVdqztR2g" target="_blank" rel="noopener">Original app demonstration video ↗</a></div></div>'}
function notifications(){const taskNotices=state.prefs.task?state.tasks.filter(t=>!t.done&&t.due&&new Date(t.due).getTime()-Date.now()<=Number(t.reminder||0)*86400000).sort(byDue):[];const cl=state.prefs.classes?state.classes.filter(c=>classOnDate(c,today())):[];return goButton('home','← Back','back')+heading('Notifications 🔔','In-app reminder preview only.')+'<div class="stack">'+(state.prefs.summary?'<div class="card"><h3>Today’s summary</h3><p class="muted">'+state.tasks.filter(t=>!t.done).length+' tasks to do · '+state.classes.filter(c=>classOnDate(c,today())).length+' classes today</p></div>':'')+taskNotices.map(t=>'<button class="profile-btn" data-detail="'+esc(t.id)+'"><span style="text-align:left">'+esc(t.title)+'<br><small>'+esc(shortDue(t))+'</small></span><span>›</span></button>').join('')+cl.map(classCard).join('')+(!state.prefs.summary&&!taskNotices.length&&!cl.length?empty('No reminders 🐱'):'')+'</div>'}
function signin(){return '<div class="signin card"><img src="catsignin.png" alt="MeowPlan cat"><h1>🐱 MeowPlan</h1><p class="muted">Your cute little study buddy!</p><div class="notice">Try a sample account without entering an email or password.</div>'+actions('login','Continue with demo account','btn')+'<a href="https://github.com/phonchaip-rgb/MeowPlan" target="_blank" rel="noopener">Original Android app source ↗</a></div>'}
function render(){if(!state.logged)screen='signin';const screens={home,tasks:tasksList,classes:classesList,subjects:subjectsList,calendar,profile,settings,notifications,signin};app.innerHTML=shell((screens[screen]||home)());updateTaskResults()}
function subjectOptions(selected){return '<option value="">Select subject</option>'+state.subjects.map(s=>'<option value="'+esc(s.id)+'" '+(s.id===selected?'selected':'')+'>'+esc(s.name)+'</option>').join('')}
function openModal(title,html){if(modal.open)modal.close();content.innerHTML='<div class="dialog-head"><h2 id="modal-title">'+esc(title)+'</h2><button class="close" type="button" data-action="close" aria-label="Close">×</button></div>'+html;modal.showModal();}
function closeModal(){if(modal.open)modal.close()}
function formMarkup(fields,formType,btn='Save'){return '<form class="form" data-form="'+formType+'">'+fields+'<p class="form-error" role="alert"></p><div class="form-actions"><button type="button" class="btn secondary" data-action="close">Cancel</button><button class="btn" type="submit">'+btn+'</button></div></form>'}
function taskForm(t){if(!state.subjects.length){notify('Add a subject before creating a task.');go('subjects');return}
 const v=t||{id:'',title:'',subject:'',description:'',due:today()+'T18:00',priority:'Medium',reminder:0};openModal(t?'Edit Task ✏️':'Add Task 📝',formMarkup('<input type="hidden" name="id" value="'+esc(v.id)+'"><label>Task Title<input name="title" required maxlength="100" placeholder="e.g. Finish Assignment 1" value="'+esc(v.title)+'"></label><label>Subject<select name="subject" required>'+subjectOptions(v.subject)+'</select></label><label>Description<textarea name="description" maxlength="800" placeholder="Details or notes about this task…">'+esc(v.description)+'</textarea></label><label>Due Date &amp; Time<input type="datetime-local" name="due" value="'+esc(v.due)+'"></label><label>Priority Level<select name="priority">'+priorities.map(p=>'<option '+(p===v.priority?'selected':'')+'>'+p+'</option>').join('')+'</select></label><label>Reminder (days before due date)<input type="number" name="reminder" min="0" max="365" step="1" value="'+esc(v.reminder)+'" required></label>','task','Save Task'))}
function classForm(c){if(!state.subjects.length){notify('Add a subject before creating a class.');go('subjects');return}const v=c||{id:'',subject:'',day:dayOf(today()),start:'09:00',end:'12:00',room:'',repeat:true};openModal(c?'Edit Class ✏️':'Add Class 📚',formMarkup('<input type="hidden" name="id" value="'+esc(v.id)+'"><label>Subject<select name="subject" required>'+subjectOptions(v.subject)+'</select></label><label>Day of week<select name="day">'+weekdays.map(w=>'<option '+(w===v.day?'selected':'')+'>'+w+'</option>').join('')+'</select></label><div class="two"><label>Start time<input type="time" name="start" required value="'+esc(v.start)+'"></label><label>End time<input type="time" name="end" required value="'+esc(v.end)+'"></label></div><label>Room<input name="room" maxlength="50" placeholder="e.g. 4-301" value="'+esc(v.room)+'"></label><label class="check-label"><input type="checkbox" name="repeat" '+(v.repeat?'checked':'')+'> Repeat every week</label>','class','Save Class'))}
function subjectForm(s){const v=s||{id:'',name:'',teacher:'',color:colors[0]};openModal(s?'Edit Subject ✏️':'Add Subject 📚',formMarkup('<input type="hidden" name="id" value="'+esc(v.id)+'"><label>Subject Name<input name="name" required maxlength="70" placeholder="e.g. Mathematics" value="'+esc(v.name)+'"></label><label>Teacher / Instructor<input name="teacher" maxlength="70" placeholder="Optional" value="'+esc(v.teacher)+'"></label><div><label>Subject color</label><div class="color-picker">'+colors.map((c,i)=>'<label class="color-choice" style="background:'+c+'"><input name="color" type="radio" value="'+c+'" aria-label="Color '+(i+1)+'" '+(v.color===c?'checked':'')+'></label>').join('')+'</div></div>','subject','Save Subject'))}
function taskDetail(t){if(!t)return;openModal('Task Details 📝','<div class="detail"><h2>'+esc(t.title)+'</h2><p class="muted">'+esc(subjectName(t.subject))+'</p><div class="card"><div class="label">Description</div><p class="notes">'+esc(t.description||'No description')+'</p><div class="label">Due date</div><p>'+esc(t.due?formatDate(new Date(t.due),{dateStyle:'full',timeStyle:'short'}):'No due date')+'</p><div class="label">Priority</div><span class="badge '+t.priority.toLowerCase()+'">'+esc(t.priority)+'</span><div class="label">Reminder</div><p>'+esc(t.reminder)+' day(s) before due date</p><div class="label">Status</div><p>'+ (t.done?'Completed':overdue(t)?'Overdue':'To Do')+'</p></div><div class="form-actions" style="margin-top:14px"><button class="btn secondary" data-edit-task="'+esc(t.id)+'">Edit task</button><button class="btn" data-complete-task="'+esc(t.id)+'">'+(t.done?'Mark as to do':'Mark completed')+'</button></div></div>')}
let confirmAction=null;
function confirmDialog(title,copy,cb){confirmAction=cb;openModal(title,'<p>'+esc(copy)+'</p><div class="form-actions" style="margin-top:20px"><button type="button" class="btn secondary" data-action="close">Cancel</button><button type="button" class="btn danger" data-action="confirm">Confirm</button></div>')}
function deleteItem(type,x){const plural={task:'tasks',class:'classes',subject:'subjects'}[type];if(type==='subject'&&(state.tasks.some(t=>t.subject===x.id)||state.classes.some(c=>c.subject===x.id))){openModal('Cannot delete subject','<p>Remove or reassign the tasks and classes linked to this subject first.</p><div class="form-actions"><button class="btn" data-action="close">OK</button></div>');return}confirmDialog('Delete '+type+'?',type==='class'?'Delete this class from your schedule?':'Delete “'+(x.title||x.name)+'”?',()=>{state[plural]=state[plural].filter(y=>y.id!==x.id);save();render();notify('Deleted '+type)})}
function upsert(list,v){const j=list.findIndex(x=>x.id===v.id);if(j<0)list.push(v);else list[j]=v}
document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;
 if(d.go){go(d.go);return}
 if(d.status){if(d.stat){go('tasks',{status:d.status})}else{status=d.status;render()}return}
 if(d.day){dayFilter=d.day;render();return}
 if(d.date){selectedDate=d.date;render();return}
 if(d.detail){taskDetail(state.tasks.find(t=>t.id===d.detail));return}
 if(d.editTask){taskForm(state.tasks.find(t=>t.id===d.editTask));return}
 if(d.editClass){classForm(state.classes.find(c=>c.id===d.editClass));return}
 if(d.editSubject){subjectForm(state.subjects.find(s=>s.id===d.editSubject));return}
 if(d.deleteTask){const t=state.tasks.find(t=>t.id===d.deleteTask);if(t)deleteItem('task',t);return}
 if(d.deleteClass){const c=state.classes.find(c=>c.id===d.deleteClass);if(c)deleteItem('class',c);return}
 if(d.deleteSubject){const s=state.subjects.find(s=>s.id===d.deleteSubject);if(s)deleteItem('subject',s);return}
 if(d.completeTask){const t=state.tasks.find(t=>t.id===d.completeTask);if(t){t.done=!t.done;save();closeModal();render();notify(t.done?'Task completed!':'Task marked to do')}return}
 if(b.id==='reset'){confirmDialog('Reset demo?','This clears your local changes and restores sample tasks, classes and subjects.',()=>{state=seed();save();go('home');notify('Demo reset')});return}
 switch(d.action){
 case 'add-task':taskForm();break;
 case 'add-class':classForm();break;
 case 'add-subject':subjectForm();break;
 case 'close':closeModal();confirmAction=null;break;
 case 'confirm':{const cb=confirmAction;confirmAction=null;closeModal();cb?.();break}
 case 'today':selectedDate=today();month=dateFrom(today());render();break;
 case 'prev-month':case 'next-month':{const delta=d.action==='prev-month'?-1:1;month=new Date(month.getFullYear(),month.getMonth()+delta,1,12);selectedDate=localDate(month);render();break}
 case 'edit-name':openModal('Edit username',formMarkup('<label>Username<input name="name" required maxlength="35" value="'+esc(state.name)+'"></label>','name','Save'));break;
 case 'logout':confirmDialog('Sign out?','Your demo data stays in this browser.',()=>{state.logged=false;save();go('signin')});break;
 case 'login':state.logged=true;save();go('home');notify('Welcome back!');break;
 }
});
document.addEventListener('change',e=>{const el=e.target;if(el.matches('[data-toggle]')){const t=state.tasks.find(t=>t.id===el.dataset.toggle);if(t){t.done=el.checked;save();render();notify(t.done?'Task completed!':'Task marked to do')}}else if(el.id==='priority'){priority=el.value;updateTaskResults()}else if(el.matches('[data-pref]')){state.prefs[el.dataset.pref]=el.checked;save();notify('Preference saved')}});
document.addEventListener('input',e=>{if(e.target.id==='search'){query=e.target.value;updateTaskResults()}});
document.addEventListener('submit',e=>{const form=e.target.closest('[data-form]');if(!form)return;e.preventDefault();
 const data=Object.fromEntries(new FormData(form)),err=form.querySelector('.form-error'),bad=msg=>{err.textContent=msg;return false};
 if(form.dataset.form==='task'){
  if(!data.title.trim())return bad('Enter a task title.');
  if(!subjectsById(data.subject))return bad('Choose a subject.');
  const existing=state.tasks.find(t=>t.id===data.id);
  upsert(state.tasks,{id:data.id||nextId(),title:data.title.trim(),subject:data.subject,description:data.description.trim(),due:data.due,priority:data.priority,reminder:Number(data.reminder),done:existing?.done||false});save();closeModal();status='All';priority='All';query='';go('tasks');notify(existing?'Task updated':'Task added');
 }else if(form.dataset.form==='class'){
  if(!subjectsById(data.subject))return bad('Choose a subject.');
  if(data.start>=data.end)return bad('End time must be later than start time.');
  if(state.classes.some(c=>c.id!==data.id&&c.day===data.day&&data.start<c.end&&data.end>c.start))return bad('This time overlaps another class.');
  const existing=state.classes.find(c=>c.id===data.id);
  upsert(state.classes,{id:data.id||nextId(),subject:data.subject,day:data.day,start:data.start,end:data.end,room:data.room.trim(),repeat:!!data.repeat,date:data.repeat?'':(existing?.date&&existing.day===data.day?existing.date:nextDayDate(data.day))});save();closeModal();dayFilter='All';go('classes');notify(existing?'Class updated':'Class added');
 }else if(form.dataset.form==='subject'){
  const name=data.name.trim();if(!name)return bad('Enter a subject name.');
  if(state.subjects.some(s=>s.id!==data.id&&s.name.toLowerCase()===name.toLowerCase()))return bad('This subject already exists.');
  upsert(state.subjects,{id:data.id||nextId(),name,teacher:data.teacher.trim(),color:colors.includes(data.color)?data.color:colors[0]});save();closeModal();render();notify('Subject saved');
 }else if(form.dataset.form==='name'){
  if(!data.name.trim())return bad('Enter a username.');state.name=data.name.trim();save();closeModal();render();notify('Username updated');
 }
});
modal.addEventListener('click',e=>{if(e.target===modal){const r=modal.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closeModal()}});
save();render();
