function demoContent(i){
 if(new URLSearchParams(location.search).get('preview')!=='demo')return null
 try{return JSON.parse(localStorage.getItem('nwo.editor.'+i))}catch{return null}
}
function applyDemo(){
 const select=s=>document.querySelector(s)
 const home=demoContent(0)?.values,awards=demoContent(1)?.values,about=demoContent(3)?.values
 if(home){
  const title=select('main h1')
  title.textContent=home[0];title.setAttribute('aria-label',home[0]);title.style.whiteSpace='normal';title.style.overflowWrap='anywhere'
  select('main h2').textContent=home[1];select('main p').textContent=home[2]
 }
 if(awards){
  select('#awards-title').textContent=awards[0].toUpperCase()
  document.querySelectorAll('.cup strong').forEach((e,i)=>e.textContent=awards[i+1])
  const mark=document.createElement('span');mark.textContent=awards[5]
  select('#achievements p').replaceChildren(awards[4]+' ',mark)
 }
 if(about){
  const words=about[0].toUpperCase().split(' '),end=document.createElement('span')
  end.textContent=words.pop()
  select('#about-title').replaceChildren(words.join(' ')+' ',end)
  select('#about h3').textContent=about[1]
  select('#about ol').replaceChildren(...about[2].split('\n').filter(n=>n.trim()).map(n=>{const li=document.createElement('li');li.textContent=n;return li}))
 }
 const demo=demoContent(2)
 if(demo)select('#all-title').textContent=demo.values[0].toUpperCase()
 const tag=document.createElement('a');tag.href='./admin/';tag.textContent='Demo preview · Back to admin'
 tag.style.cssText='position:fixed;bottom:12px;left:12px;z-index:110;background:#24144c;color:white;font:14px Arial;padding:10px;border-radius:10px'
 document.body.append(tag)
 return demo?.teams
}
