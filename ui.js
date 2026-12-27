"use strict";
/* Library tabs and the File menu */
const tabs=[...document.querySelectorAll("[data-tab]")];
for(const t of tabs)t.onclick=()=>{
  for(const b of tabs)b.setAttribute("aria-selected",b===t);
  for(const p of document.querySelectorAll("[data-pane]"))p.hidden=p.dataset.pane!==t.dataset.tab;
  $("library").scrollTop=0;
};
const menu=$("filemenu");
document.addEventListener("click",e=>{if(!menu.contains(e.target)||e.target.closest(".menu button"))menu.open=false});
document.addEventListener("keydown",e=>{if(e.key==="Escape")menu.open=false});
