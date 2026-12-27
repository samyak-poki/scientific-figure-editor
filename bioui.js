"use strict";
/* Palette: built-in icons first, Bioicons by category or search */
let bioCat="";
iconPalette=function(q=""){
  const box=$("icons");box.textContent="";const groups={};let more=0,shown=0;
  for(const [k,v] of Object.entries(ICONS)){
    if(q){if(!(v.name+" "+v.group+" "+k).toLowerCase().includes(q))continue}
    else if(v.bio&&v.bio.c!==bioCat)continue;
    if(v.bio&&q&&++shown>120){more++;continue}
    const g=v.bio?"Bioicons: "+v.group:v.group;(groups[g]??=[]).push([k,v]);
  }
  const entries=Object.entries(groups);if(!q&&bioCat)entries.sort((a,b)=>b[0].startsWith("Bioicons")-a[0].startsWith("Bioicons"));
  for(const [g,list] of entries){
    const h=document.createElement("h2");h.textContent=g;const d=document.createElement("div");d.className="grid";box.append(h,d);
    for(const [k,v] of list)tool(d,v.name,v.draw(v.color),()=>addObjects([{type:"icon",kind:k,...spot()}]));
  }
  if(more)box.insertAdjacentHTML("beforeend",`<p class="hint">${more} more match. Type a longer name to narrow the list.</p>`);
  if(!box.children.length)box.innerHTML='<p class="hint">No icon by that name. Use a shape or upload an image.</p>';
};
(()=>{
  const sel=document.createElement("select");sel.id="biocat";sel.setAttribute("aria-label","Bioicons category");sel.style.cssText="width:100%;margin-bottom:12px";
  const count={};for(const r of BIO)count[r[1]]=(count[r[1]]||0)+1;
  sel.innerHTML=`<option value="">Built-in icons</option>`+Object.keys(count).sort().map(c=>`<option value="${esc(c)}">Bioicons: ${esc(c.replace(/_/g," "))} (${count[c]})</option>`).join("");
  sel.onchange=()=>{bioCat=sel.value;$("search").value="";iconPalette()};
  $("search").after(sel);
})();

/* Credits for the Bioicons used in the current figure */
function bioCredits(){
  const L={"cc-0":"CC0","cc-by-3.0":"CC BY 3.0","cc-by-4.0":"CC BY 4.0",mit:"MIT",bsd:"BSD"};
  const used=new Set(objs().filter(o=>o.type==="icon"&&ICONS[o.kind]?.bio).map(o=>o.kind));
  return [...used].map(k=>{const b=ICONS[k].bio;return `${ICONS[k].name} icon by ${b.a.replace(/-/g," ")}, ${L[b.l]||b.l}, via Bioicons (bioicons.com), resized.`}).join("\n");
}
$("credits").onclick=()=>{
  const t=bioCredits();
  if(!t){say("This figure has no Bioicons, so there is nothing to credit.");return}
  dialog("Icon credits",`<label>Copy this into the figure legend or acknowledgements.<textarea id="d1" readonly>${esc(t)}</textarea></label>`,()=>{navigator.clipboard?.writeText(t).then(()=>say("Credits copied."),()=>say("Select the text and copy it."))},"Copy");
};
