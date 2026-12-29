const $ = id => document.getElementById(id);
const scope = new URLSearchParams(location.search).get("scope");
if (!["admin","leader","player"].includes(scope)) throw Error("Open from your dashboard.");
const viewer = scope === "player";
const base = "/api/" + scope + "/characters";
const labels = {name:"Name",role:"Role",archetype:"Type",style:"Hand / Style",sa:"SA",trait1:"Passive trait 1",trait2:"Passive trait 2",trait3:"Passive trait 3"};
let tiers=[];
function tierPicker(c,index=-1){
  const field=node("select");
  field.setAttribute("aria-label","Tier for "+c.name+(index<0?"":" at position "+(index+1)));
  field.add(new Option("Choose tier",""));
  field.options[0].disabled=true;
  for(const tier of tiers){
    const o=new Option(tier,tier);

    field.add(o);
  }
  field.value=picks[index]?.tier || "";
  field.disabled=busy;
  return field;
}
let catalog=[], picks=[], saved=[], current, jpeg, revision=0, busy=false;
$("back").href = "../"+scope+"/";
$("title").textContent = viewer ? "Edit Player List" : "Manage characters";
async function api(path="",data){
  const photo = data instanceof Blob;
  const response = await fetch(base+path,{cache:"no-store",credentials:"include",...(data ? {
    method:"PUT",headers:{"Content-Type":photo?"image/jpeg":"application/json"},
    body:photo?data:JSON.stringify(data)
  } : {})});
  const result = await response.json().catch(()=>null);
  if(!response.ok || !result?.success) throw Error(result?.error || "Unable to load the roster.");
  return result;
}
function node(tag,text=""){
  const el=document.createElement(tag);
  el.textContent=text;
  return el;
}
function button(text,handler){
  const el=node("button",text);
  el.type="button";
  el.onclick=handler;
  return el;
}
function avatar(c){
  const a=node("span",c.name.split(/\s+/).slice(0,2).map(s=>s[0]).join("").toUpperCase());
  a.className="avatar";
  a.setAttribute("aria-hidden","true");
  if(c.has_photo){
    const img=new Image();
    img.alt="";
    img.onerror=()=>img.remove();
    img.src=base+"/"+c.id+"/photo";
    img.loading="lazy"; a.append(img);
  }
  return a;
}
function copyControls(card,c){
  const n=picks.filter(p=>p.id===c.id).length;
  const action=button(n?"Edit selection · "+n:"Select player",()=>openCopies(c,action));
  action.setAttribute("aria-label",action.textContent+" — "+c.name);
  action.disabled=busy;
  card.append(action);
}
function openCopies(c,trigger){
  if(busy)return;
  const draft=picks.filter(p=>p.id===c.id).map(p=>p.tier);
  let amount=draft.length||1;
  const modal=node("dialog");
  modal.className="copyDialog";
  modal.setAttribute("aria-labelledby","copyName");
  const title=node("h2",c.name);title.id="copyName";
  const head=node("div");head.className="identity";
  head.append(avatar(c),title,button("Cancel",()=>modal.close()));
  const qLabel=node("label","Quantity"), q=node("select");
  qLabel.append(q);
  const fields=node("div");fields.className="copyFields";
  const apply=button("Apply",()=>{
    if(apply.disabled)return;
    const next=mergeCopies(picks,c.id,draft.slice(0,amount));
    modal.close();
    picks=next;
    if(trigger.closest("article")){
      const card=trigger.closest("article");
      trigger.remove();copyControls(card,c);
      card.classList.toggle("selected",amount>0);
      card.lastChild.focus({preventScroll:true});
    }else{
      render();return;
    }
    renderOrder();
  });
  function validate(){
    apply.disabled=!amount&&!picks.some(p=>p.id===c.id) || Array.from({length:amount},(_,i)=>draft[i]).some(t=>!tiers.includes(t));
    apply.textContent=amount?"Apply":"Remove all copies";
  }
  function draw(){
    q.replaceChildren();
    for(let i=0;i<=Math.max(10,amount+5);i++)q.add(new Option(String(i),String(i)));
    q.value=String(amount);
    fields.replaceChildren();
    for(let i=0;i<amount;i++){
      const row=node("label",(i+1)+". "+c.name);
      const field=tierPicker(c);
      field.value=draft[i]||"";
      field.setAttribute("aria-label",c.name+" copy "+(i+1)+" tier");
      field.onchange=()=>{draft[i]=field.value;validate()};
      row.append(field);fields.append(row);
    }
    validate();
  }
  q.onchange=()=>{amount=Number(q.value);draw()};
  modal.append(head,qLabel,fields,node("small","After applying, use Save Player List to save your changes."),apply);
  modal.onclose=()=>modal.remove();
  document.body.append(modal);draw();modal.showModal();q.focus();
}
function mergeCopies(list,id,values){
  const next=[];let i=0;
  for(const entry of list){
    if(entry.id!==id)next.push(entry);
    else if(i<values.length)next.push({id,tier:values[i++]});
  }
  for(;i<values.length;i++)next.push({id,tier:values[i]});
  return next;
}
function render(){
  const filtered=catalog.filter(c=>(!$("role").value || c.role===$("role").value) &&
    Object.keys(labels).some(k=>c[k].toLowerCase().includes($("search").value.trim().toLowerCase())));
  $("count").textContent=filtered.length+" of "+catalog.length;
  $("cards").replaceChildren();
  for(const c of filtered){
    const card=node("article"),top=node("div");
    top.className="identity";
    top.append(avatar(c),node("h3",c.name));
    const selected=picks.some(p=>p.id===c.id);
    card.classList.toggle("selected",selected);
    card.append(top,node("p",[c.role,c.archetype,c.style].join(" · ")),node("small","SA · "+c.sa),
      node("p",[c.trait1,c.trait2,c.trait3].join(" · ")));
    if(viewer){
      copyControls(card,c);
    } else {
      const action=button("Edit character & photo",()=>edit(c));
      action.disabled=busy;
      card.append(action);
    }
    $("cards").append(card);
  }
  if(!viewer)return;
  renderOrder();
}
function renderOrder(){
  $("empty").hidden=!!picks.length;
  $("order").replaceChildren();
  picks.forEach(({id},i)=>{
    const c=catalog.find(x=>x.id===id),li=node("li");
    const field=button(picks[i].tier||"Choose tier",()=>openCopies(c,field));
    field.disabled=busy;
    li.append(avatar(c),node("strong",c.name),field);
    for(const [label,delta,title] of [["↑",-1,"Move up"],["↓",1,"Move down"],["×",0,"Remove"]]){
      const b=button(label,()=>{
        if(!delta)picks.splice(i,1);
        else [picks[i],picks[i+delta]]=[picks[i+delta],picks[i]];
        render();
      });
      b.setAttribute("aria-label",title+" "+c.name);
      b.disabled=busy || i+delta<0 || i+delta>=picks.length;
      li.append(b);
    }
    $("order").append(li);
  });
  $("save").disabled=busy || picks.some(p=>!p.tier) || JSON.stringify(picks)===JSON.stringify(saved);
  $("quickSave").disabled=$("save").disabled;
  $("quickSave").textContent="Save Player List ("+picks.length+")";
  $("status").textContent=busy?"Saving…":picks.some(p=>!p.tier)?"Choose a tier for each copy before saving.":$("save").disabled?"":"Unsaved changes";
}
function filters(){
  const old=$("role").value;
  $("role").replaceChildren(new Option("All roles",""));
  for(const role of new Set(catalog.map(c=>c.role)))$("role").add(new Option(role,role));
  $("role").value=old;
  if($("role").selectedIndex<0)$("role").value="";
}
if(viewer){
  const quick=button("Save Player List",()=>$("save").click());
  quick.id="quickSave";quick.disabled=true;
  document.body.append(quick);
}
$("search").oninput=render;
$("role").onchange=render;
$("save").onclick=async()=>{
  busy=true;render();
  let message;
  try{await api("/lineup",{entries:picks});saved=[...picks];message="Player list saved."}
  catch(e){message=e.message}
  finally{busy=false;render();$("status").textContent=message}
};
window.addEventListener("beforeunload",e=>{
  if(viewer && JSON.stringify(saved)!==JSON.stringify(picks)){e.preventDefault();e.returnValue=""}
});
function edit(c){
  current=c;revision++;jpeg=null;
  $("photo").replaceChildren(avatar(c));
  $("editor").reset();$("fields").replaceChildren();
  $("feedback").textContent="";$("upload").disabled=true;
  for(const [key,label] of Object.entries(labels)){
    const l=node("label",label),input=node("input");
    input.name=key;input.value=c[key];input.required=true;input.maxLength=120;
    l.append(input);$("fields").append(l);
  }
  $("edit").showModal();
}
$("close").onclick=()=>$("edit").close();
$("edit").oncancel=e=>{if(busy)e.preventDefault()};
$("file").onchange=async()=>{
  const stamp=++revision,file=$("file").files[0];
  jpeg=null;$("upload").disabled=true;$("feedback").textContent="";
  $("photo").replaceChildren(avatar(current));
  if(!file)return;
  try{
    if(!["image/png","image/jpeg","image/webp"].includes(file.type)||file.size>8*1024*1024)throw Error();
    const img=await createImageBitmap(file);
    const size=Math.min(img.width,img.height);
    const canvas=node("canvas");canvas.width=canvas.height=256;
    const ctx=canvas.getContext("2d");
    ctx.fillStyle="#14142d";ctx.fillRect(0,0,256,256);
    ctx.drawImage(img,(img.width-size)/2,(img.height-size)/2,size,size,0,0,256,256);
    img.close();
    const blob=await new Promise(resolve=>canvas.toBlob(resolve,"image/jpeg",0.87));
    if(stamp!==revision)return;
    if(!blob || blob.size>131072)throw Error();
    jpeg=blob;$("photo").replaceChildren(canvas);$("upload").disabled=busy;
  }catch{if(stamp===revision)$("feedback").textContent="Choose a valid JPG, PNG or WebP up to 8 MB."}
};
async function saveEdit(photo){
  if(busy || (photo && !jpeg))return;
  const changes=Object.fromEntries(new FormData($("editor")));
  busy=true;
  const controls=$("editor").querySelectorAll("button,input");
  controls.forEach(el=>el.disabled=true);
  $("feedback").textContent="Saving…";
  try{
    await api("/"+current.id+(photo?"/photo":""),photo?jpeg:{...changes,version:current.version});
    if(photo){current.has_photo=1;jpeg=null}
    else{Object.assign(current,changes);current.version++;filters()}
    $("feedback").textContent=photo?"Photo saved.":"Character details saved.";
  }catch(e){$("feedback").textContent=e.message}
  finally{busy=false;controls.forEach(el=>el.disabled=false);$("upload").disabled=!jpeg;render()}
}
$("upload").onclick=()=>saveEdit(true);
$("editor").onsubmit=e=>{e.preventDefault();saveEdit(false)};
try{
  const data=await api();
  catalog=data.characters;tiers=data.tiers;
  if(viewer && !tiers?.length)throw Error("Update the backend and apply the tier migration.");
  picks=data.lineup.map((id,i)=>({id,tier:data.grades[i]}));saved=[...picks];
  $("lineup").hidden=!viewer;$("status").textContent="";filters();render();
}catch(e){$("status").textContent=e.message}
