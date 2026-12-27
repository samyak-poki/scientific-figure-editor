"use strict";
/* Poster builder, PowerPoint, copy image, online saving */

/* ---------- Poster ---------- */
function wrap(text,size,width){
  meter.font=`${size}px ${FONT}`;const out=[];
  for(const para of text.split("\n")){let line="";for(const word of para.split(/\s+/)){const t=line?line+" "+word:word;if(line&&meter.measureText(t).width>width){out.push(line);line=word}else line=t}out.push(line)}
  return out;
}
function buildPoster(title,authors,cols,color,content){
  const W=1190,H=1684,m=30,gap=20,parts=[];
  for(const line of content.split("\n")){
    if(line.startsWith("#"))parts.push({head:line.replace(/^#+\s*/,""),body:[]});
    else if(parts.length)parts[parts.length-1].body.push(line);
    else if(line.trim())parts.push({head:"Introduction",body:[line]});
  }
  if(!parts.length)return null;
  const titleLines=wrap(title,44,W-120),headH=titleLines.length*53+90;
  const list=[{type:"shape",kind:"rect",x:W/2,y:headH/2,w:W,h:headH,color},
    {type:"text",text:titleLines.join("\n"),x:W/2,y:22+titleLines.length*26,h:44,bold:true,color:"#ffffff"},
    {type:"text",text:authors||" ",x:W/2,y:headH-34,h:22,color:"#ffffff"}];
  /* share sections between columns by length, keeping their order */
  const weight=p=>p.body.join(" ").length+350,sum=parts.reduce((a,p)=>a+weight(p),0),columns=[...Array(cols)].map(()=>[]);
  let run=0;for(const p of parts){columns[Math.min(cols-1,Math.floor((run+weight(p)/2)/sum*cols))].push(p);run+=weight(p)}
  const cw=(W-2*m-gap*(cols-1))/cols,top=headH+24,avail=H-top-m;let cut=false;
  columns.forEach((col,ci)=>{
    if(!col.length)return;
    const x=m+ci*(cw+gap)+cw/2,total=col.reduce((a,p)=>a+weight(p),0);let y=top;
    for(const p of col){
      const boxH=(avail-gap*(col.length-1))*weight(p)/total,body=p.body.join("\n").trim();
      let size=22,lines=[];
      for(;size>=11;size--){lines=body?wrap(body,size,cw-30):[];if(lines.length*size*1.2<=boxH-70)break}
      if(size<11){size=11;lines=wrap(body,size,cw-30).slice(0,Math.max(1,Math.floor((boxH-70)/(size*1.2))));cut=true}
      list.push({type:"shape",kind:"rect",x,y:y+boxH/2,w:cw,h:boxH,color,fill:false},
        {type:"shape",kind:"rect",x,y:y+22,w:cw,h:44,color},
        {type:"text",text:p.head,x,y:y+22,h:24,bold:true,color:"#ffffff"});
      if(lines.length){
        const t={type:"text",text:lines.join("\n").slice(0,6000),align:"left",h:size,x:0,y:y+56+lines.length*size*.6};
        t.x=m+ci*(cw+gap)+15+textBox(t).w/2;list.push(t);
      }
      y+=boxH+gap;
    }
  });
  return{list,w:W,h:H,cut};
}
$("poster").onclick=()=>dialog("Poster builder",`<label>Title<input id="q1" value="Title of the study"></label><label>Authors and institute<input id="q2" value="Authors, Department, Institute"></label><label>Columns<select id="q3"><option>2</option><option selected>3</option></select></label><label>Colour<input type="color" id="q4" value="#0b6e75"></label><label>Sections: start each heading with #, then paste its text below it<textarea id="q5"># Introduction\n\n# Aim and objectives\n\n# Materials and methods\n\n# Results\n\n# Discussion\n\n# Conclusion\n\n# References\n</textarea></label>`,()=>{
  const p=buildPoster($("q1").value,$("q2").value,+$("q3").value,$("q4").value,$("q5").value);
  if(!p){alertIn("Add at least one section.");return false}
  const fig={name:"Poster "+(figs.length+1),w:p.w,h:p.h,objs:importList(p.list)};
  if(objs().length){figs.push(fig);switchTo(figs.length-1)}else{Object.assign(F(),fig);switchTo(cur)}
  say(p.cut?"Poster made, but some text was too long and was cut. Shorten that section and build again.":"Poster made. Add graphs, tables and images into the empty space.");
},"Make poster");

/* ---------- PowerPoint and clipboard ---------- */
async function objectPNG(o){
  let b=bounds(o);const pad=o.type==="brush"?o.size:isLine(o)?o.sw*5+8:6;
  b={l:b.l-pad,r:b.r+pad,t:b.t-pad,b:b.b+pad};
  const w=Math.max(1,b.r-b.l),h=Math.max(1,b.b-b.t),k=Math.min(3,2400/Math.max(w,h));
  const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="${Math.round(w)}" height="${Math.round(h)}" viewBox="${b.l} ${b.t} ${w} ${h}" preserveAspectRatio="none">${body(o,objs())}</svg>`;
  const bytes=await raster(svg.replace(/width="\d+" height="\d+"/,m=>m),Math.max(1,Math.round(w*k)),Math.max(1,Math.round(h*k)),"image/png");
  let s="";for(let i=0;i<bytes.length;i+=32768)s+=String.fromCharCode(...bytes.subarray(i,i+32768));
  return{data:"image/png;base64,"+btoa(s),l:b.l,t:b.t,w,h};
}
/* Text, tables and simple shapes stay editable in PowerPoint; drawings become separate pictures */
async function exportPPTX(){
  if(!window.PptxGenJS)await script(CDN+"pptxgenjs@3.12.0/dist/pptxgen.bundle.js");
  const {w,h}=F(),px=w>=h?13.333/w:7.5/w,deck=new PptxGenJS();
  deck.defineLayout({name:"FIG",width:w*px,height:h*px});deck.layout="FIG";
  const slide=deck.addSlide(),hex=c=>c.slice(1).toUpperCase(),pt=v=>+(v*px*72).toFixed(1);
  const NATIVE={rect:"rect",round:"roundRect",ellipse:"ellipse",triangle:"triangle",diamond:"diamond",hexagon:"hexagon"};
  for(const o of objs()){
    const box=(bw,bh)=>({x:(o.x-bw/2)*px,y:(o.y-bh/2)*px,w:bw*px,h:bh*px,rotate:(o.rot+360)%360});
    if(o.type==="text"){
      const b=textBox(o);
      const rich=[];o.text.split("\n").forEach((line,i,all)=>{const r=runs(line);if(!r.length)r.push([" ",0]);r.forEach(([t,p],j)=>rich.push({text:t,options:{subscript:p<0,superscript:p>0,breakLine:j===r.length-1&&i<all.length-1}}))});
      slide.addText(rich,{...box(b.w*1.12+10,b.h),fontFace:"Arial",fontSize:pt(o.h),color:hex(o.color),bold:o.bold,italic:o.italic,align:o.align,valign:"middle",margin:0});
    }else if(o.type==="shape"&&NATIVE[o.kind]){
      slide.addShape(NATIVE[o.kind],{...box(o.w,o.h),fill:o.fill===false?{type:"none"}:{color:hex(o.color),transparency:Math.round((1-o.op)*100)},line:{color:hex(o.fill===false?o.color:mix(o.color,-.35)),width:pt(2.5)}});
    }else if(o.type==="table"){
      const nc=Math.max(...o.rows.map(r=>r.length));
      slide.addTable(o.rows.map((r,i)=>[...Array(nc)].map((_,j)=>({text:r[j]??"",options:{bold:!i,fill:{color:i?"FFFFFF":hex(o.color)}}}))),{x:(o.x-o.w/2)*px,y:(o.y-o.h/2)*px,w:o.w*px,rowH:o.h/o.rows.length*px,fontSize:pt(o.size),fontFace:"Arial",align:"center",valign:"middle",border:{type:"solid",color:"6B7784",pt:1}});
    }else{
      const im=await objectPNG(o);slide.addImage({data:im.data,x:im.l*px,y:im.t*px,w:im.w*px,h:im.h*px});
    }
  }
  await saveFile(fileName()+".pptx",await deck.write({outputType:"blob"}));
}
$("copyimg").onclick=async()=>{
  if(!objs().length){say("Add something to the canvas first.");return}
  const s=figureSVG(true,false),k=Math.min(3,4000/Math.max(s.w,s.h));
  try{
    await navigator.clipboard.write([new ClipboardItem({"image/png":raster(s.text,Math.round(s.w*k),Math.round(s.h*k),"image/png").then(b=>new Blob([b],{type:"image/png"}))})]);
    say("Picture copied. Paste it into PowerPoint or Word with Ctrl+V.");
  }catch(e){say("This browser didn't allow copying. Use Export and choose PowerPoint or PNG.")}
};

/* ---------- Online saving, private to each signed-in person ---------- */
const CHUNK=50000;
async function store(){
  const [db,user]=await Promise.all([use("db"),use("user")]);
  const id=db&&user?await user.id():null;
  return id?db.collection("data/users/"+id):null;
}
const NOSTORE="Online saving isn't available in this view. Sign in on claude.ai, or use Save file.";
$("cloudsave").onclick=async()=>{
  $("cloudsave").disabled=true;say("Saving online...");
  try{
    const col=await store();if(!col){say(NOSTORE);return}
    const fig=F();fig.cid??="f"+Date.now().toString(36)+Math.random().toString(36).slice(2,7);
    const text=JSON.stringify({name:fig.name,w:fig.w,h:fig.h,objs:fig.objs}),n=Math.ceil(text.length/CHUNK);
    if(n>100){say("This figure is too large to save online. Use Save file.");return}
    const ref=col.doc(fig.cid),old=await ref.get(),prev=old.exists?old.data():null;
    /* new parts go under a new stamp, so a failed save leaves the last one intact */
    const stamp=Date.now().toString(36);
    for(let i=0;i<n;i++)await col.doc(`${fig.cid}.${stamp}.${i}`).set({s:text.slice(i*CHUNK,(i+1)*CHUNK)});
    await ref.set({kind:"figure",name:fig.name,n,stamp,saved:Date.now()});
    if(prev)for(let i=0;i<prev.n;i++)await col.doc(`${fig.cid}.${prev.stamp}.${i}`).delete();
    save();say(`Saved "${fig.name}" online.`);
  }catch(e){say(e?.code==="quota_exceeded"?"Online storage is full. Delete an old figure first.":"Couldn't save online. Use Save file to keep a copy.")}
  finally{$("cloudsave").disabled=false}
};
$("cloudopen").onclick=async()=>{
  say("Looking for your saved figures...");
  try{
    const col=await store();if(!col){say(NOSTORE);return}
    const found=(await col.where("kind","==","figure").get()).docs.map(d=>({id:d.id,...d.data()})).sort((a,b)=>b.saved-a.saved);
    if(!found.length){say("Nothing saved online yet.");return}
    say("");
    dialog("My online figures",`<label>Figure<select id="c1">${found.map((f,i)=>`<option value="${i}">${esc(f.name)} (${new Date(f.saved).toLocaleString("en-IN")})</option>`).join("")}</select></label><label><input type="checkbox" id="c2"> Delete it instead of opening</label>`,()=>{
      const f=found[+$("c1").value],del=$("c2").checked;
      (async()=>{
        try{
          if(del){await col.doc(f.id).delete();for(let i=0;i<f.n;i++)await col.doc(`${f.id}.${f.stamp}.${i}`).delete();say(`Deleted "${f.name}" from online storage.`);return}
          let text="";for(let i=0;i<f.n;i++)text+=(await col.doc(`${f.id}.${f.stamp}.${i}`).get()).data().s;
          const d=JSON.parse(text),fig={name:String(d.name).slice(0,60),cid:f.id,w:num(d.w,1200,200,3000),h:num(d.h,800,200,3000),objs:importList(d.objs)};
          const at=figs.findIndex(x=>x.cid===f.id);
          if(at>=0){figs[at]=fig;switchTo(at)}else{figs.push(fig);switchTo(figs.length-1)}
          say(`Opened "${fig.name}".`);
        }catch(e){say("That figure couldn't be loaded. Try again.")}
      })();
    },"OK");
  }catch(e){say("Couldn't reach online storage. Try again.")}
};
