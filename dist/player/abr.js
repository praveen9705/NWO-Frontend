export function mountAbr(panel){
  const make=(tag,text="")=>{const e=document.createElement(tag);e.textContent=text;return e};
  const colors={"Legendary":"#ffda54","World Class":"#ff87c1","Brilliant":"#87cefa","Reliable":"#9dee9d"};
  const head=make("div"),title=make("div"),stadium=make("h2"),mode=make("select");
  head.className="abrHead";
  title.append(make("small","ABR LINE UP"),stadium);
  mode.setAttribute("aria-label","ABR lineup mode");
  for(const value of ["ATTACK","DEFENCE"])mode.add(new Option(value,value));
  head.append(title,mode);
  const status=make("div"),grid=make("div");
  status.setAttribute("role","status");
  panel.append(head,status,grid);
  let slots=[],version=0;
  const controls=make("div"),popup=make("dialog"),heading=make("h2"),venue=make("div");
  const cards=make("div"),foot=make("footer"),close=make("button","Close");
  controls.className="orderActions";
  popup.className="orderPopup";
  heading.id="bowlingOrderTitle";
  popup.setAttribute("aria-labelledby",heading.id);
  cards.className="overCards";
  close.type="button";close.autofocus=true;close.onclick=()=>popup.close();
  foot.append(close);
  popup.append(heading,venue,cards,foot);
  panel.append(controls,popup);
  function openOrder(kind,title){
    heading.textContent=title;
    venue.textContent=stadium.textContent;
    cards.replaceChildren();
    const bowlers=slots.filter(s=>s.mode===kind&&s.position>=7&&s.position<=11);
    for(let over=1;over<=10;over++){
      const player=bowlers.find(s=>s.overs?.includes(over));
      const card=make("div");
      card.className="pvpSlot";
      card.append(make("small","Over "+over));
      if(player){
        card.style.setProperty("--tone",colors[player.tier]||"#b3c5ff");
        const face=make("span",player.name.trim().split(/\s+/).map(w=>w[0]).join("").slice(0,2));
        face.className="pvpFace";
        if(player.has_photo){
          const img=new Image();img.alt="";img.onerror=()=>img.remove();
          img.src="/api/player/characters/"+player.id+"/photo";
          face.append(img);
        }
        card.append(face,make("b",player.name),make("small","Bowler "+(player.position-6)+" · "+player.tier));
      }else card.append(make("span","—"),make("b","Not assigned"));
      cards.append(card);
    }
    popup.showModal();cards.scrollTop=0;
  }
  for(const [kind,title] of [["ATTACK","Attack Bowling Order"],["DEFENCE","Defence Bowling Order"]]){
    const button=make("button",title);
    button.type="button";button.disabled=true;
    button.setAttribute("aria-haspopup","dialog");
    button.onclick=()=>openOrder(kind,title);
    button.dataset.mode=kind;
    button.hidden=kind!==mode.value;
    controls.append(button);
  }
  function draw(){
    for(const button of controls.children){
      button.hidden=button.dataset.mode!==mode.value;
    }

    const chosen=slots.filter(s=>s.mode===mode.value);
    status.textContent=chosen.length?"":mode.value+" lineup not assigned yet.";
    grid.replaceChildren();
    for(const [group,first,count] of [["Batter",1,6],["Bowler",7,5]]){
      const row=make("div");row.className="pvpRow";
      grid.append(make("h3",group+"s"),row);
      for(let i=0;i<count;i++){
        const p=chosen.find(s=>s.position===first+i),card=make("div");
        card.className="pvpSlot";
        card.append(make("small",group+" "+(i+1)));
        if(p){
          const face=make("span",p.name.trim().split(/\s+/).map(w=>w[0]).join("").slice(0,2));
          face.className="pvpFace";
          card.style.setProperty("--tone",colors[p.tier]||"#b3c5ff");
          if(p.has_photo){
            const img=new Image();img.alt="";img.onerror=()=>img.remove();
            img.src="/api/player/characters/"+p.id+"/photo";face.append(img);
          }
          card.append(face,make("b",p.name),make("small",p.tier));
        }else card.append(make("span","—"),make("b","Empty"));
        row.append(card);
      }
    }
  }
  mode.onchange=draw;
  return async function loadAbr(){
    const id=++version;
    for(const b of controls.children)b.disabled=true;
    mode.disabled=true;grid.replaceChildren();slots=[];
    status.textContent="Loading ABR…";
    try{
      const response=await fetch("/api/player/characters/abr",{cache:"no-store"});
      const data=await response.json();
      if(id!==version)return;
      if(!response.ok||!data.success)throw Error();
      stadium.textContent=data.stadium?"Stadium: "+data.stadium:"No active stadium";
      if(!data.stadium){status.textContent="";return}
      slots=data.slots;mode.disabled=false;draw();
      for(const b of controls.children)b.disabled=false;
    }catch{
      if(id!==version)return;
      stadium.textContent="";status.textContent="Could not load ABR. Reopen Line Ups to retry.";
    }
  };
}
