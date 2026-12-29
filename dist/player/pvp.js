export function mountPvp(panel,previewOnly=false){
  const base="/api/player/characters";
  const groups=[["Batters",6],["Bowlers",5]];
  const colors={"Legendary":"#ffda54","World Class":"#ff87c1","Brilliant":"#87cefa","Reliable":"#9dee9d"};
  const el=(tag,text="")=>{const e=document.createElement(tag);e.textContent=text;return e};
  const btn=(text,action)=>{const b=el("button",text);b.type="button";b.onclick=action;return b};
  const note=el("div"),grid=el("div"),actions=el("footer");
  note.setAttribute("role","status");
  if(previewOnly)panel.append(grid,note,actions);else panel.append(el("h1","PVP Line Up"),grid,note,actions);
  let pool=[],slots=Array(11).fill(null),saved=[...slots],editing=false,busy=false,ready=false;
  const role=c=>["Opener","Middle-Order","Finisher","Universal"].includes(c.role)?0:["Wicket-Taker","Controller"].includes(c.role)?1:-1;
  const label=i=>i<6?"Batter "+(i+1):"Bowler "+(i-5);
  function face(p){
    const a=el("span",p.name.split(/\s+/).map(w=>w[0]).join("").slice(0,2));
    a.className="pvpFace";
    if(p.has_photo){
      const img=new Image();img.alt="";img.onerror=()=>img.remove();
      img.src=base+"/"+p.id+"/photo";a.append(img);
    }
    return a;
  }
  function choose(i){
    const d=el("dialog"),box=el("div"),heading=el("h2",label(i));
    d.className="pvpPicker";d.setAttribute("aria-label",label(i));
    const set=p=>{d.close();slots[i]=p;note.textContent="";draw();grid.querySelectorAll("button")[i].focus({preventScroll:true})};
    const candidates=pool.filter(p=>role(p)===(i<6?0:1)&&(!slots.includes(p)||p===slots[i]));
    for(const p of candidates){
      const b=btn("",()=>set(p));b.style.setProperty("--tone",colors[p.tier]);
      const text=el("b",p.name);text.append(el("small",p.role+" · "+p.tier));
      b.append(face(p),text);box.append(b);
    }
    if(!candidates.length)box.append(el("p","No more eligible players. Add players with a tier in My Player List."));
    const foot=el("footer");
    if(slots[i])foot.append(btn("Clear slot",()=>set(null)));
    foot.append(btn("Cancel",()=>d.close()));
    d.append(heading,box,foot);panel.append(d);d.onclose=()=>d.remove();d.showModal();
  }
  function draw(){
    grid.replaceChildren();actions.replaceChildren();
    groups.forEach(([name,num],g)=>{
      const row=el("div");row.className="pvpRow";
      grid.append(el("h3",name),row);
      for(let j=0;j<num;j++){
        const i=j+(g?6:0),p=slots[i],card=el(editing?"button":"div");
        card.className="pvpSlot";
        if(editing){card.onclick=()=>choose(i);card.disabled=busy}
        card.append(el("small",label(i)));
        if(p){
          card.style.setProperty("--tone",colors[p.tier]);
          card.append(face(p),el("b",p.name),el("small",p.tier));
        }else card.append(el("span",editing?"+":"—"),el("b",editing?"Select":"Empty"));
        row.append(card);
      }
    });
    if(previewOnly && ready)return;
    if(editing){
      actions.append(btn("Cancel",()=>{slots=[...saved];editing=false;note.textContent="";draw()}),btn("Save Lineup",save));
    }else actions.append(ready?btn("Edit Lineup",()=>{editing=true;note.textContent="";draw()}):btn("Retry",load));
    for(const b of actions.children)b.disabled=busy;
  }
  async function save(){
    busy=true;draw();note.textContent="Saving…";
    try{
      const r=await fetch(base+"/pvp",{method:"PUT",headers:{"Content-Type":"application/json"},body:JSON.stringify({slots:slots.map(p=>p&&({id:p.id,tier:p.tier}))})});
      const data=await r.json();
      if(!r.ok||!data.success)throw Error(data.error||"Unable to save.");
      saved=[...slots];editing=false;note.textContent="Lineup saved.";
    }catch(e){note.textContent=e.message}
    finally{busy=false;draw()}
  }
  async function load(){
    if(busy||editing)return;
    busy=true;ready=false;note.textContent="Loading…";draw();
    try{
      const r=await fetch(base+"?pvp=1",{cache:"no-store"}),d=await r.json();
      if(!r.ok||!Array.isArray(d.pvp))throw Error();
      const map=new Map(d.characters.map(c=>[c.id,c]));
      pool=d.lineup.map((id,i)=>({...map.get(id),tier:d.grades[i]})).filter(p=>p.tier&&role(p)>=0);
      const free=new Set(pool);
      slots=d.pvp.map((entry,i)=>{
        if(!entry)return null;
        const p=pool.find(x=>free.has(x)&&x.id===entry.id&&x.tier===entry.tier&&role(x)===(i<6?0:1));
        free.delete(p);return p||null;
      });
      saved=[...slots];ready=true;
      note.textContent=d.pvp.some((s,i)=>s&&!slots[i])?"Unavailable players left empty. Edit and save to update.":"";
    }catch{note.textContent="Unable to load PVP. Check your session and local migration."}
    finally{busy=false;draw()}
  }
  return load;
}
