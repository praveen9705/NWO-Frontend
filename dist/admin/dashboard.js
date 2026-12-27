const details=byId('details'),content=byId('content')
const lists={
 1:['Ottoman Empire · NWO Apex','NWO || MAHAKAAL · NWO Strikers','NWO | SHADOW FIGHTERS · NWO Dominators'],
 2:['Elite Gamerz','Warlords','Sentinels','Apex','Predators','Quantum','Strikers','Rising Stars','Dominators','Sarpanch Saab','Warriors']
}
function previewCard(button){
 const id=Number(button.dataset.card)
 byId('topic').textContent=button.previousElementSibling.firstChild.textContent||button.previousElementSibling.textContent
 content.replaceChildren()
 if(lists[id]){
  const ul=document.createElement('ul')
  for(const text of lists[id]){
   const li=document.createElement('li')
   li.textContent=text
   ul.append(li)
  }
  content.append(ul)
 }else if(id===3){
  const input=document.createElement('textarea'),preview=document.createElement('output')
  input.rows=3
  input.maxLength=500
  input.placeholder='Write an event alert'
  input.setAttribute('aria-label',input.placeholder)
  input.oninput=()=>preview.textContent=input.value
  input.oninput()
  content.append('Local preview only. Nothing is published or sent.',input,preview)
 }else{
  content.textContent=id===5?'No archived records in this demo.':id===4?'No pending kick requests.':'No pending promotion requests.'
 }
 details.showModal()
}
document.querySelectorAll('#overview article:not(#websiteCard) button:not([data-card="1"])').forEach(button=>button.onclick=()=>previewCard(button))
const editor=byId('editor'),overview=byId('overview'),websiteCard=byId('websiteCard')
function websiteScreen(open){
 overview.hidden=open
 editor.hidden=!open
 document.title=(open?'Edit Website':'Admin Dashboard')+' · New World Order'
 window.scrollTo(0,0)
 if(open)editor.querySelector('h2').focus()
 else websiteCard.querySelector('button').focus()
}
websiteCard.onclick=()=>websiteScreen(true)
byId('backDashboard').onclick=()=>websiteScreen(false)
const specs=[
 ['Home Page',['Main heading','Subheading','Paragraph'],['NEW WORLD ORDER','HISTORY HAS BEEN WRITTEN','First Alliance Ever to Win ABR in Their Debut Battle Royale']],
 ['Achievements',['Section heading','First card','Middle card · ABR','Third card','Tagline','Highlighted text'],['Achievements','8x YC','9 | 12 | 14 | 16','YC-37 | EYC-4','More Than an Alliance.','A Family of Champions']],
 ['Alliances',['Section heading'],['Alliances']],
 ['About Us',['Section heading','Subheading','Names (one per line)'],['About Us','Management & Founder','Dematrix\nSK\nRoyal Rajasthan\nSairaj\nCallisto\nGJ\nMighty Demons']]
]
const workspace=document.createElement('form')
workspace.id='workspace'
workspace.hidden=true
panel.append(workspace)
const buttons=[...editor.querySelectorAll('[data-edit]')]
const bar=panel.querySelector('header')
const create=(tag,text)=>{const el=document.createElement(tag);if(text)el.textContent=text;return el}
function control(text,fn,cls=''){
 const b=create('button',text);b.type='button';b.className=cls;b.onclick=fn;return b
}
function leave(){
 workspace.hidden=true;bar.hidden=false;editor.hidden=false
 workspace.replaceChildren();window.scrollTo(0,0)
 document.title='Edit Website · New World Order'
}
byId('logout').addEventListener('click',()=>{workspace.hidden=true;bar.hidden=false;workspace.replaceChildren()})
function openForm(i){
 const [title,labels,defaults]=specs[i],key='nwo.editor.'+i
 let saved
 try{saved=JSON.parse(localStorage.getItem(key))}catch{}
 const values=saved?.values||defaults
 const teams=saved?.teams||lists[2].map((name,j)=>({name:'NWO '+name.toUpperCase(),src:'alliances/'+(j+1)+'.webp'}))
 const back=()=>{leave();buttons[i].focus()}
 const heading=create('h2',title)
 workspace.replaceChildren(control('← Website',back,'back'),heading)
 bar.hidden=editor.hidden=true;workspace.hidden=false
 document.title=title+' editor · New World Order'
 const message=create('div');message.setAttribute('role','status')
 const preview=create('a','View preview ↗')
 preview.href='../?preview=demo#'+['home','achievements','alliances','about'][i]
 preview.target='_blank';preview.rel='noopener';preview.hidden=!saved
 const fields=labels.map((text,j)=>{
  const label=create('label',text),el=create(j===2&&(i===0||i===3)?'textarea':'input')
  el.required=true;el.value=values[j];el.maxLength=el.tagName==='TEXTAREA'?1200:100
  if(el.tagName==='TEXTAREA')el.rows=i===3?7:4
  el.oninput=()=>el.setCustomValidity('')
  label.append(el);workspace.append(label);return el
 })
 function dirty(){message.textContent='Unsaved changes';preview.hidden=true}
 workspace.oninput=dirty
 if(i===1)workspace.append(create('small','Each card includes the Champions label. The news ticker stays separate.'))
 if(i===2){
  const head=create('div'),rows=create('div')
  head.className='teamHead';head.append(create('strong','Alliances'),control('+ Add',()=>editTeam(-1)))
  workspace.append(head,rows)
  function editTeam(index){
   const original=teams[index]||{name:'',src:'logo.png'}
   const name=create('input'),file=create('input'),image=create('img'),error=create('p')
   name.value=original.name;name.maxLength=60;name.placeholder='Alliance name';name.setAttribute('aria-label','Alliance name')
   file.type='file';file.accept='image/png,image/jpeg,image/webp'
   let src=original.src
   image.src=src.startsWith('data:')?src:'../'+src
   image.width=72;image.height=72;image.alt='Logo preview'
   const save=control('Apply',()=>{
    const value=name.value.trim()
    if(!value||teams.some((t,j)=>j!==index&&t.name.toLowerCase()===value.toLowerCase())){error.textContent='Enter a unique alliance name.';return}
    teams[index<0?teams.length:index]={name:value,src,uid:original.uid|| (index<0?crypto.randomUUID():original.src.startsWith("alliances/")?original.src:original.name)}
    render();dirty();details.close()
   })
   file.onchange=()=>{
    const f=file.files[0];if(!f)return
    save.disabled=true
    if(!/^image\/(png|jpeg|webp)$/.test(f.type)||f.size>1500000){error.textContent='Choose a PNG, JPG or WebP under 1.5 MB.';return}
    const reader=new FileReader()
    reader.onload=()=>{src=image.src=reader.result;error.textContent='';save.disabled=false}
    reader.onerror=()=>error.textContent='Unable to read image.'
    reader.readAsDataURL(f)
   }
   byId('topic').textContent=index<0?'Add alliance':'Edit alliance'
   content.replaceChildren(image,name,create('p','Choose a logo or keep the current one.'),file,error,save)
   details.showModal();name.focus()
  }
  function render(){
   rows.replaceChildren()
   teams.forEach((team,j)=>{
    const row=create('div'),img=create('img'),group=create('div')
    row.className='teamRow';img.src=team.src.startsWith('data:')?team.src:'../'+team.src;img.alt=''
    group.append(control('Edit',()=>editTeam(j),'modify'),control('Delete',()=>{
     if(confirm('Remove '+team.name+' from this draft?')){teams.splice(j,1);render();dirty()}
    },'remove'))
    for(const d of [-1,1]){
     const b=control(d<0?'↑':'↓',()=>{
      const item=teams.splice(j,1)[0];teams.splice(j+d,0,item);render();dirty()
     })
     b.disabled=!teams[j+d];b.setAttribute('aria-label','Move '+team.name+(d<0?' up':' down'));group.append(b)
    }
    row.append(img,create('span',team.name),group);rows.append(row)
   })
  }
  render()
 }
 const actions=create('div');actions.className='actions'
 const publish=create('button','Save & publish');publish.type='submit'
 actions.append(control('Cancel',back,'cancel'),publish)
 workspace.append(create('p','Demo mode · Publishes to this browser’s preview only.'),message,preview,actions)
 workspace.onsubmit=e=>{
  e.preventDefault()
  for(const el of fields)if(!el.value.trim()){el.setCustomValidity('Enter text here.');el.reportValidity();return}
  if(i===2&&!teams.length){message.textContent='Add at least one alliance.';return}
  try{
   localStorage.setItem(key,JSON.stringify({values:fields.map(el=>el.value.trim()),teams:i===2?teams:undefined}))
   message.textContent='Saved to this browser’s preview.';preview.hidden=false
  }catch{message.textContent='Could not save. Check browser storage or use smaller logos.'}
 }
 window.scrollTo(0,0);heading.tabIndex=-1;heading.focus()
}
buttons.forEach((b,i)=>b.parentElement.onclick=()=>openForm(i))

const leaderPage=byId('leaderPage'),leaderGrid=byId('leaderGrid')
const manage=document.querySelector('[data-card="1"]')
const defaultLeaders={'alliances/4.webp':'Ottoman Empire','alliances/7.webp':'NWO || MAHAKAAL','alliances/9.webp':'NWO | SHADOW FIGHTERS'}
function roster(){
 let teams
 try{teams=JSON.parse(localStorage.getItem('nwo.editor.2'))?.teams}catch{}
 return teams||lists[2].map((name,i)=>({name:'NWO '+name.toUpperCase(),src:'alliances/'+(i+1)+'.webp'}))
}
function renderLeaders(){
 leaderGrid.replaceChildren()
 for(const team of roster()){
  const uid=team.uid||(team.src.startsWith('alliances/')?team.src:team.name)
  const storageKey='nwo.demo.leader.'+uid
  let leader=defaultLeaders[uid]||''
  try{leader=localStorage.getItem(storageKey)??leader}catch{}
  const card=create('article'),title=create('h3'),logo=create('img'),name=create('span',team.name),line=create('p',leader||'No leader assigned')
  logo.src=team.src.startsWith('data:image/')?team.src:'../'+team.src
  logo.alt=''
  title.append(logo,name)
  function editAssignment(){
   byId('topic').textContent=team.name
   const input=create('input'),label=create('label','Leader name'),feedback=create('p')
   input.id='leaderName';input.value=leader;input.maxLength=65;input.placeholder='Enter leader name'
   label.htmlFor=input.id
   feedback.setAttribute('role','status')
   function save(value){
    try{localStorage.setItem(storageKey,value)}catch{feedback.textContent='Unable to save in this browser.';return}
    if(leader!==value){accounts.delete(uid);inboxes.delete(uid)};leader=value;line.textContent=value||'No leader assigned';details.close();leaderTools(uid,team.name,leader,editAssignment,false)
   }
   const apply=control('Save',()=>{
    if(!input.value.trim()){feedback.textContent='Enter a leader name.';input.focus();return}
    save(input.value.trim())
   })
   input.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();apply.click()}}
   content.replaceChildren(create('p','Demo assignments are saved in this browser only.'),label,input,feedback,apply)
   if(leader)content.append(control('Unassign',()=>save(''),'unassign'))
   details.showModal()
   input.focus()
  }
  const open=control('Open',()=>{
   leaderPage.hidden=true
   teamPage.hidden=false
   byId('teamTitle').textContent=team.name
   byId('teamBadge').src=logo.src
   document.title=team.name+' · Leaders'
   byId('credentials').onclick=()=>leaderTools(uid,team.name,leader,editAssignment,false)
   byId('notifyLeader').onclick=()=>leaderTools(uid,team.name,leader,editAssignment,true)
   byId('toLeaders').onclick=()=>{
    teamPage.hidden=true;leaderPage.hidden=false
    document.title='Leaders · New World Order'
    open.focus();open.scrollIntoView({block:'center'})
   }
   window.scrollTo(0,0);byId('teamTitle').focus()
  })
  open.setAttribute('aria-label','Open '+team.name)
  card.append(title,line,open);leaderGrid.append(card)
 }
}
manage.closest('article').onclick=()=>{
 renderLeaders();overview.hidden=true;leaderPage.hidden=false
 document.title='Leaders · New World Order'
 window.scrollTo(0,0);leaderPage.querySelector('h2').focus()
}
byId('returnAdmin').onclick=()=>{
 leaderPage.hidden=true;overview.hidden=false
 document.title='Admin Dashboard · New World Order'
 window.scrollTo(0,0);manage.focus()
}
byId('logout').addEventListener('click',()=>{leaderPage.hidden=true;leaderGrid.replaceChildren()})
const teamPage=byId('teamPage'),accounts=new Map(),inboxes=new Map(),drafts=new Map()
let expiryTimer
byId('logout').addEventListener('click',()=>{
 teamPage.hidden=true;accounts.clear();inboxes.clear();drafts.clear();content.replaceChildren()
 clearTimeout(expiryTimer)
})
function leaderTools(uid,name,leader,assign,notify){
 clearTimeout(expiryTimer)
 const refresh=()=>leaderTools(uid,name,leader,assign,notify)
 const back=()=>{
  clearTimeout(expiryTimer)
  workspace.hidden=true;bar.hidden=teamPage.hidden=false
  workspace.replaceChildren();document.title=name+' · Leaders'
  byId(notify?'notifyLeader':'credentials').focus()
 }
 const title=create('h2',name),section=create('section')
 section.className='leaderTools'
 title.tabIndex=-1
 workspace.oninput=null
 workspace.onsubmit=e=>e.preventDefault()
 workspace.replaceChildren(control('← Alliance',back,'back'),title,section)
 bar.hidden=teamPage.hidden=true;workspace.hidden=false
 const heading=notify?'Send Notifications':'Leader Credentials'
 document.title=heading+' · '+name
 section.append(create('h3',heading))
 window.scrollTo(0,0);title.focus()
 function field(label,tag,options){
  const wrap=create('label',label),el=create(tag)
  if(options)for(const option of options)el.append(create('option',option))
  wrap.append(el);section.append(wrap);return el
 }
 function row(text,action,fn){
  const item=create('div');item.className='accessRow'
  item.append(create('span',text),control(action,fn));section.append(item)
 }
 function messages(target,all){
  clearTimeout(expiryTimer)
  const active=(inboxes.get(uid)||[]).filter(m=>m.until>Date.now())
  inboxes.set(uid,active)
  target.replaceChildren()
  if(!active.length)target.append(create('p','No active notifications.'))
  for(const m of active){
   const time=new Date(m.until).toLocaleString('en-IN',{timeZone:'Asia/Kolkata'})
   target.append(create('small',m.to+' · Expires '+time+' IST'),create('div',m.text))
  }
  if(active.length)expiryTimer=setTimeout(()=>messages(target,all),Math.max(1,Math.min(...active.map(m=>m.until))-Date.now()+1))
 }
 const status=create('p');status.setAttribute('role','status')
 if(notify){
  const draft=drafts.get(uid)||{to:'All players and leader',text:'',hours:'24 Hours'}
  const to=field('Send to','select',['All players and leader','Leader only'])
  section.append(create('small','Leader only targets the leader’s Short ID on both dashboards. This demo shows messages in the local leader inbox only.'))
  const text=field('Message','textarea');text.rows=5;text.maxLength=1000;text.required=true
  const hours=field('Message duration · IST','select',[1,6,12,24,48,72].map(n=>n+' Hour'+(n===1?'':'s')))
  to.value=draft.to;text.value=draft.text;hours.value=draft.hours
  workspace.oninput=()=>drafts.set(uid,{to:to.value,text:text.value,hours:hours.value})
  const list=create('div')
  section.append(control('Send notification',()=>{
   if(!text.value.trim()){status.textContent='Enter a message.';text.focus();return}
   if(to.value==='Leader only'&&!leader){status.textContent='Assign a leader first.';return}
   inboxes.get(uid).unshift({to:to.value,text:text.value.trim(),until:Date.now()+parseInt(hours.value)*3600000})
   text.value='';workspace.oninput();messages(list)
   status.textContent='Added to this demo only. No external delivery.'
  }),status,create('h3','Active notifications'),list)
  messages(list);return
 }
 const account=accounts.get(uid)
 const token=()=>crypto.randomUUID().slice(0,8).toUpperCase()
 if(leader){
  section.append(create('p',leader+' · Leader'),create('p','Generating credentials replaces the previous demo login and clears browser approval for this alliance.'),control('Generate credentials',()=>{
   if(account&&!confirm('Replace this demo login and remove browser access?'))return
   const slug=s=>s.toLowerCase().replace(/[^a-z0-9]/g,'')
   const code=token()
   accounts.set(uid,{email:(slug(leader)||'leader')+'@'+(slug(name).replace(/^nwo/,'')||'team')+'.nwo',code})
   refresh()
   section.prepend(create('p','Demo login code · '+code+' · Copy this code before leaving.'))
  }),create('br'))
 }else section.append(create('p','Promote a player to Leader first.'))
 section.append(control('Manage players',assign,'linkAction'),control('Leader login ↗',()=>{
  if(!account){status.textContent='Generate demo credentials first.';return}
  section.replaceChildren(create('h3','Leader login'),create('p',account.email+' · Demo only'))
  const code=field('Demo login code','input');code.autocomplete='off'
  const login=()=>{
   if(code.value.trim()!==account.code){status.textContent='Invalid demo code.';return}
   account.browser ||= token()
   const list=create('div')
   section.replaceChildren(create('h3','Leader inbox'),create('p',leader),list,control('Sign out',refresh))
   messages(list)
  }
  status.textContent=''
  section.append(control('Sign in',login),control('Cancel',refresh,'linkAction'),status)
  workspace.onsubmit=e=>{e.preventDefault();login()};code.focus()
 },'linkAction'),status,create('h3','Approved browsers'))
 if(account?.browser)row(account.email+'\n'+account.browser,'Remove access',()=>{delete account.browser;refresh()})
 else section.append(create('p','No approved browsers.'))
 section.append(create('h3','Leader accounts'))
 if(account)row(name+'\n'+account.email,'Revoke',()=>{if(confirm('Revoke this demo account?')){accounts.delete(uid);refresh()}})
 else section.append(create('p','No leader accounts yet.'))
 section.append(create('small','Demo accounts and notifications reset on refresh or admin sign out.'))
}
