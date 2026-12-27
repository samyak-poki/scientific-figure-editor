"use strict";
/* Outside Claude, hide the features that need it: AI drawing and online saving */
if(!(window.claude&&window.claude.use)){
  for(const el of document.querySelectorAll(".composer,.ask label,#cloudopen,#cloudsave"))el.hidden=true;
  fit();
}
