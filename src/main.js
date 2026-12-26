import { createClient } from '@supabase/supabase-js';
import './style.css';

// Set these two values in your Vercel project environment variables.
const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY;
const configured = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);
const supabase = configured ? createClient(SUPABASE_URL, SUPABASE_ANON_KEY) : null;

const START = '2026-12-26';
const END = '2027-12-31';
const startDate = new Date(`${START}T00:00:00`);
const endDate = new Date(`${END}T00:00:00`);
const DAY = 86400000;
const DAYS = Math.round((endDate-startDate)/DAY)+1;
const TARGET = DAYS*(DAYS+1)/2;
const $ = id => document.getElementById(id);
const money = n => '₹'+Number(n).toLocaleString('en-IN');
const iso = d => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const dateAt = i => new Date(startDate.getTime()+i*DAY);
const pretty = d => d.toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric'});
let user=null, payments={}, month=new Date(startDate.getFullYear(),startDate.getMonth(),1), channel=null;
let filter='all', sort='old', query='';

function shell(){
  $('app').innerHTML = `
    <main class="wrap">
      <header><div class="brand">₹1 A DAY <span style="color:#d8a94b">●</span></div><div class="top-actions"><span id="userEmail" class="user-email"></span><span class="tag" id="syncTag">CLOUD SYNC</span><button class="secondary" id="signOut" hidden>Sign out</button></div></header>
      <section id="authArea"></section>
      <section id="dashboard" hidden>
        <h1>Small steps.<br>Big savings.</h1>
        <p class="intro">Save ₹1 on Day 1, ₹2 on Day 2, and increase by ₹1 each day through 31 December 2027. Pay for any scheduled day whenever you want. Your entries sync to your account across devices.</p>
        <div class="grid">
          <div class="card"><div class="metric-label">TOTAL TARGET</div><div class="metric">${money(TARGET)}</div><div class="sub">${DAYS} days in challenge</div></div>
          <div class="card"><div class="metric-label">SAVED SO FAR</div><div class="metric" id="saved">₹0</div><div class="sub" id="paidDays">0 days paid</div></div>
          <div class="card"><div class="metric-label">REMAINING</div><div class="metric" id="remaining">${money(TARGET)}</div><div class="sub">Amount still to save</div></div>
          <div class="card"><div class="metric-label">COMPLETION</div><div class="metric" id="percent">0%</div><div class="sub">Based on amount saved</div></div>
        </div>
        <div class="card"><div class="progress-head"><span>Challenge progress</span><span id="progressText">0% complete</span></div><div class="track"><div class="fill" id="progressFill"></div></div></div>
        <div class="card calendar-card">
          <div class="cal-head"><div><div class="title">Savings calendar</div><div class="muted" style="font-size:12px">Saved dates are crossed out in green.</div></div><div class="cal-nav"><button id="prevMonth">‹</button><div class="cal-month" id="calMonth"></div><button id="nextMonth">›</button></div></div>
          <div class="cal-grid" id="calendar"></div><div class="legend">Tap any date in the challenge to mark it paid or undo it.</div>
        </div>
        <div class="toolbar">
          <input id="search" type="search" placeholder="Search date or day number…">
          <select id="filter"><option value="all">All days</option><option value="unpaid">Unpaid only</option><option value="paid">Paid only</option></select>
          <select id="sort"><option value="old">Oldest first</option><option value="new">Newest first</option><option value="amount">Highest amount</option></select>
          <div class="tools"><button class="secondary" id="export">Export CSV</button><button class="secondary" id="importBtn">Import old backup</button><input id="importFile" type="file" accept=".json,application/json" hidden></div>
        </div>
        <div class="title">Daily checklist</div><div class="muted" style="font-size:12px">Record the actual date you made each payment.</div>
        <div id="days" class="days"></div>
        <footer>Challenge: 26 Dec 2026 – 31 Dec 2027 · Your payment records are stored in your Supabase account and sync when you sign in on another device.</footer>
      </section>
    </main>
    <dialog id="payDialog"><h3 id="dialogTitle">Mark as paid</h3><p class="muted" id="dialogAmount"></p><label style="display:block;font-size:13px;font-weight:700;margin:16px 0 6px" for="paymentDate">When did you pay?</label><input class="field" type="date" id="paymentDate" style="width:100%"><div class="dialog-actions"><button class="secondary" id="cancelPay">Cancel</button><button class="btn" id="confirmPay">Save payment</button></div></dialog>
  `;
}
function authView(){
  $('authArea').innerHTML = `
    <div class="card auth">
      <h2>Welcome to your digital piggy bank</h2>
      <p class="muted" style="margin:0">Sign in to keep your savings calendar synced across all your devices.</p>
      <form id="authForm"><input class="field" id="email" type="email" placeholder="Email address" required autocomplete="email"><input class="field" id="password" type="password" placeholder="Password (at least 6 characters)" required minlength="6" autocomplete="current-password"><button class="btn" id="authSubmit">Create account</button></form>
      <div class="auth-switch"><span id="switchText">Already registered?</span> <button class="linkbtn" id="switchMode">Sign in</button></div>
      <div class="status" id="authStatus"></div>
    </div>`;
  let signup=true;
  $('switchMode').onclick=()=>{signup=!signup;$('authSubmit').textContent=signup?'Create account':'Sign in';$('switchText').textContent=signup?'Already registered?':"Don't have an account?";$('switchMode').textContent=signup?'Sign in':'Create account';$('password').autocomplete=signup?'new-password':'current-password';};
  $('authForm').onsubmit=async e=>{
    e.preventDefault();const email=$('email').value.trim(),password=$('password').value;
    setStatus('authStatus',signup?'Creating account…':'Signing in…');
    const result=signup?await supabase.auth.signUp({email,password}):await supabase.auth.signInWithPassword({email,password});
    if(result.error){setStatus('authStatus',result.error.message,true);return;}
    if(signup&&!result.data.session){setStatus('authStatus','Account created. Check your email to confirm it, then sign in.');return;}
    if(result.data.user){user=result.data.user;showDashboard();}
  };
}
function setStatus(id,msg,error=false){const el=$(id);if(el){el.textContent=msg;el.classList.toggle('error',error);}}
function showDashboard(){
  $('authArea').hidden=true;$('dashboard').hidden=false;$('signOut').hidden=false;$('userEmail').textContent=user.email||'Signed in';
  $('signOut').onclick=async()=>{await supabase.auth.signOut();user=null;payments={};if(channel)await supabase.removeChannel(channel);channel=null;showAuth();};
  $('prevMonth').onclick=()=>{month=new Date(month.getFullYear(),month.getMonth()-1,1);renderCalendar();};
  $('nextMonth').onclick=()=>{month=new Date(month.getFullYear(),month.getMonth()+1,1);renderCalendar();};
  $('search').oninput=e=>{query=e.target.value.toLowerCase();renderDays();};
  $('filter').onchange=e=>{filter=e.target.value;renderDays();};
  $('sort').onchange=e=>{sort=e.target.value;renderDays();};
  $('cancelPay').onclick=()=>$('payDialog').close();
  $('confirmPay').onclick=savePayment;
  $('export').onclick=exportCsv;
  $('importBtn').onclick=()=>$('importFile').click();
  $('importFile').onchange=importBackup;
  loadPayments();
}
function showAuth(){ $('dashboard').hidden=true;$('signOut').hidden=true;$('userEmail').textContent='';$('authArea').hidden=false;authView(); }
async function loadPayments(){
  setSync('Syncing…');
  const {data,error}=await supabase.from('daily_savings').select('challenge_day,paid_on').eq('user_id',user.id);
  if(error){setSync('Sync error');alert('Could not load your cloud savings: '+error.message);return;}
  payments={};for(const row of data)payments[row.challenge_day]={paid:true,paidOn:row.paid_on};
  setSync('Synced');render();
  if(channel)await supabase.removeChannel(channel);
  channel=supabase.channel('savings-'+user.id).on('postgres_changes',{event:'*',schema:'public',table:'daily_savings',filter:`user_id=eq.${user.id}`},payload=>{
    const row=payload.new?.user_id?payload.new:payload.old;
    if(!row?.challenge_day)return;
    if(payload.eventType==='DELETE')delete payments[row.challenge_day];
    else payments[row.challenge_day]={paid:true,paidOn:row.paid_on};
    setSync('Synced');render();
  }).subscribe(status=>{if(status==='SUBSCRIBED')setSync('Live sync');});
}
function setSync(s){const el=$('syncTag');if(el)el.textContent=s.toUpperCase();}
function render(){renderStats();renderCalendar();renderDays();}
function renderStats(){
  const saved=Object.keys(payments).reduce((s,k)=>s+Number(k),0),count=Object.keys(payments).length,pct=saved/TARGET*100;
  $('saved').textContent=money(saved);$('paidDays').textContent=`${count} of ${DAYS} days paid`;
  $('remaining').textContent=money(TARGET-saved);$('percent').textContent=pct.toFixed(1)+'%';
  $('progressText').textContent=pct.toFixed(1)+'% complete';$('progressFill').style.width=pct+'%';
}
function renderCalendar(){
  $('calMonth').textContent=month.toLocaleDateString('en-IN',{month:'long',year:'numeric'});
  const cal=$('calendar');cal.innerHTML='';
  ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].forEach(s=>{const el=document.createElement('div');el.className='weekday';el.textContent=s;cal.append(el);});
  const offset=new Date(month.getFullYear(),month.getMonth(),1).getDay(),n=new Date(month.getFullYear(),month.getMonth()+1,0).getDate();
  for(let j=0;j<offset;j++){const b=document.createElement('div');cal.append(b);}
  for(let d=1;d<=n;d++){
    const date=new Date(month.getFullYear(),month.getMonth(),d),idx=Math.round((date-startDate)/DAY),inside=idx>=0&&idx<DAYS;
    const b=document.createElement('button');b.className='cal-day';b.type='button';
    const num=document.createElement('span');num.className='num';num.textContent=d;b.append(num);
    if(inside){const day=idx+1,done=!!payments[day];if(done)b.classList.add('paid');const a=document.createElement('span');a.className='amt';a.textContent=money(day);b.append(a);b.title=`Day ${day} — ${money(day)} — ${done?'Paid':'Unpaid'}`;b.onclick=()=>done?undoPayment(day):openPayment(day);}
    else{b.disabled=true;const a=document.createElement('span');a.className='amt';a.textContent='';b.append(a);}
    cal.append(b);
  }
}
function renderDays(){
  let items=Array.from({length:DAYS},(_,i)=>({day:i+1,date:dateAt(i),record:payments[i+1]}));
  if(filter==='paid')items=items.filter(x=>x.record);if(filter==='unpaid')items=items.filter(x=>!x.record);
  if(query)items=items.filter(x=>(`day ${x.day}`).includes(query)||pretty(x.date).toLowerCase().includes(query)||iso(x.date).includes(query)||String(x.day).includes(query));
  if(sort==='new')items.reverse();if(sort==='amount')items.sort((a,b)=>b.day-a.day);
  const host=$('days');host.innerHTML='';
  if(!items.length){host.innerHTML='<div class="empty">No matching dates.</div>';return;}
  const frag=document.createDocumentFragment();
  items.forEach(x=>{
    const card=document.createElement('div');card.className='day'+(x.record?' done':'');
    const main=document.createElement('div');main.className='day-main';
    const top=document.createElement('div');top.className='daytop';
    const dn=document.createElement('span');dn.className='daynum';dn.textContent='Day '+x.day;
    const dt=document.createElement('span');dt.className='date';dt.textContent=pretty(x.date);top.append(dn,dt);
    const amount=document.createElement('div');amount.className='amount';amount.textContent=money(x.day);main.append(top,amount);
    if(x.record){const meta=document.createElement('div');meta.className='paid-meta';meta.textContent='✓ Paid on '+pretty(new Date(x.record.paidOn+'T00:00:00'));main.append(meta);}
    const btn=document.createElement('button');btn.className='btn'+(x.record?' light':'');btn.textContent=x.record?'Undo':'Mark paid';btn.onclick=()=>x.record?undoPayment(x.day):openPayment(x.day);
    card.append(main,btn);frag.append(card);
  });host.append(frag);
}
let selectedDay=null;
function openPayment(day){selectedDay=day;$('dialogTitle').textContent=`Mark Day ${day} as paid`;$('dialogAmount').textContent=`Payment amount: ${money(day)}`;$('paymentDate').value=iso(new Date());$('payDialog').showModal();}
async function savePayment(){
  const paidOn=$('paymentDate').value;if(!paidOn){alert('Select the date you made the payment.');return;}
  $('confirmPay').disabled=true;
  const {error}=await supabase.from('daily_savings').upsert({user_id:user.id,challenge_day:selectedDay,paid_on:paidOn},{onConflict:'user_id,challenge_day'});
  $('confirmPay').disabled=false;
  if(error){alert('Could not save payment: '+error.message);return;}
  payments[selectedDay]={paid:true,paidOn};$('payDialog').close();setSync('Saved to cloud');render();
}
async function undoPayment(day){
  if(!confirm(`Remove the payment record for Day ${day}?`))return;
  const {error}=await supabase.from('daily_savings').delete().eq('user_id',user.id).eq('challenge_day',day);
  if(error){alert('Could not update cloud record: '+error.message);return;}
  delete payments[day];setSync('Updated');render();
}
function exportCsv(){
  const rows=[['Day','Scheduled date','Amount INR','Status','Paid on']];
  for(let i=0;i<DAYS;i++){const r=payments[i+1];rows.push([i+1,iso(dateAt(i)),i+1,r?'Paid':'Unpaid',r?.paidOn||'']);}
  const csv=rows.map(row=>row.map(v=>'"'+String(v).replaceAll('"','""')+'"').join(',')).join('\r\n');
  download('rupee-savings-cloud-export.csv',csv,'text/csv;charset=utf-8');
}
function download(name,content,type){const blob=new Blob([content],{type}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;a.click();URL.revokeObjectURL(url);}
async function importBackup(e){
  const file=e.target.files?.[0];if(!file)return;
  try{
    const data=JSON.parse(await file.text());if(data.app!=='Rupee Daily Savings Tracker'||!data.records)throw new Error('Invalid backup');
    const entries=Object.entries(data.records).filter(([k,v])=>Number.isInteger(Number(k))&&Number(k)>=1&&Number(k)<=DAYS&&v?.paid===true&&/^\d{4}-\d{2}-\d{2}$/.test(v.paidOn||''));
    if(!confirm(`Import ${entries.length} paid days into your cloud account? Existing matching days will be updated.`))return;
    for(const [k,v] of entries){
      const {error}=await supabase.from('daily_savings').upsert({user_id:user.id,challenge_day:Number(k),paid_on:v.paidOn},{onConflict:'user_id,challenge_day'});
      if(error)throw error;
      payments[Number(k)]={paid:true,paidOn:v.paidOn};
    }
    render();alert('Backup imported into your cloud account.');
  }catch(err){alert('Could not import backup: '+err.message);}
  finally{e.target.value='';}
}

shell();
if(!configured){
  $('authArea').innerHTML=`<div class="card auth"><h2>One-time cloud setup needed</h2><p class="muted">This website package is ready, but it needs your Supabase project URL and public anon key before sign-in and cloud sync can work.</p><p class="muted">Follow SETUP.md in the downloaded project. Do not paste a service-role key into this website.</p></div>`;
}else{
  authView();
  supabase.auth.getSession().then(({data})=>{if(data.session){user=data.session.user;showDashboard();}});
  supabase.auth.onAuthStateChange((_event,session)=>{if(session&&!user){user=session.user;showDashboard();}});
}
