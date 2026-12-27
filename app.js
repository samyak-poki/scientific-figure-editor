"use strict";
/* State, editing, selection, view */
const $=id=>document.getElementById(id);
const SIZES={"1200x800":"Figure 3:2","1200x1200":"Square","1600x900":"Slide 16:9","1200x630":"Graphical abstract","800x1100":"Page (portrait)","1190x1684":"Poster (A series, portrait)"};
let figs=[],cur=0,sel=new Set(),undoStack=[],redoStack=[],clip=[],drag=null,nextId=1,zoom=1;
const mode={hand:false,multi:false,gridb:false};
const F=()=>figs[cur];
const objs=()=>F().objs;
const byId=id=>objs().find(o=>o.id===id);
const selected=()=>objs().filter(o=>sel.has(o.id));
const one=()=>sel.size===1?byId([...sel][0]):null;
const say=t=>{$("status").textContent=t};

/* Turn any input (palette, saved file, AI reply) into a safe object, or null */
function clean(r){
  if(!r||typeof r!=="object")return null;
  const col=d=>/^#[0-9a-f]{6}$/i.test(r.color)?r.color:d,str=(v,d,n=300)=>String(v??d).slice(0,n);
  const xy=(v,d)=>num(v,d,-500,3000);
  if(r.type==="arrow"||r.type==="brush"){
    const kinds=r.type==="arrow"?ARROWS:BRUSHES;
    const o={type:r.type,kind:Object.hasOwn(kinds,r.kind)?r.kind:Object.keys(kinds)[0],x1:xy(r.x1,500),y1:xy(r.y1,400),x2:xy(r.x2,650),y2:xy(r.y2,400),bend:num(r.bend,0,-900,900)};
    if(r.type==="arrow")Object.assign(o,{color:col("#26323d"),sw:num(r.sw,4,1,20)});
    else Object.assign(o,{color:col({membrane:"#5b8fc9",helix:"#c4457a",cells:"#e58f7b",beads:"#5a9e3f"}[o.kind]),size:num(r.size,36,10,120)});
    return o;
  }
  const o={type:r.type,x:xy(r.x,600),y:xy(r.y,400),rot:num(r.rot,0,-360,360),op:num(r.op??1,1,.1,1),flip:r.flip===true};
  const wh=(w,h)=>{o.w=num(r.w,w,10,3000);o.h=num(r.h,h??o.w,10,3000)};
  switch(r.type){
    case"icon":if(!Object.hasOwn(ICONS,r.kind))return null;o.kind=r.kind;o.color=col(ICONS[r.kind].color);wh(120);break;
    case"shape":if(!Object.hasOwn(SHAPES,r.kind))return null;o.kind=r.kind;o.color=col("#bcd7ee");o.fill=r.fill!==false;wh(180,110);break;
    case"text":Object.assign(o,{text:str(r.text,"Label",6000),align:r.align==="left"?"left":"center",color:col("#17212b"),h:num(r.h,24,8,160),bold:!!r.bold,italic:!!r.italic});break;
    case"image":if(!/^data:image\/(png|jpeg|gif|webp);base64,[A-Za-z0-9+/=]+$/.test(r.src))return null;o.src=r.src;wh(300,200);break;
    case"table":{if(!Array.isArray(r.rows)||!r.rows.length)return null;o.rows=r.rows.slice(0,40).map(x=>(Array.isArray(x)?x:[x]).slice(0,12).map(c=>str(c,"",80)));o.color=col("#bcd7ee");o.size=num(r.size,18,8,60);wh(420,o.rows.length*40);break}
    case"graph":{const data=(Array.isArray(r.data)?r.data:[]).slice(0,40).filter(x=>Array.isArray(x)&&x.length>1).map(x=>[str(x[0],"",30),...x.slice(1,30).map(Number).filter(Number.isFinite)]).filter(x=>x.length>1);if(!data.length)return null;
      Object.assign(o,{data,kind:["bar","line","scatter"].includes(r.kind)?r.kind:"bar",title:str(r.title,""),xl:str(r.xl,""),yl:str(r.yl,""),color:col("#3a6fc4"),stats:!!r.stats,fit:["linear","4pl"].includes(r.fit)?r.fit:"none"});wh(520,360);break}
    case"protein":{if(!Array.isArray(r.chains))return null;o.chains=r.chains.filter(Array.isArray).map(c=>c.map(p=>[+p[0]||0,+p[1]||0,+p[2]||0]));o.rx=num(r.rx,0,-180,180);o.ry=num(r.ry,0,-180,180);o.color=col("#2f8f83");o.style=r.style==="trace"?"trace":"ribbon";o.colorBy=["chain","one"].includes(r.colorBy)?r.colorBy:"structure";o.ss=Array.isArray(r.ss)?r.ss.map(s=>String(s).replace(/[^HEC]/g,"C")):undefined;wh(360);break}
    default:return null;
  }
  return o;
}
/* Clean a list and give new ids, keeping arrow attachments and groups */
function importList(list){
  const ids=new Map(),groups=new Map(),out=[],raw=[];
  for(const r of (Array.isArray(list)?list:[]).slice(0,600)){
    const o=clean(r);if(!o)continue;o.id=nextId++;
    const key=r.ref??r.id;if(key!=null)ids.set(String(key),o.id);
    if(r.group){if(!groups.has(r.group))groups.set(r.group,nextId++);o.group=groups.get(r.group)}
    out.push(o);raw.push(r);
  }
  out.forEach((o,i)=>{if(!isLine(o))return;for(const k of["from","to"]){const id=raw[i][k]!=null&&ids.get(String(raw[i][k]));const t=id&&out.find(x=>x.id===id);if(t&&!isLine(t))o[k]=id}});
  return out;
}

/* History and storage */
const snap=()=>JSON.stringify({w:F().w,h:F().h,objs:objs()});
function remember(s=snap()){undoStack.push(s);if(undoStack.length>80)undoStack.shift();redoStack=[]}
const project=()=>JSON.stringify({version:2,cur,figs});
function save(){try{localStorage.setItem("figures-v2",project())}catch(e){say("This figure is too large to keep in the browser. Use Save file so you don't lose it.")}}
function done(){render();props();save()}
function step(from,to){if(!from.length)return;to.push(snap());Object.assign(F(),JSON.parse(from.pop()));sel=new Set([...sel].filter(byId));syncBar();fit()}
function loadProject(p){
  const list=(Array.isArray(p?.figs)?p.figs:[]).map(f=>({name:String(f.name||"Figure").slice(0,60),w:num(f.w,1200,200,3000),h:num(f.h,800,200,3000),objs:importList(f.objs),...(/^f[a-z0-9]+$/.test(f.cid)?{cid:f.cid}:{})}));
  if(!list.length)return false;
  figs=list;cur=num(p.cur,0,0,list.length-1)|0;sel.clear();undoStack=[];redoStack=[];return true;
}

/* Editing actions */
function addObjects(list){const made=importList(list);if(!made.length)return[];remember();objs().push(...made);sel=new Set(made.map(o=>o.id));done();return made}
function removeSel(){
  if(!sel.size)return;remember();
  for(const o of objs())if(isLine(o))for(const [k,x,y] of [["from","x1","y1"],["to","x2","y2"]])if(sel.has(o[k])){const g=geo(o,objs()),p=k==="from"?g.s:g.e;o[x]=p.x;o[y]=p.y;delete o[k]}
  F().objs=objs().filter(o=>!sel.has(o.id));sel.clear();done();
}
function shift(o,dx,dy){if(isLine(o)){o.x1+=dx;o.x2+=dx;o.y1+=dy;o.y2+=dy}else{o.x+=dx;o.y+=dy}}
const copyOf=()=>selected().map(o=>{const r=structuredClone(o);if(isLine(r)){const g=geo(o,objs());Object.assign(r,{x1:g.s.x,y1:g.s.y,x2:g.e.x,y2:g.e.y})}return r});
function paste(list){const made=addObjects(list.map(r=>{const c=structuredClone(r);shift(c,24,24);return c}));return made}
function reorder(front){const s=selected();if(!s.length)return;remember();const rest=objs().filter(o=>!sel.has(o.id));F().objs=front?[...rest,...s]:[...s,...rest];done()}
function bounds(o){
  if(isLine(o)){const g=geo(o,objs());const xs=[g.s.x,g.mid.x,g.e.x],ys=[g.s.y,g.mid.y,g.e.y];return{l:Math.min(...xs),r:Math.max(...xs),t:Math.min(...ys),b:Math.max(...ys)}}
  const b=boxOf(o),a=o.rot*Math.PI/180,w=Math.abs(b.w*Math.cos(a))+Math.abs(b.h*Math.sin(a)),h=Math.abs(b.w*Math.sin(a))+Math.abs(b.h*Math.cos(a));
  return{l:o.x-w/2,r:o.x+w/2,t:o.y-h/2,b:o.y+h/2};
}
function align(how){
  const items=selected().filter(o=>!isLine(o));if(items.length<2)return;remember();
  const bs=items.map(bounds),L=Math.min(...bs.map(b=>b.l)),R=Math.max(...bs.map(b=>b.r)),T=Math.min(...bs.map(b=>b.t)),B=Math.max(...bs.map(b=>b.b));
  if(how==="dh"||how==="dv"){
    const k=how==="dh"?"x":"y",s=[...items].sort((a,b)=>a[k]-b[k]),first=s[0][k],gap=(s[s.length-1][k]-first)/(s.length-1);
    s.forEach((o,i)=>o[k]=first+gap*i);
  }else items.forEach((o,i)=>{const b=bs[i];
    if(how==="l")o.x+=L-b.l;if(how==="c")o.x=(L+R)/2;if(how==="r")o.x+=R-b.r;
    if(how==="t")o.y+=T-b.t;if(how==="m")o.y=(T+B)/2;if(how==="b")o.y+=B-b.b});
  done();
}
function group(on){if(!sel.size)return;remember();const g=nextId++;selected().forEach(o=>on?o.group=g:delete o.group);done()}
const withGroup=id=>{const o=byId(id);return o.group?objs().filter(x=>x.group===o.group).map(x=>x.id):[id]};

/* Drawing the canvas */
const scale=()=>($("canvas").clientWidth||F().w)/F().w;
function handles(){
  const k=1/scale(),dot=(x,y,h,fill="#fff")=>`<circle data-h="${h}" cx="${x}" cy="${y}" r="${8*k}" fill="${fill}" stroke="#6a54c9" stroke-width="${2.5*k}" style="cursor:pointer"/>`;
  const o=one();
  if(!o)return selected().map(o=>{const b=bounds(o);return `<rect x="${b.l-3}" y="${b.t-3}" width="${b.r-b.l+6}" height="${b.b-b.t+6}" fill="none" stroke="#6a54c9" stroke-width="${1.5*k}" stroke-dasharray="${5*k} ${4*k}" pointer-events="none"/>`}).join("");
  if(isLine(o)){const g=geo(o,objs());return dot(g.s.x,g.s.y,"p1",o.from?"#f2c94c":"#fff")+dot(g.e.x,g.e.y,"p2",o.to?"#f2c94c":"#fff")+dot(g.mid.x,g.mid.y,"bend","#7fd1d6")}
  const b=boxOf(o),w=b.w/2+4,h=b.h/2+4;
  return `<g transform="translate(${o.x} ${o.y}) rotate(${o.rot})"><rect x="${-w}" y="${-h}" width="${w*2}" height="${h*2}" fill="none" stroke="#6a54c9" stroke-width="${1.5*k}" stroke-dasharray="${6*k} ${4*k}" pointer-events="none"/><path d="M0 ${-h}v${-26*k}" stroke="#6a54c9" stroke-width="${1.5*k}"/>${dot(0,-h-26*k,"rot","#6a54c9")}${dot(w,h,"size")}</g>`;
}
function render(){
  const {w,h}=F(),cv=$("canvas");cv.setAttribute("viewBox",`0 0 ${w} ${h}`);
  const grid=mode.gridb?`<defs><pattern id="gp" width="20" height="20" patternUnits="userSpaceOnUse"><path d="M20 0H0V20" fill="none" stroke="#e4e8ec"/></pattern></defs><rect width="${w}" height="${h}" fill="url(#gp)"/>`:"";
  const items=objs().map(o=>{
    let hit="";
    if(isLine(o))hit=`<path d="${pathOf(geo(o,objs()))}" stroke="transparent" stroke-width="${o.type==="brush"?o.size:24}" fill="none"/>`;
    else if(o.type!=="shape"){const b=boxOf(o);hit=`<rect transform="translate(${o.x} ${o.y}) rotate(${o.rot})" x="${-b.w/2}" y="${-b.h/2}" width="${b.w}" height="${b.h}" fill="transparent"/>`}
    return `<g data-id="${o.id}" style="cursor:move">${hit}${body(o,objs())}</g>`}).join("");
  const rb=drag?.mode==="box"&&drag.rect?`<rect x="${drag.rect.l}" y="${drag.rect.t}" width="${drag.rect.r-drag.rect.l}" height="${drag.rect.b-drag.rect.t}" fill="#6a54c922" stroke="#6a54c9" stroke-width="${1/scale()}"/>`:"";
  cv.innerHTML=`<rect width="${w}" height="${h}" fill="#fff"/>${grid}${items}${handles()}${rb}`+(objs().length?"":`<text x="${w/2}" y="${h/2}" text-anchor="middle" font-size="24" fill="#8a96a3" font-family="sans-serif">Click an icon or pick a template</text>`);
  $("undo").disabled=!undoStack.length;$("redo").disabled=!redoStack.length;
}
function fit(){
  const st=$("stage"),{w,h}=F();
  const wide=matchMedia("(min-width:761px)").matches;
  const base=Math.max(.1,Math.min((st.clientWidth-26)/w,wide?(st.clientHeight-26)/h:9));
  $("canvas").style.width=w*base*zoom+"px";$("canvas").style.height=h*base*zoom+"px";
  render();props();
}
const setZoom=z=>{zoom=Math.min(6,Math.max(.5,z));fit()};

/* Pointer editing */
const cv=$("canvas");
const pt=e=>{const p=new DOMPoint(e.clientX,e.clientY).matrixTransform(cv.getScreenCTM().inverse());return{x:p.x,y:p.y}};
const snapv=v=>mode.gridb?Math.round(v/20)*20:v;
cv.addEventListener("pointerdown",e=>{
  if(document.activeElement&&document.activeElement!==document.body)document.activeElement.blur();
  const st=$("stage");
  if(mode.hand){drag={mode:"pan",cx:e.clientX,cy:e.clientY,l:st.scrollLeft,t:st.scrollTop};cv.setPointerCapture(e.pointerId);e.preventDefault();return}
  const h=e.target.closest("[data-h]"),g=e.target.closest("[data-id]"),p=pt(e),add=e.shiftKey||mode.multi;
  if(!h){
    if(g){
      const ids=withGroup(Number(g.dataset.id));
      if(add){const has=ids.every(i=>sel.has(i));ids.forEach(i=>has?sel.delete(i):sel.add(i))}
      else if(!ids.every(i=>sel.has(i)))sel=new Set(ids);
    }else{if(!add)sel.clear();drag={mode:"box",start:p,keep:new Set(sel)};cv.setPointerCapture(e.pointerId);render();props();e.preventDefault();return}
    render();props();
  }
  if(!sel.size)return;
  drag={mode:h?h.dataset.h:"move",start:p,orig:structuredClone(selected()),before:snap(),moved:false};
  cv.setPointerCapture(e.pointerId);e.preventDefault();
});
const targetAt=(p,self)=>[...objs()].reverse().find(t=>{if(isLine(t)||t.id===self)return false;const b=boxOf(t);return Math.abs(p.x-t.x)<=b.w/2&&Math.abs(p.y-t.y)<=b.h/2&&!(t.type==="shape"&&(b.w>400||b.h>300))});
cv.addEventListener("pointermove",e=>{
  if(!drag)return;
  if(drag.mode==="pan"){const st=$("stage");st.scrollLeft=drag.l-(e.clientX-drag.cx);st.scrollTop=drag.t-(e.clientY-drag.cy);return}
  const p=pt(e),dx=p.x-drag.start.x,dy=p.y-drag.start.y;
  if(drag.mode==="box"){
    drag.rect={l:Math.min(p.x,drag.start.x),r:Math.max(p.x,drag.start.x),t:Math.min(p.y,drag.start.y),b:Math.max(p.y,drag.start.y)};
    sel=new Set(drag.keep);for(const o of objs()){const b=bounds(o);if(b.l>=drag.rect.l&&b.r<=drag.rect.r&&b.t>=drag.rect.t&&b.b<=drag.rect.b)withGroup(o.id).forEach(i=>sel.add(i))}
    render();return;
  }
  if(!drag.moved&&Math.hypot(dx,dy)<2)return;
  drag.moved=true;
  if(drag.mode==="move"){
    for(const s of drag.orig){const o=byId(s.id);if(!o)continue;
      if(isLine(o)){
        for(const [k,x,y] of [["from","x1","y1"],["to","x2","y2"]])if(!(o[k]&&sel.has(o[k]))){delete o[k];o[x]=s[x]+dx;o[y]=s[y]+dy}
      }else{o.x=snapv(s.x+dx);o.y=snapv(s.y+dy)}
    }
  }else{
    const o=one(),s=drag.orig[0];if(!o)return;
    if(drag.mode==="p1"){delete o.from;o.x1=snapv(p.x);o.y1=snapv(p.y)}
    else if(drag.mode==="p2"){delete o.to;o.x2=snapv(p.x);o.y2=snapv(p.y)}
    else if(drag.mode==="bend"){const g=geo({...o,bend:0},objs()),vx=g.e.x-g.s.x,vy=g.e.y-g.s.y,L=Math.hypot(vx,vy)||1,d=((p.x-g.mid.x)*-vy+(p.y-g.mid.y)*vx)/L*2;o.bend=Math.abs(d)<8?0:Math.round(d)}
    else if(drag.mode==="rot"){let a=Math.atan2(p.y-o.y,p.x-o.x)*180/Math.PI+90;if(a>180)a-=360;o.rot=e.shiftKey||mode.gridb?Math.round(a/15)*15:Math.round(a)}
    else{
      const a=-o.rot*Math.PI/180,rx=p.x-o.x,ry=p.y-o.y;
      const lx=Math.abs(rx*Math.cos(a)-ry*Math.sin(a)),ly=Math.abs(rx*Math.sin(a)+ry*Math.cos(a));
      if(o.type==="text")o.h=num(s.h*ly/(textBox(s).h/2),s.h,8,160);
      else if(["icon","image","protein"].includes(o.type)&&!e.shiftKey){const k=Math.max(lx/(s.w/2),ly/(s.h/2));o.w=Math.max(16,s.w*k);o.h=Math.max(16,s.h*k)}
      else{o.w=Math.max(16,lx*2);o.h=Math.max(16,ly*2)}
    }
  }
  render();
});
function endDrag(e){
  const d=drag;drag=null;if(!d||d.mode==="pan")return;
  if(d.mode==="box"){render();props();return}
  if(d.moved){
    const o=one();
    if(o&&(d.mode==="p1"||d.mode==="p2")&&e.type==="pointerup"){const t=targetAt(pt(e),o.id),k=d.mode==="p1"?"from":"to";if(t&&t.id!==o[k==="from"?"to":"from"])o[k]=t.id}
    remember(d.before);done();
  }
}
cv.addEventListener("pointerup",endDrag);cv.addEventListener("pointercancel",endDrag);
cv.addEventListener("dblclick",()=>{const t=$("pt");if(t){t.focus();t.select()}});
$("stage").addEventListener("wheel",e=>{if(e.ctrlKey||e.metaKey){e.preventDefault();setZoom(zoom*(e.deltaY<0?1.12:.89))}},{passive:false});

document.addEventListener("keydown",e=>{
  if($("dlg").open)return;
  if(!$("show").hidden){if(e.key==="Escape")$("show").hidden=true;return}
  if(/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName))return;
  const k=e.key.toLowerCase(),mod=e.ctrlKey||e.metaKey;
  if(mod&&k==="z"){e.preventDefault();e.shiftKey?step(redoStack,undoStack):step(undoStack,redoStack)}
  else if(mod&&k==="y"){e.preventDefault();step(redoStack,undoStack)}
  else if(mod&&k==="a"){e.preventDefault();sel=new Set(objs().map(o=>o.id));render();props()}
  else if(mod&&k==="c"&&sel.size)clip=copyOf();
  else if(mod&&k==="v"&&clip.length){e.preventDefault();paste(clip);clip=copyOf()}
  else if(mod&&k==="d"&&sel.size){e.preventDefault();paste(copyOf())}
  else if(mod&&k==="g"){e.preventDefault();group(!e.shiftKey)}
  else if((k==="delete"||k==="backspace")&&sel.size){e.preventDefault();removeSel()}
  else if(k==="escape"){sel.clear();render();props()}
  else if(k.startsWith("arrow")&&sel.size){
    e.preventDefault();remember();const d=e.shiftKey?10:2,dx=k==="arrowleft"?-d:k==="arrowright"?d:0,dy=k==="arrowup"?-d:k==="arrowdown"?d:0;
    selected().forEach(o=>shift(o,dx,dy));done();
  }
});

/* Properties panel */
const SWATCH=["#17212b","#d9534f","#e08a2e","#f2c94c","#5a9e3f","#2f8f83","#3a6fc4","#8b6fc0","#c4457a","#bcd7ee","#ffffff"];
function props(){
  const p=$("props"),list=selected(),o=one();
  if(!list.length){p.innerHTML=`<h2>Properties</h2><p class="hint">Select an object to change it. Drag on empty space to select several.</p><p class="hint">Drag an arrow end onto an object to attach it (the end turns yellow). Drag the blue middle dot to curve it.</p><p class="hint">In text, H_2O makes a subscript and Ca^{2+} a superscript.</p><p class="hint">Keys: Delete, Ctrl+Z, Ctrl+Y, Ctrl+C, Ctrl+V, Ctrl+D, Ctrl+A, Ctrl+G group, arrow keys.</p>`;return}
  const field=(id,label,val,extra="")=>`<label>${label}<input id="${id}" value="${esc(val)}" ${extra}></label>`;
  const check=(id,label,on)=>`<label><input type="checkbox" id="${id}"${on?" checked":""}> ${label}</label>`;
  const choose=(id,label,map,val)=>`<label>${label}<select id="${id}">${Object.entries(map).map(([k,n])=>`<option value="${k}"${k===val?" selected":""}>${n}</option>`).join("")}</select></label>`;
  const btn=(id,label)=>`<button id="${id}">${label}</button>`;
  let h=`<h2>Colour</h2><div class="sw">${SWATCH.map(c=>`<button aria-label="Colour ${c}" data-c="${c}" style="background:${c}"></button>`).join("")}</div>`+field("pc","Custom colour",list[0].color||"#3a6fc4",'type="color"');
  if(o){
    if(o.type==="text")h+=`<label>Text<textarea id="pt" rows="3">${esc(o.text)}</textarea></label>`+field("ph","Font size",Math.round(o.h),'type="number"')+check("pbold","Bold",o.bold)+check("pital","Italic",o.italic)+check("pleft","Align left",o.align==="left");
    if(o.type==="arrow")h+=choose("pkind","Type",ARROWS,o.kind)+field("psw","Thickness",o.sw,'type="number"')+field("pbend","Curve",o.bend,'type="number" step="10"');
    if(o.type==="brush")h+=choose("pkind","Brush",BRUSHES,o.kind)+field("psize","Size",o.size,'type="number"')+field("pbend","Curve",o.bend,'type="number" step="10"');
    if(o.type==="shape")h+=choose("pkind","Shape",SHAPES,o.kind)+check("pfill","Filled",o.fill);
    if(o.type==="table")h+=field("psize","Font size",o.size,'type="number"')+btn("pedit","Edit table");
    if(o.type==="graph")h+=btn("pedit","Edit graph data");
    if(o.type==="protein")h+=choose("pstyle","Style",{ribbon:"Ribbon",trace:"Backbone line"},o.style)+choose("pcby","Colour by",{structure:"Helix and sheet",chain:"Chain",one:"One colour"},o.colorBy)+field("pry","Turn left to right",o.ry,'type="range" min="-180" max="180"')+field("prx","Tilt up and down",o.rx,'type="range" min="-180" max="180"');
    if(!isLine(o)){
      if(o.type!=="text")h+=`<div class="row">${field("pw","Width",Math.round(o.w),'type="number"')}${field("ph","Height",Math.round(o.h),'type="number"')}</div>`;
      h+=field("pr","Rotation",Math.round(o.rot),'type="number" step="15"')+field("pop","Opacity",o.op,'type="range" min="0.1" max="1" step="0.05"')+check("pflip","Mirror",o.flip);
    }
  }else{
    h+=`<h2>Align ${list.length} objects</h2><div class="row">${[["l","Left"],["c","Centre"],["r","Right"],["t","Top"],["m","Middle"],["b","Bottom"],["dh","Space across"],["dv","Space down"]].map(([k,n])=>`<button data-al="${k}">${n}</button>`).join("")}</div><div class="row">${btn("bg","Group")}${btn("bu","Ungroup")}</div>`;
  }
  h+=`<div class="row">${btn("bd","Duplicate")}${btn("bx","Delete")}${btn("bf","To front")}${btn("bb","To back")}</div>`;
  p.innerHTML=h;
  const apply=(fn,again)=>{remember();selected().forEach(fn);render();save();if(again)props()};
  p.querySelectorAll("[data-c]").forEach(b=>b.onclick=()=>apply(t=>{if(t.type!=="image")t.color=b.dataset.c;if(t.type==="protein")t.colorBy="one"},true));
  p.querySelectorAll("[data-al]").forEach(b=>b.onclick=()=>align(b.dataset.al));
  const bind=(id,key,fn)=>{const el=$(id);if(el)el.onchange=()=>apply(t=>t[key]=fn(el.type==="checkbox"?el.checked:el.value,t[key]))};
  $("pc").onchange=()=>apply(t=>{if(t.type!=="image")t.color=$("pc").value;if(t.type==="protein")t.colorBy="one"},true);
  bind("pt","text",v=>v.slice(0,6000));bind("pleft","align",v=>v?"left":"center");bind("ph","h",(v,d)=>num(v,d,8,3000));bind("pw","w",(v,d)=>num(v,d,10,3000));
  bind("pbold","bold",v=>v);bind("pital","italic",v=>v);bind("pfill","fill",v=>v);bind("pflip","flip",v=>v);bind("pkind","kind",v=>v);
  bind("psw","sw",(v,d)=>num(v,d,1,20));bind("psize","size",(v,d)=>num(v,d,8,120));bind("pbend","bend",v=>num(v,0,-900,900));
  bind("pr","rot",v=>num(v,0,-360,360));bind("pop","op",v=>num(v,1,.1,1));bind("prx","rx",Number);bind("pstyle","style",v=>v);bind("pcby","colorBy",v=>v);bind("pry","ry",Number);
  if($("pedit"))$("pedit").onclick=()=>o.type==="table"?editTable(o):editGraph(o);
  if($("bg")){$("bg").onclick=()=>group(true);$("bu").onclick=()=>group(false)}
  $("bd").onclick=()=>paste(copyOf());$("bx").onclick=removeSel;$("bf").onclick=()=>reorder(true);$("bb").onclick=()=>reorder(false);
}
