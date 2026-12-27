"use strict";
/* More original icons. add(key, name, group, colour, draw) */
(()=>{
const add=(k,name,group,color,draw)=>{ICONS[k]={name,group,color,draw}};
const GROUPS={cell:"Cells and organelles",nucleus:"Cells and organelles",mitochondrion:"Cells and organelles",receptor:"Molecules",antibody:"Molecules",dna:"Molecules",protein:"Molecules",tablet:"Pharmacy",capsule:"Pharmacy",mouse:"Anatomy and animals",flask:"Lab and chemistry",beaker:"Lab and chemistry",testtube:"Lab and chemistry"};
for(const k in GROUPS)ICONS[k].group=GROUPS[k];
const st=(c,w=3)=>`stroke="${mix(c,-.3)}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;
const ln=(d,c,w=4)=>`<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const pa=(d,f,c,w)=>`<path d="${d}" fill="${f}" ${st(c,w)}/>`;
const ci=(x,y,r,f,c,w=2)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${f}"${c?" "+st(c,w):""}/>`;
const el=(x,y,rx,ry,f,c,rot=0)=>`<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" transform="rotate(${rot} ${x} ${y})" fill="${f}" ${st(c,2.5)}/>`;
const GL="#44515e";
const C="Cells and organelles",M="Molecules",P="Pharmacy",L="Lab and chemistry",A="Anatomy and animals",B="Microbes and plants";

add("bacterium","Bacterium",B,"#4f9d69",c=>`<rect x="14" y="32" width="62" height="34" rx="17" fill="${mix(c,.55)}" ${st(c,4)}/>`+ln("M76 49q8-12 14 0t8-4M30 32l-6-12M50 32l2-13M62 66l6 12M36 66l-3 13",c,2.5)+ln("M32 48q8-10 14 0t14 0",mix(c,-.2),3));
add("yeast","Yeast (budding)",B,"#d9a441",c=>el(42,56,32,36,mix(c,.55),c)+el(75,28,17,19,mix(c,.55),c,30)+ci(38,60,11,mix(c,.1),c)+ci(55,42,6,"#fff",c));
add("hypha","Fungal hypha",B,"#b08a5a",c=>ln("M8 88Q40 76 48 52T92 14M46 58Q30 40 12 34M58 38Q76 50 92 52",c,11)+ln("M8 88Q40 76 48 52T92 14M46 58Q30 40 12 34M58 38Q76 50 92 52",mix(c,.6),5));
add("virus","Virus",B,"#c0504d",c=>{let s="";for(let i=0;i<10;i++){const a=i*Math.PI/5,x=50+Math.cos(a)*42,y=50+Math.sin(a)*42;s+=ln(`M50 50L${x.toFixed(1)} ${y.toFixed(1)}`,c,4)+ci(x.toFixed(1),y.toFixed(1),6,c)}return s+ci(50,50,28,mix(c,.55),c,4)+ln("M38 45q8 14 14 0t12 6",c,3)});
add("leaf","Leaf",B,"#5a9e3f",c=>pa("M14 86Q8 22 90 10Q94 82 14 86Z",mix(c,.3),c)+ln("M14 86Q46 52 76 26M36 64l-2-20M52 48l22 4",mix(c,-.3),2.5));
add("plant","Medicinal plant",B,"#4d9a4a",c=>ln("M50 92V40",c,5)+pa("M50 58Q20 62 14 36Q44 30 50 58Z",mix(c,.3),c)+pa("M50 46Q80 50 88 24Q56 16 50 46Z",mix(c,.15),c)+ci(50,28,9,"#f2c94c","#c9a22f"));

add("rbc","Red blood cell",C,"#cc4b4b",c=>el(50,50,44,36,c,c)+el(50,50,22,17,mix(c,-.18),c));
add("lymphocyte","Lymphocyte",C,"#5b74c9",c=>ci(50,50,44,mix(c,.7),c,4)+ci(47,52,31,mix(c,.1),c));
add("neutrophil","Neutrophil",C,"#9a6bb5",c=>ci(50,50,44,mix(c,.8),c,4)+ln("M34 38Q64 24 66 48T40 66",mix(c,.1),5)+ci(34,38,13,c)+ci(65,48,12,c)+ci(41,66,12,c)+[[22,56],[56,78],[74,68],[54,18],[24,26]].map(p=>ci(p[0],p[1],2.5,mix(c,-.3))).join(""));
add("neuron","Neuron",C,"#d6804f",c=>ln("M28 32L8 14M28 32L6 40M28 32L34 6M28 32L10 56M28 32L52 16",c,4)+ln("M30 34Q52 62 78 74",c,6)+ln("M78 74L94 70M78 74L92 88M78 74L76 94",c,4)+ci(28,32,15,mix(c,.35),c,3)+ci(28,32,6,mix(c,-.3)));
add("er","Endoplasmic reticulum",C,"#6aa6c8",c=>ln("M14 24Q50 6 86 24M10 42Q50 22 90 42M14 62Q50 42 86 62M20 80Q50 64 80 80",c,10)+[[24,22],[50,16],[74,22],[32,36],[66,34],[50,52],[26,60],[76,58]].map(p=>ci(p[0],p[1]-6,3,mix(c,-.45))).join(""));
add("golgi","Golgi body",C,"#d97fa6",c=>ln("M16 24Q50 44 84 24M12 42Q50 62 88 42M18 60Q50 78 82 60M28 78Q50 90 72 78",c,10)+ci(92,64,6,c)+ci(84,80,4,c)+ci(8,62,5,c));
add("ribosome","Ribosome",C,"#8c7a6b",c=>el(50,36,34,26,mix(c,.3),c)+el(50,72,40,16,c,c));
add("vesicle","Vesicle",C,"#e0a43a",c=>ci(50,50,42,mix(c,.75),c,7)+ci(38,40,7,c)+ci(62,52,8,c)+ci(44,66,6,c));
add("liposome","Liposome",P,"#4a90c2",c=>{let s=ci(50,50,26,mix(c,.8));for(let i=0;i<24;i++){const a=i*Math.PI/12,f=r=>[(50+Math.cos(a)*r).toFixed(1),(50+Math.sin(a)*r).toFixed(1)],o=f(43),i2=f(27),m1=f(39),m2=f(31);s+=ln(`M${m1}L${m2}`,"#b9c2cc",2)+ci(o[0],o[1],4.5,c)+ci(i2[0],i2[1],3,c)}return s});
add("nanoparticle","Nanoparticle",P,"#7f8c9a",c=>ci(50,50,30,c,c)+ci(40,40,9,mix(c,.55))+[0,1,2,3,4,5,6,7].map(i=>{const a=i*Math.PI/4;return ln(`M${50+Math.cos(a)*30} ${50+Math.sin(a)*30}q${Math.cos(a+1)*10} ${Math.sin(a+1)*10} ${Math.cos(a)*16} ${Math.sin(a)*16}`,"#c4457a",3)}).join(""));

add("enzyme","Enzyme",M,"#3f9bb0",c=>pa("M50 8C80 8 94 28 92 52C90 80 70 94 46 92C20 90 6 72 8 48C10 22 28 8 44 12L40 36L60 40L66 12C62 9 56 8 50 8Z",mix(c,.25),c));
add("ligand","Drug molecule",M,"#e0592e",c=>pa("M34 14L66 14L60 46L40 46Z",c,c)+ci(50,66,20,mix(c,.3),c,3));
add("gpcr","GPCR (7 helices)",M,"#7a62b8",c=>{let s=`<rect x="2" y="30" width="96" height="40" fill="#e5e8ec"/>`;for(let i=0;i<7;i++)s+=`<rect x="${8+i*12.4}" y="24" width="10" height="52" rx="5" fill="${i%2?mix(c,.25):c}" ${st(c,1.5)}/>`;return s+ln("M13 24q6-16 12 0M37 24q6-16 12 0M63 24q6-16 12 0M25 76q6 16 12 0M50 76q6 16 12 0M75 76q6 16 12 0M13 76q-8 10 -6 18M87 24q8-10 6-18",c,2.5)});
add("channel","Ion channel",M,"#2f8f83",c=>{let s="";for(let x=6;x<100;x+=11)s+=ci(x,34,5,"#c9ced6")+ci(x,66,5,"#c9ced6")+ln(`M${x} 38V62`,"#c9ced6",2);return s+pa("M24 18Q44 12 44 30V70Q44 88 24 82Q18 50 24 18Z",c,c)+pa("M76 18Q56 12 56 30V70Q56 88 76 82Q82 50 76 18Z",c,c)+ci(50,12,6,"#f2c94c","#c9a22f")});
add("mrna","mRNA",M,"#d0742f",c=>ln("M4 40q12-18 24 0t24 0t24 0t22 0",c,5)+[12,22,32,42,52,62,72,82,92].map((x,i)=>ln(`M${x} ${i%2?48:44}v20`,mix(c,i%3?.35:-.2),4)).join(""));
add("plasmid","Plasmid",M,"#4b7bd1",c=>ci(50,50,36,"none",c,0)+`<circle cx="50" cy="50" r="36" fill="none" stroke="${c}" stroke-width="7"/>`+ln("M50 14A36 36 0 0 1 84 38","#e08a2e",9)+ln("M20 70A36 36 0 0 0 46 86","#5a9e3f",9));
add("chromosome","Chromosome",M,"#8a5fb0",c=>ln("M28 12Q38 38 50 50Q62 62 72 88M72 12Q62 38 50 50Q38 62 28 88",c,15)+ci(50,50,6,mix(c,-.35)));
add("benzene","Benzene ring",L,"#26323d",c=>ln("M50 8L86 29V71L50 92L14 71V29Z",c,4)+ln("M50 18L77 34M77 66L50 82M23 66V34",c,4));

add("syringe","Syringe",P,"#5aa9d6",c=>`<g transform="rotate(45 50 50)"><rect x="38" y="24" width="24" height="46" fill="#fff" ${st(GL)}/><rect x="40" y="44" width="20" height="24" fill="${c}"/>`+ln("M50 24V6M38 6h24M32 70h36M50 70v10M50 80v18",GL,3.5)+"</g>");
add("vial","Vial",P,"#5ab0a0",c=>`<rect x="26" y="26" width="48" height="68" rx="7" fill="#fff" ${st(GL,3.5)}/><rect x="29" y="56" width="42" height="35" rx="4" fill="${mix(c,.3)}"/><rect x="32" y="8" width="36" height="14" rx="3" fill="${c}" ${st(c)}/>`+ln("M36 22v4M64 22v4",GL,3));
add("bottle","Medicine bottle",P,"#c98a3a",c=>`<rect x="22" y="28" width="56" height="66" rx="10" fill="${mix(c,.2)}" ${st(c)}/><rect x="30" y="8" width="40" height="20" rx="3" fill="#f4f6f8" ${st(GL)}/><rect x="28" y="46" width="44" height="30" fill="#fff"/>`+ln("M50 52v18M41 61h18","#d9534f",6));
add("ointment","Ointment tube",P,"#7aa7d9",c=>pa("M26 14H74L66 76H34Z",mix(c,.35),c)+ln("M26 14h48",GL,6)+`<rect x="40" y="76" width="20" height="14" fill="${c}" ${st(c)}/>`);

add("petri","Petri dish",L,"#d9b64c",c=>el(50,58,45,24,"#f4f6f8",GL)+el(50,54,39,19,mix(c,.55),c)+[[34,52,5],[55,48,3],[66,58,6],[46,62,4],[30,62,2.5]].map(p=>ci(p[0],p[1],p[2],mix(c,-.15))).join(""));
add("pipette","Micropipette",L,"#3a6fc4",c=>`<g transform="rotate(35 50 50)"><rect x="40" y="18" width="20" height="40" rx="6" fill="${c}" ${st(c)}/><rect x="45" y="4" width="10" height="14" rx="3" fill="${mix(c,.4)}" ${st(c)}/>`+pa("M44 58H56L52 96H48Z","#f4f6f8",GL,2.5)+"</g>");
add("microscope","Microscope",L,"#4a6075",c=>ln("M18 92h66M34 92V76Q74 72 72 44Q70 26 54 22",c,9)+`<g transform="rotate(-28 44 34)"><rect x="35" y="6" width="18" height="46" rx="4" fill="${mix(c,.35)}" ${st(c)}/><rect x="39" y="52" width="10" height="9" fill="${c}"/></g>`+ln("M22 70h34",c,6));
add("microplate","Microplate",L,"#c4457a",c=>{let s=`<rect x="4" y="20" width="92" height="60" rx="5" fill="#f4f6f8" ${st(GL)}/>`;for(let r=0;r<4;r++)for(let k=0;k<6;k++)s+=ci(15+k*14,29+r*14,5,mix(c,Math.min(.85,(k+r)*.1)),GL,1);return s});
add("eppendorf","Microtube",L,"#e0a43a",c=>pa("M32 22H68V58L54 94Q50 98 46 94L32 58Z","#fff",GL)+`<path d="M34 54H66L53 90Q50 94 47 90Z" fill="${mix(c,.2)}"/>`+ln("M28 22h44M68 20q16-14-10-14H36v10",GL,3.5));
add("rbflask","Round-bottom flask",L,"#e0592e",c=>`<path d="M20 66A30 30 0 0 0 80 66Z" fill="${mix(c,.3)}"/>`+ln("M42 8V36A30 30 0 1 0 58 36V8M36 8h28",GL,3.5));
add("funnel","Separating funnel",L,"#8bbf4a",c=>`<path d="M30 40Q38 62 46 68H54Q62 62 70 40Z" fill="${mix(c,.25)}"/>`+pa("M44 14Q20 24 30 44Q38 62 46 68V78H54V68Q62 62 70 44Q80 24 56 14Z","none",GL,3.5)+ln("M44 14V6h12v8M40 78h20M50 78v18",GL,3.5));
add("burette","Burette",L,"#3a9bd9",c=>`<rect x="43" y="22" width="14" height="52" fill="${mix(c,.35)}"/>`+ln("M43 4V74L48 84V94M57 4V74L52 84V94M36 82h28",GL,3)+[14,24,34,44,54,64].map(y=>ln(`M43 ${y}h6`,GL,2)).join(""));
add("burner","Bunsen burner",L,"#3a7bd5",c=>pa("M50 4Q72 30 62 44Q58 52 50 52Q40 52 38 44Q30 30 50 4Z",mix(c,.35),c)+`<rect x="43" y="52" width="14" height="34" fill="#aab4be" ${st(GL)}/>`+ln("M26 92h48M43 76H12",GL,6));
add("balance","Analytical balance",L,"#7b8794",c=>`<rect x="10" y="62" width="80" height="30" rx="6" fill="${c}" ${st(c)}/><rect x="40" y="71" width="36" height="13" fill="#d7f3df"/>`+ln("M22 54h56M50 54v8",GL,6)+ln("M18 62V8h64v54",GL,2));
add("centrifuge","Centrifuge",L,"#6b8cae",c=>`<rect x="8" y="42" width="84" height="48" rx="10" fill="${mix(c,.3)}" ${st(c)}/>`+el(50,40,38,15,"#f4f6f8",c)+ci(50,40,6,c)+ln("M50 40L26 36M50 40L74 36M50 40L50 52",c,4)+ci(28,72,6,"#fff",c)+ln("M46 72h30",c,5));
add("chromatograph","HPLC system",L,"#51708a",c=>[8,32,56].map(y=>`<rect x="6" y="${y}" width="50" height="22" rx="3" fill="${mix(c,.45)}" ${st(c,2)}/>`+ci(14,y+11,3,"#7ed957")).join("")+`<rect x="6" y="80" width="50" height="12" fill="${c}"/><rect x="62" y="26" width="34" height="28" fill="#fff" ${st(GL,2.5)}/>`+ln("M66 48h6l4-16l4 16h4l3-8l3 8h2","#d9534f",2));

add("human","Human",A,"#5b86b8",c=>ci(50,18,13,c)+pa("M34 34H66Q74 36 76 48L80 66H71L66 50V94H55V68H45V94H34V50L29 66H20L24 48Q26 36 34 34Z",c,c,2));
add("heart","Heart",A,"#c94c4c",c=>pa("M50 90C18 68 8 50 10 34C13 14 40 12 50 30C60 12 87 14 90 34C92 50 82 68 50 90Z",c,c)+ln("M50 30V12M50 18q12-8 22-4",mix(c,-.25),7));
add("liver","Liver",A,"#a5523f",c=>pa("M6 40Q20 18 60 24Q94 26 94 40Q86 58 58 62Q44 66 30 82Q8 72 6 40Z",c,c)+ln("M52 24Q46 44 56 62",mix(c,-.3),3));
add("kidney","Kidney",A,"#a8485a",c=>pa("M56 8C84 10 94 36 88 62C82 90 52 100 38 84C28 72 50 64 50 50C50 36 28 30 36 18Q42 8 56 8Z",c,c)+ln("M50 50Q30 52 24 94","#e0c27a",6));
add("brain","Brain",A,"#d98ba0",c=>pa("M30 20Q42 6 58 14Q80 12 86 32Q98 44 88 58Q88 76 68 74Q62 86 48 78Q28 84 22 68Q4 62 12 44Q8 26 30 20Z",mix(c,.2),c)+ln("M28 38q14-12 22 2t22-4M24 56q12 12 24 0t30 6M48 16q-8 12 4 22",mix(c,-.25),3));
add("lungs","Lungs",A,"#d9808a",c=>pa("M42 36Q20 24 12 54Q4 88 18 90Q42 86 42 70Z",c,c)+pa("M58 36Q80 24 88 54Q96 88 82 90Q58 86 58 70Z",c,c)+ln("M50 6V44L36 58M50 44L64 58","#8a97a5",5));
add("stomach","Stomach",A,"#d98a6c",c=>pa("M44 6H56V26Q92 24 88 58Q82 92 44 88Q22 86 12 94L8 82Q24 70 40 72Q58 74 58 58Q56 46 44 44Z",c,c));
add("skin","Skin section",A,"#e3a985",c=>`<rect x="4" y="22" width="92" height="14" fill="${mix(c,-.15)}"/><rect x="4" y="36" width="92" height="34" fill="${c}"/><rect x="4" y="70" width="92" height="22" fill="#f4dd8c"/>`+ln("M30 62Q28 30 24 6M66 64Q70 34 78 10",GL,3)+ci(30,62,5,mix(c,-.4))+ci(66,64,5,mix(c,-.4))+[14,34,54,74,88].map(x=>ci(x,82,6,"#efcf62")).join(""));
add("rat","Rat",A,"#e9e4de",c=>ln("M22 68C0 60 2 90 30 90H60","#d99a9a",3.5)+pa("M20 68C20 40 50 36 66 48L96 66Q96 72 86 73L70 76Q56 82 40 80Q22 80 20 68Z",c,"#8d857c",2.5)+ci(66,44,9,"#e9b4b4","#8d857c")+ci(82,60,3,"#b03030")+ln("M38 80v7h8M68 77v8h8","#d99a9a",4));
})();
