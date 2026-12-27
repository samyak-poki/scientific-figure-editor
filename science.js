"use strict";
/* Statistics and curve fitting */
function lnGamma(x){const g=[76.18009172947146,-86.50532032941677,24.01409824083091,-1.231739572450155,.1208650973866179e-2,-.5395239384953e-5];let y=x,t=x+5.5;t-=(x+.5)*Math.log(t);let s=1.000000000190015;for(const c of g)s+=c/++y;return-t+Math.log(2.5066282746310005*s/x)}
function betacf(a,b,x){let qab=a+b,qap=a+1,qam=a-1,c=1,d=1-qab*x/qap;if(Math.abs(d)<1e-30)d=1e-30;d=1/d;let h=d;
  for(let m=1;m<=300;m++){const m2=2*m;for(const aa of[m*(b-m)*x/((qam+m2)*(a+m2)),-(a+m)*(qab+m)*x/((a+m2)*(qap+m2))]){d=1+aa*d;if(Math.abs(d)<1e-30)d=1e-30;c=1+aa/c;if(Math.abs(c)<1e-30)c=1e-30;d=1/d;h*=d*c}if(Math.abs(d*c-1)<1e-12)break}return h}
function ibeta(a,b,x){if(x<=0)return 0;if(x>=1)return 1;const bt=Math.exp(lnGamma(a+b)-lnGamma(a)-lnGamma(b)+a*Math.log(x)+b*Math.log(1-x));return x<(a+1)/(a+b+2)?bt*betacf(a,b,x)/a:1-bt*betacf(b,a,1-x)/b}
const tP=(t,df)=>ibeta(df/2,.5,df/(df+t*t));
const fP=(f,d1,d2)=>ibeta(d2/2,d1/2,d2/(d2+d1*f));
function normCdf(x){const t=1/(1+.2316419*Math.abs(x)),d=.3989422804014327*Math.exp(-x*x/2),p=d*t*(.31938153+t*(-.356563782+t*(1.781477937+t*(-1.821255978+t*1.330274429))));return x>0?1-p:p}
/* P(studentized range > q) for k groups, by numerical integration */
function tukeyP(q,k,df){
  const range=w=>{let s=0;const h=.08;for(let z=-8;z<=8;z+=h)s+=Math.exp(-z*z/2)*Math.pow(Math.max(0,normCdf(z)-normCdf(z-w)),k-1)*h;return Math.min(1,k*s*.3989422804014327)};
  const sd=1/Math.sqrt(2*df),lo=Math.max(1e-4,1-8*sd),hi=1+10*sd,n=160,h=(hi-lo)/n;
  const c=Math.log(2)+df/2*Math.log(df/2)-lnGamma(df/2);let total=0,mass=0;
  for(let i=0;i<=n;i++){const s=lo+i*h,dens=Math.exp(c+(df-1)*Math.log(s)-df*s*s/2),w=(i===0||i===n?1:i%2?4:2)*h/3;total+=w*dens*range(q*s);mass+=w*dens}
  return Math.max(0,1-total/mass);
}
const stars=p=>p<.001?"***":p<.01?"**":p<.05?"*":"ns";
const fmtP=p=>p<.0001?"P < 0.0001":"P = "+p.toFixed(4);
/* groups: [{name, v:[...]}]. Two groups: Welch t test. More: one-way ANOVA then Tukey against the first group */
function compareGroups(groups){
  if(groups.length<2||groups.some(g=>g.v.length<2))return{error:"Statistics need at least two groups with two or more readings each."};
  const s=groups.map(g=>stats(g.v));
  if(s.every(x=>x.sd===0))return{error:"Statistics can't be run: readings within each group are identical."};
  if(groups.length===2){
    const [a,b]=s,va=a.sd**2/a.n,vb=b.sd**2/b.n,t=(a.m-b.m)/Math.sqrt(va+vb),df=(va+vb)**2/(va**2/(a.n-1)+vb**2/(b.n-1)),p=tP(t,df);
    return{text:`Welch t test: t = ${Math.abs(t).toFixed(3)}, df = ${df.toFixed(1)}, ${fmtP(p)}`,pairs:[{i:1,p}]};
  }
  const N=s.reduce((a,x)=>a+x.n,0),grand=s.reduce((a,x)=>a+x.m*x.n,0)/N,k=s.length;
  const ssb=s.reduce((a,x)=>a+x.n*(x.m-grand)**2,0),ssw=s.reduce((a,x)=>a+(x.n-1)*x.sd**2,0),df1=k-1,df2=N-k,msw=ssw/df2,F=ssb/df1/msw,p=fP(F,df1,df2);
  const pairs=s.slice(1).map((x,i)=>({i:i+1,p:tukeyP(Math.abs(x.m-s[0].m)/Math.sqrt(msw/2*(1/x.n+1/s[0].n)),k,df2)}));
  return{text:`One-way ANOVA: F(${df1}, ${df2}) = ${F.toFixed(3)}, ${fmtP(p)}. Stars: Tukey test vs ${groups[0].name}`,pairs};
}
function linearFit(pts){
  const n=pts.length;if(n<2)return null;
  const mx=pts.reduce((a,p)=>a+p[0],0)/n,my=pts.reduce((a,p)=>a+p[1],0)/n;
  let sxx=0,sxy=0,syy=0;for(const [x,y] of pts){sxx+=(x-mx)**2;sxy+=(x-mx)*(y-my);syy+=(y-my)**2}
  if(!sxx)return null;const m=sxy/sxx,c=my-m*mx,r2=syy?sxy*sxy/sxx/syy:1;
  return{f:x=>m*x+c,text:`y = ${+m.toPrecision(4)}x ${c<0?"−":"+"} ${+Math.abs(c).toPrecision(4)}, R^{2} = ${r2.toFixed(4)}`};
}
function simplex(f,x0,step){
  const n=x0.length;let S=[x0,...x0.map((_,i)=>x0.map((v,j)=>j===i?v+step[i]:v))].map(x=>({x,f:f(x)}));
  for(let it=0;it<3000;it++){
    S.sort((a,b)=>a.f-b.f);if(Math.abs(S[n].f-S[0].f)<1e-12*(Math.abs(S[0].f)+1e-12))break;
    const c=x0.map((_,j)=>S.slice(0,n).reduce((a,p)=>a+p.x[j],0)/n),at=t=>{const x=c.map((v,j)=>v+t*(v-S[n].x[j]));return{x,f:f(x)}};
    const r=at(1);
    if(r.f<S[0].f){const e=at(2);S[n]=e.f<r.f?e:r}else if(r.f<S[n-1].f)S[n]=r;
    else{const k=at(-.5);if(k.f<S[n].f)S[n]=k;else S=S.map((p,i)=>{if(!i)return p;const x=p.x.map((v,j)=>(v+S[0].x[j])/2);return{x,f:f(x)}})}
  }
  return S.sort((a,b)=>a.f-b.f)[0];
}
/* Four-parameter logistic: y = bottom + (top-bottom)/(1+(x/EC50)^-h) */
function logisticFit(pts){
  if(new Set(pts.map(p=>p[0])).size<4||pts.some(p=>p[0]<=0))return null;
  const ys=pts.map(p=>p[1]),lx=pts.map(p=>Math.log10(p[0])),lo=Math.min(...ys),hi=Math.max(...ys),range=hi-lo||1;
  const model=(q,x)=>q[0]+(q[1]-q[0])/(1+10**((q[2]-x)*q[3]));
  const sse=q=>pts.reduce((a,p,i)=>a+(p[1]-model(q,lx[i]))**2,0);
  let best=null;const mid=(Math.min(...lx)+Math.max(...lx))/2;
  for(const h of[1,-1,3,-3]){let r=simplex(sse,[lo,hi,mid,h],[range*.2,range*.2,.5,.5]);r=simplex(sse,r.x,[range*.05,range*.05,.1,.1]);if(!best||r.f<best.f)best=r}
  const q=best.x,mean=ys.reduce((a,b)=>a+b,0)/ys.length,sst=ys.reduce((a,y)=>a+(y-mean)**2,0);
  const ec=10**q[2];if(!Number.isFinite(ec))return null;
  const outside=q[2]<Math.min(...lx)||q[2]>Math.max(...lx);
  return{f:x=>model(q,Math.log10(x)),ec50:ec,text:`4PL: EC_{50}/IC_{50} = ${+ec.toPrecision(4)}, Hill slope = ${Math.abs(q[3]).toFixed(2)}, R^{2} = ${(1-best.f/(sst||1)).toFixed(4)}${outside?" (midpoint outside tested range)":""}`};
}

/* Protein secondary structure, guessed from C-alpha distances when the file does not give it */
function guessSS(ch){
  const d=(i,j)=>Math.hypot(ch[i][0]-ch[j][0],ch[i][1]-ch[j][1],ch[i][2]-ch[j][2]),ss=Array(ch.length).fill("C");
  for(let i=0;i+3<ch.length;i++){const a=d(i,i+3),b=d(i,i+2);if(a>4.4&&a<6&&b>4.8&&b<6.2)for(let k=i;k<=i+3;k++)ss[k]="H"}
  for(let i=0;i+3<ch.length;i++){if(d(i,i+3)>8.8&&d(i,i+2)>5.9)for(let k=i+1;k<=i+2;k++)if(ss[k]==="C")ss[k]="E"}
  return ss.join("");
}
function ribbonSVG(o){
  const ay=o.ry*Math.PI/180,ax=o.rx*Math.PI/180;let max=1;
  const rot=([x,y,z])=>{const x1=x*Math.cos(ay)+z*Math.sin(ay),z1=-x*Math.sin(ay)+z*Math.cos(ay);return[x1,y*Math.cos(ax)-z1*Math.sin(ax),y*Math.sin(ax)+z1*Math.cos(ax)]};
  const add=(a,b,s=1)=>[a[0]+b[0]*s,a[1]+b[1]*s,a[2]+b[2]*s],sub=(a,b)=>add(a,b,-1),dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
  const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],unit=a=>{const l=Math.hypot(...a)||1;return a.map(v=>v/l)};
  for(const c of o.chains)for(const p of c)max=Math.max(max,Math.hypot(...p));
  const k=Math.min(o.w,o.h)/2/(max+2),quads=[],total=o.chains.reduce((a,c)=>a+c.length,0),N=total>1500?2:5;
  o.chains.forEach((raw,ci)=>{
    const ch=raw.map(rot),ss=o.ss?.[ci]?.length===ch.length?o.ss[ci]:guessSS(raw),n=ch.length;if(n<2)return;
    let prev=null;const side=ch.map((p,i)=>{
      const a=ch[Math.max(0,i-1)],b=ch[Math.min(n-1,i+1)],t=unit(sub(b,a)),inward=sub(add(a,b).map(v=>v/2),p);
      let s=unit(cross(t,inward));if(ss[i]==="H")s=unit(cross(unit(inward),t));
      if(prev&&dot(s,prev)<0)s=s.map(v=>-v);prev=s;return s});
    const P=i=>ch[Math.max(0,Math.min(n-1,i))];
    let last=null;
    for(let i=0;i<n-1;i++){
      if(Math.hypot(...sub(ch[i+1],ch[i]))>5){last=null;continue}
      const p0=P(i-1),p1=P(i),p2=P(i+1),p3=P(i+2),type=ss[i],strandEnd=type==="E"&&ss[i+1]!=="E";
      const col=o.colorBy==="chain"?PALETTE[ci%PALETTE.length]:o.colorBy==="one"?o.color:{H:"#d9536b",E:"#e8b53a",C:"#8fa3b5"}[type];
      for(let j=last?1:0;j<=N;j++){
        const u=j/N,c=[0,1,2].map(m=>.5*(2*p1[m]+(p2[m]-p0[m])*u+(2*p0[m]-5*p1[m]+4*p2[m]-p3[m])*u*u+(3*p1[m]-p0[m]-3*p2[m]+p3[m])*u*u*u));
        const sd=unit(add(side[i].map(v=>v*(1-u)),side[i+1],u));
        const w=type==="H"?1.5:type==="E"?(strandEnd?2.2*(1-u)+.15:1.3):.35;
        const cur={a:add(c,sd,w),b:add(c,sd,-w),c};
        if(last){const nz=unit(cross(sub(cur.c,last.c),sd))[2];quads.push({z:(cur.c[2]+last.c[2])/2,pts:[last.a,cur.a,cur.b,last.b],col,light:Math.abs(nz)})}
        last=cur;
      }
    }
  });
  quads.sort((a,b)=>a.z-b.z);
  return quads.map(q=>{const f=mix(q.col,Math.max(-.5,Math.min(.35,(q.light-.65)*.55+q.z/max*.18)));return `<path d="M${q.pts.map(p=>(p[0]*k).toFixed(1)+" "+(-p[1]*k).toFixed(1)).join("L")}Z" fill="${f}" stroke="${f}" stroke-width=".8" stroke-linejoin="round"/>`}).join("");
}
