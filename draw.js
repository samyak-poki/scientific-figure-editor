"use strict";
/* Object model and SVG drawing */
const esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const num=(v,d,lo,hi)=>{v=Number(v);return Number.isFinite(v)&&v!==null?Math.min(hi,Math.max(lo,v)):d};
const SHAPES={rect:"Box",round:"Rounded",ellipse:"Ellipse",triangle:"Triangle",diamond:"Diamond",hexagon:"Hexagon",star:"Star",bracket:"Brace",blob:"Blob"};
const ARROWS={activation:"Activation",inhibition:"Inhibition",dashed:"Dashed",double:"Both ways",line:"Line"};
const BRUSHES={membrane:"Membrane",helix:"DNA strand",cells:"Cell layer",beads:"Beads chain"};
const FONT="Arial, Helvetica, sans-serif";
const isLine=o=>o.type==="arrow"||o.type==="brush";

/* _{2} or _2 is subscript, ^{2+} is superscript */
function runs(line){
  const out=[];let last=0;
  for(const m of line.matchAll(/_\{([^}]*)\}|\^\{([^}]*)\}|_(\d+)/g)){
    if(m.index>last)out.push([line.slice(last,m.index),0]);
    out.push(m[2]!==undefined?[m[2],1]:[m[1]??m[3],-1]);last=m.index+m[0].length;
  }
  if(last<line.length)out.push([line.slice(last),0]);
  return out;
}
const meter=document.createElement("canvas").getContext("2d");
function textBox(o){
  const lines=o.text.split("\n");
  const w=Math.max(8,...lines.map(l=>runs(l).reduce((a,[t,p])=>{meter.font=`${o.italic?"italic ":""}${o.bold?"bold ":""}${p?o.h*.68:o.h}px ${FONT}`;return a+meter.measureText(t).width},0)));
  return{w:w+8,h:lines.length*o.h*1.2};
}
function richText(text,x,y,size,color,extra=""){
  return `<text x="${x}" y="${y}" font-family="${FONT}" font-size="${size}" fill="${color}" ${extra}>`+runs(text).map(([t,p])=>p?`<tspan font-size="${size*.68}" dy="${p<0?size*.22:-size*.38}">${esc(t)}</tspan><tspan dy="${p<0?-size*.22:size*.38}">​</tspan>`:`<tspan>${esc(t)}</tspan>`).join("")+"</text>";
}
const boxOf=o=>o.type==="text"?textBox(o):{w:o.w,h:o.h};

/* Line geometry: attached ends stop at the edge of their object */
function geo(o,all){
  const A=o.from&&all.find(t=>t.id===o.from),B=o.to&&all.find(t=>t.id===o.to);
  let p={x:A?A.x:o.x1,y:A?A.y:o.y1},q={x:B?B.x:o.x2,y:B?B.y:o.y2};
  const dx=q.x-p.x,dy=q.y-p.y,L=Math.hypot(dx,dy)||1;
  const c={x:(p.x+q.x)/2-dy/L*(o.bend||0),y:(p.y+q.y)/2+dx/L*(o.bend||0)};
  const edge=(t,at)=>{
    const vx=c.x-at.x,vy=c.y-at.y,b=boxOf(t);
    const k=1/Math.max(Math.abs(vx)/(b.w/2+8),Math.abs(vy)/(b.h/2+8),1e-6);
    return{x:at.x+vx*Math.min(k,.9),y:at.y+vy*Math.min(k,.9)};
  };
  const s=A?edge(A,p):p,e=B?edge(B,q):q;
  return{s,e,c,mid:{x:(s.x+2*c.x+e.x)/4,y:(s.y+2*c.y+e.y)/4}};
}
const quad=(g,t)=>({x:(1-t)*(1-t)*g.s.x+2*(1-t)*t*g.c.x+t*t*g.e.x,y:(1-t)*(1-t)*g.s.y+2*(1-t)*t*g.c.y+t*t*g.e.y});
const tangent=(g,t)=>Math.atan2((1-t)*(g.c.y-g.s.y)+t*(g.e.y-g.c.y),(1-t)*(g.c.x-g.s.x)+t*(g.e.x-g.c.x));
const pathOf=g=>`M${g.s.x} ${g.s.y}Q${g.c.x} ${g.c.y} ${g.e.x} ${g.e.y}`;

function arrowSVG(o,all){
  const g=geo(o,all),s=8+o.sw*2.2;
  const head=(p,a)=>{const ux=Math.cos(a),uy=Math.sin(a);return `<path d="M${p.x} ${p.y}L${p.x-ux*s-uy*s*.55} ${p.y-uy*s+ux*s*.55}L${p.x-ux*s+uy*s*.55} ${p.y-uy*s-ux*s*.55}Z" fill="${o.color}"/>`};
  const d={...g};
  const a1=tangent(g,1),a0=tangent(g,0)+Math.PI;
  if(["activation","dashed","double"].includes(o.kind))d.e={x:g.e.x-Math.cos(a1)*s*.8,y:g.e.y-Math.sin(a1)*s*.8};
  if(o.kind==="double")d.s={x:g.s.x-Math.cos(a0)*s*.8,y:g.s.y-Math.sin(a0)*s*.8};
  let m=`<path d="${pathOf(d)}" stroke="${o.color}" stroke-width="${o.sw}" fill="none"${o.kind==="dashed"?` stroke-dasharray="${o.sw*3} ${o.sw*2}"`:""}/>`;
  if(["activation","dashed","double"].includes(o.kind))m+=head(g.e,a1);
  if(o.kind==="double")m+=head(g.s,a0);
  if(o.kind==="inhibition"){const ux=Math.cos(a1),uy=Math.sin(a1);m+=`<path d="M${g.e.x-uy*s} ${g.e.y+ux*s}L${g.e.x+uy*s} ${g.e.y-ux*s}" stroke="${o.color}" stroke-width="${o.sw*1.4}"/>`}
  return m;
}
function brushSVG(o,all){
  const g=geo(o,all);let len=0,prev=g.s;
  for(let i=1;i<=24;i++){const p=quad(g,i/24);len+=Math.hypot(p.x-prev.x,p.y-prev.y);prev=p}
  const u=o.size,step={membrane:u*.36,helix:u*.22,cells:u*1.02,beads:u*.8}[o.kind];
  const n=Math.max(1,Math.min(400,Math.round(len/step)));let m="",a="",b="";
  for(let i=0;i<=n;i++){
    const t=i/n,p=quad(g,t),deg=tangent(g,t)*180/Math.PI,at=`translate(${p.x.toFixed(1)} ${p.y.toFixed(1)}) rotate(${deg.toFixed(1)})`;
    if(o.kind==="membrane")m+=`<g transform="${at}"><path d="M0 ${-u*.34}V${u*.34}" stroke="#c9ced6" stroke-width="${u*.07}"/><circle cy="${-u*.42}" r="${u*.16}" fill="${o.color}"/><circle cy="${u*.42}" r="${u*.16}" fill="${o.color}"/></g>`;
    else if(o.kind==="cells"){if(i<n){const q=quad(g,(i+.5)/n);m+=`<g transform="translate(${q.x} ${q.y}) rotate(${deg})"><rect x="${-u*.49}" y="${-u*.6}" width="${u*.98}" height="${u*1.2}" rx="${u*.16}" fill="${mix(o.color,.65)}" stroke="${o.color}" stroke-width="2.5"/><circle cy="${u*.15}" r="${u*.22}" fill="${o.color}"/></g>`}}
    else if(o.kind==="beads")m+=`<circle cx="${p.x}" cy="${p.y}" r="${u*.4}" fill="${i%2?mix(o.color,.35):o.color}" stroke="${mix(o.color,-.3)}" stroke-width="1.5"/>`;
    else{
      const an=tangent(g,t),w=Math.sin(i*.7)*u*.5,nx=-Math.sin(an),ny=Math.cos(an);
      const x1=(p.x+nx*w).toFixed(1),y1=(p.y+ny*w).toFixed(1),x2=(p.x-nx*w).toFixed(1),y2=(p.y-ny*w).toFixed(1);
      a+=(i?"L":"M")+x1+" "+y1;b+=(i?"L":"M")+x2+" "+y2;if(i%2)m+=`<path d="M${x1} ${y1}L${x2} ${y2}" stroke="${mix(o.color,.45)}" stroke-width="3"/>`;
    }
  }
  if(o.kind==="helix")m+=`<path d="${a}" fill="none" stroke="${o.color}" stroke-width="4"/><path d="${b}" fill="none" stroke="${mix(o.color,-.35)}" stroke-width="4"/>`;
  return m;
}
function shapeSVG(o){
  const w=o.w/2,h=o.h/2,st=`fill="${o.color}"${o.fill===false?' fill-opacity="0"':""} stroke="${o.fill===false?o.color:mix(o.color,-.35)}" stroke-width="2.5" stroke-linejoin="round"`;
  const poly=pts=>`<path d="M${pts.map(p=>p.join(" ")).join("L")}Z" ${st}/>`;
  switch(o.kind){
    case"ellipse":return `<ellipse rx="${w}" ry="${h}" ${st}/>`;
    case"triangle":return poly([[0,-h],[w,h],[-w,h]]);
    case"diamond":return poly([[0,-h],[w,0],[0,h],[-w,0]]);
    case"hexagon":return poly([[-w/2,-h],[w/2,-h],[w,0],[w/2,h],[-w/2,h],[-w,0]]);
    case"star":return poly([...Array(10)].map((_,i)=>{const a=i*Math.PI/5-Math.PI/2,r=i%2?.45:1;return[Math.cos(a)*w*r,Math.sin(a)*h*r]}));
    case"blob":return `<path d="M0 ${-h}C${w*.8} ${-h*1.1} ${w*1.2} ${-h*.2} ${w*.8} ${h*.3}C${w*.6} ${h*1.2} ${-w*.3} ${h*.8} ${-w*.6} ${h*.9}C${-w*1.2} ${h*.7} ${-w} ${-h*.1} ${-w*.8} ${-h*.5}C${-w*.6} ${-h} ${-w*.3} ${-h} 0 ${-h}Z" ${st}/>`;
    case"bracket":return `<path d="M${-w} ${-h}Q0 ${-h} 0 ${-h/2}Q0 0 ${w} 0Q0 0 0 ${h/2}Q0 ${h} ${-w} ${h}" fill="none" stroke="${o.color}" stroke-width="4" stroke-linecap="round"/>`;
    default:return `<rect x="${-w}" y="${-h}" width="${o.w}" height="${o.h}" rx="${o.kind==="round"?Math.min(w,h,22):0}" ${st}/>`;
  }
}
function tableSVG(o){
  const rows=o.rows,nc=Math.max(...rows.map(r=>r.length)),cw=o.w/nc,rh=o.h/rows.length,size=Math.min(o.size,rh*.7);
  let m=`<rect x="${-o.w/2}" y="${-o.h/2}" width="${o.w}" height="${o.h}" fill="#fff"/><rect x="${-o.w/2}" y="${-o.h/2}" width="${o.w}" height="${rh}" fill="${o.color}"/>`;
  rows.forEach((r,i)=>{for(let j=0;j<nc;j++)m+=`<rect x="${-o.w/2+j*cw}" y="${-o.h/2+i*rh}" width="${cw}" height="${rh}" fill="none" stroke="#6b7784" stroke-width="1.2"/>`+richText(r[j]??"",-o.w/2+j*cw+cw/2,-o.h/2+i*rh+rh/2+size*.35,size,"#17212b",`text-anchor="middle"${i?"":' font-weight="bold"'}`)});
  return m;
}
const PALETTE=["#3a6fc4","#e08a2e","#5a9e3f","#c4457a","#8b6fc0","#2f8f83"];
const stats=v=>{const n=v.length,m=v.reduce((a,b)=>a+b,0)/n;return{m,sd:n>1?Math.sqrt(v.reduce((a,b)=>a+(b-m)**2,0)/(n-1)):0,n}};
function niceStep(range){const r=range/5,p=10**Math.floor(Math.log10(r)),f=r/p;return(f<1.5?1:f<3.5?2:f<7.5?5:10)*p}
/* data rows: [label or x, value, value ...]; mean and SD of the values in each row */
const graphCache=new Map();
function analyse(o){
  const key=JSON.stringify([o.kind,o.data,o.stats,o.fit]);let r=graphCache.get(key);if(r)return r;
  r={notes:[],pairs:[]};
  if(o.kind==="bar"&&o.stats){const c=compareGroups(o.data.map(d=>({name:d[0],v:d.slice(1)})));r.notes.push(c.error||c.text);r.pairs=c.pairs||[]}
  if(o.kind!=="bar"&&o.fit&&o.fit!=="none"){
    const pts=o.data.every(d=>d[0].trim()!==""&&Number.isFinite(+d[0]))?o.data.flatMap(d=>d.slice(1).map(v=>[+d[0],v])):null;
    const f=pts&&(o.fit==="linear"?linearFit(pts):logisticFit(pts));
    if(f){r.f=f.f;r.notes.push(f.text)}else r.notes.push(o.fit==="4pl"?"4PL fit needs at least four different X values, all above zero.":"Line fit needs numeric X values.");
  }
  if(graphCache.size>50)graphCache.clear();graphCache.set(key,r);return r;
}
function graphSVG(o){
  const res=analyse(o);
  const t=(s,x,y,size,extra)=>richText(String(s),x,y,size,"#17212b",extra);
  const notes=res.notes.flatMap(n=>{const out=[""];for(const word of n.split(" ")){if((out[out.length-1]+word).length>o.w/6.6)out.push("");out[out.length-1]+=(out[out.length-1]?" ":"")+word}return out});
  const W=o.w,H=o.h,L=70,B=58+notes.length*16,T=36,R=16,pw=W-L-R,ph=Math.max(40,H-T-B);
  const pts=o.data.map(r=>({k:r[0],v:r.slice(1),...stats(r.slice(1))}));
  const numericX=o.kind!=="bar"&&pts.every(p=>p.k.trim()!==""&&Number.isFinite(Number(p.k)));
  const log=numericX&&o.fit==="4pl"&&pts.every(p=>+p.k>0);
  const xs=pts.map((p,i)=>numericX?(log?Math.log10(+p.k):+p.k):i),x0=Math.min(...xs),x1=Math.max(...xs);
  const Xv=v=>L+16+(v-x0)/(x1-x0)*(pw-32);
  const X=i=>numericX&&x1>x0?Xv(xs[i]):L+pw*(i+.5)/pts.length;
  const curve=res.f&&numericX&&x1>x0?[...Array(101)].map((_,i)=>{const v=x0+(x1-x0)*i/100;return[v,res.f(log?10**v:v)]}):[];
  const sig=res.pairs.filter(p=>p.p<.05).length;
  const lo=Math.min(0,...pts.map(p=>p.m-p.sd),...curve.map(c=>c[1])),hi=Math.max(...pts.map(p=>p.m+p.sd),...curve.map(c=>c[1]),lo+1);
  const top=hi+(hi-lo)*(res.pairs.length?.14:0);
  const st=niceStep(top-lo),y0=Math.floor(lo/st)*st,y1=Math.ceil(top/st)*st,Y=v=>T+ph-(v-y0)/(y1-y0)*ph;
  let m=`<rect width="${W}" height="${H}" fill="#fff"/>`;
  for(let k=0;k<=Math.round((y1-y0)/st);k++){const v=y0+k*st;m+=`<path d="M${L-5} ${Y(v)}H${L}" stroke="#17212b" stroke-width="1.5"/>`+t(+v.toPrecision(10),L-9,Y(v)+4,13,'text-anchor="end"')}
  if(curve.length)m+=`<path d="M${curve.map(c=>Xv(c[0]).toFixed(1)+" "+Y(c[1]).toFixed(1)).join("L")}" fill="none" stroke="${mix(o.color,-.25)}" stroke-width="2.5"/>`;
  else if(o.kind==="line")m+=`<path d="M${pts.map((p,i)=>X(i)+" "+Y(p.m)).join("L")}" fill="none" stroke="${o.color}" stroke-width="3"/>`;
  pts.forEach((p,i)=>{
    const x=X(i);
    if(o.kind==="bar"){const bw=Math.min(70,pw/pts.length*.65);m+=`<rect x="${x-bw/2}" y="${Math.min(Y(p.m),Y(0))}" width="${bw}" height="${Math.abs(Y(p.m)-Y(0))}" fill="${o.color}" stroke="${mix(o.color,-.35)}"/>`}
    if(p.sd)m+=`<path d="M${x} ${Y(p.m-p.sd)}V${Y(p.m+p.sd)}M${x-7} ${Y(p.m-p.sd)}h14M${x-7} ${Y(p.m+p.sd)}h14" stroke="#17212b" stroke-width="1.5"/>`;
    if(o.kind!=="bar")m+=`<circle cx="${x}" cy="${Y(p.m)}" r="5" fill="${o.color}"/>`;
    const pair=res.pairs.find(q=>q.i===i);
    if(pair)m+=t(stars(pair.p),x,Y(p.m+p.sd)-7,15,'text-anchor="middle" font-weight="bold"');
    m+=t(p.k,x,T+ph+18,13,'text-anchor="middle"');
  });
  m+=`<path d="M${L} ${T}V${T+ph}H${W-R}" fill="none" stroke="#17212b" stroke-width="2"/>`;
  m+=t(o.title,L+pw/2,22,17,'text-anchor="middle" font-weight="bold"')+t(o.xl+(log?" (log scale)":""),L+pw/2,T+ph+42,15,'text-anchor="middle"')+t(o.yl,0,0,15,`text-anchor="middle" transform="translate(18 ${T+ph/2}) rotate(-90)"`);
  notes.forEach((n,i)=>m+=t(n,8,T+ph+62+i*16,12,""));
  return `<g transform="translate(${-W/2} ${-H/2})">${m}</g>`;
}
/* Protein backbone (C-alpha trace), drawn far to near */
function proteinSVG(o){
  const ay=o.ry*Math.PI/180,ax=o.rx*Math.PI/180,segs=[];let max=1;
  const chains=o.chains.map(ch=>ch.map(([x,y,z])=>{
    const x1=x*Math.cos(ay)+z*Math.sin(ay),z1=-x*Math.sin(ay)+z*Math.cos(ay),y1=y*Math.cos(ax)-z1*Math.sin(ax),z2=y*Math.sin(ax)+z1*Math.cos(ax);
    max=Math.max(max,Math.hypot(x,y,z));return[x1,y1,z2]}));
  const k=Math.min(o.w,o.h)/2/max*.95;
  chains.forEach((ch,c)=>{const col=chains.length>1?PALETTE[c%PALETTE.length]:o.color;
    for(let i=1;i<ch.length;i++){const a=ch[i-1],b=ch[i];if(Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2])>5)continue;segs.push({a,b,z:(a[2]+b[2])/2,col})}});
  segs.sort((p,q)=>p.z-q.z);
  return segs.map(s=>{const d=(s.z/max+1)/2,w=Math.max(2,k*1.6*(.7+d*.6)),l=`x1="${(s.a[0]*k).toFixed(1)}" y1="${(-s.a[1]*k).toFixed(1)}" x2="${(s.b[0]*k).toFixed(1)}" y2="${(-s.b[1]*k).toFixed(1)}" stroke-linecap="round"`;
    return `<line ${l} stroke="${mix(s.col,-.45)}" stroke-width="${w+1.5}"/><line ${l} stroke="${mix(s.col,(d-.7)*.6)}" stroke-width="${w}"/>`}).join("");
}
function body(o,all){
  if(o.type==="arrow")return arrowSVG(o,all);
  if(o.type==="brush")return brushSVG(o,all);
  const t=`translate(${o.x} ${o.y}) rotate(${o.rot})${o.flip?" scale(-1 1)":""}`;
  let m="";
  if(o.type==="icon")m=`<g transform="scale(${o.w/100} ${o.h/100}) translate(-50 -50)">${ICONS[o.kind].draw(o.color)}</g>`;
  else if(o.type==="shape")m=shapeSVG(o);
  else if(o.type==="text"){const lines=o.text.split("\n"),lh=o.h*1.2,y0=-(lines.length-1)*lh/2;m=lines.map((l,i)=>richText(l,o.align==="left"?-textBox(o).w/2+4:0,y0+i*lh+o.h*.35,o.h,o.color,`text-anchor="${o.align==="left"?"start":"middle"}"${o.bold?' font-weight="bold"':""}${o.italic?' font-style="italic"':""}`)).join("")}
  else if(o.type==="image")m=`<image href="${o.src}" x="${-o.w/2}" y="${-o.h/2}" width="${o.w}" height="${o.h}" preserveAspectRatio="none"/>`;
  else if(o.type==="table")m=tableSVG(o);
  else if(o.type==="graph")m=graphSVG(o);
  else if(o.type==="protein")m=o.style==="trace"?proteinSVG(o):ribbonSVG(o);
  return `<g transform="${t}"${o.op<1?` opacity="${o.op}"`:""}>${m}</g>`;
}
