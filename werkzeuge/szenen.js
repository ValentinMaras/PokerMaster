// Erzeugt szenen.js: rechnet für jede Szene den Wert jeder Antwort gegen eine angenommene Range aus.
// node werkzeuge/szenen.js          prüfen und schreiben (bricht ab, wenn die angegebene Lösung nicht die beste ist)
// node werkzeuge/szenen.js --nur    nur Tabelle zeigen
// Vereinfachung: Nach der Entscheidung wird nicht mehr gesetzt, offene Karten kommen noch.
const P=require('../engine.js'),fs=require('fs'),{cards,evalN,catOf,COMBO,CKEY,CH}=P;
const rk=c=>c>>2;
function cls(h,b){const all=[...b,...h],v=evalN(all),c=catOf(v),bv=b.length>=5?evalN(b):0;if(b.length>=5&&v===bv)return miss(h,b)?'md':'air';
 const bp=new Set(b.map(rk)).size<b.length,t=Math.max(...b.map(rk));
 if(c>=6)return'fh';if(c===5)return'fl';if(c===4)return'str';if(c===3)return'set';
 const f=b.length<5&&fdr(h,b),o=b.length<5&&P.drawOutsFast(h,b)===8;let p='';
 if(rk(h[0])===rk(h[1]))p=rk(h[0])>t?'op':'mp';else{const hit=h.filter(x=>b.some(y=>rk(y)===rk(x)));if(hit.length===2&&!bp)return'2p';if(hit.length){const x=hit.reduce((a,q)=>rk(q)>rk(a)?q:a),k=h.find(q=>q!==x);p=rk(x)===t?rk(k)>=9||rk(k)>t?'tpg':'tpw':'mp'}}
 if(p&&p!=='mp')return p;if(f)return'fd';if(o)return'oe';if(p)return p;if(b.length===5&&miss(h,b))return'md';
 if(b.length<5){let m=0;for(const x of all)m|=1<<rk(x);m=m<<1|m>>12&1;for(let i=0;i<10;i++){let n=0;for(let k=0;k<5;k++)n+=m>>i+k&1;if(n===4)return'gs'}}return'air'}
const fdr=(h,b)=>{for(let s=0;s<4;s++){const n=b.filter(c=>(c&3)===s).length,m=h.filter(c=>(c&3)===s).length;if(m===2&&n===2||m===1&&n===3)return true}return false};
const miss=(h,b)=>b.length===5&&(fdr(h,b.slice(0,3))||fdr(h,b.slice(0,4))||P.drawOutsFast(h,b.slice(0,3))===8||P.drawOutsFast(h,b.slice(0,4))===8);
// Wie oft ein Gegner auf einen Einsatz (Anteil am Pot) weiterspielt
const stark={fh:1,fl:1,str:1,set:1,'2p':1};
function weiter(typ,s,river,raise){const z=s<=.5?0:s<=.85?1:2,T=typ==='paar'?{op:[1,1,1],tpg:[1,1,1],tpw:[1.25,1.25,1.25],mp:[1.25,1.25,1.25],fd:[1,1,.8],oe:[1,1,.8],gs:[.6,.3,.1],air:[0,0,0],md:[0,0,0]}:typ==='klebt'?{op:[1,1,1],tpg:[1,1,1],tpw:[1,1,.9],mp:[.95,.85,.6],fd:[1,1,.95],oe:[1,1,.9],gs:[.9,.7,.4],air:[.45,.2,.08],md:[.12,.05,.02]}:typ==='eng'?{op:[1,1,.9],tpg:[1,.9,.65],tpw:[.85,.55,.25],mp:[.5,.2,.06],fd:[.95,.75,.45],oe:[.9,.65,.35],gs:[.35,.1,0],air:[.05,0,0],md:[0,0,0]}:{op:[1,1,1],tpg:[1,1,.85],tpw:[1,.8,.55],mp:[.75,.45,.2],fd:[1,.9,.65],oe:[1,.9,.6],gs:[.6,.25,.05],air:[.15,.04,0],md:[.03,.02,0]};
 const o={...stark};for(const k in T)o[k]=T[k][z]*(river&&(k==='mp'||k==='tpw')?.8:1);if(raise)Object.assign(o,typ==='klebt'?{op:1,tpg:.95,tpw:.7,mp:.3,fd:.95,oe:.85,gs:.2,air:0,md:0}:{op:.85,tpg:.6,tpw:.25,mp:.05,fd:.7,oe:.5,gs:.05,air:0,md:0});return o}
const G={bbL:CH.bbL.c,bbE:CH.bbE.c,BTN:CH.BTN.r,CO:CH.CO.r,UTG:CH.UTG.r,HJ:CH.HJ.r,vsE:CH.vsE.c,alle:'22+,A2s+,K2s+,Q2s+,J5s+,T6s+,96s+,85s+,75s+,64s+,54s,A2o+,K7o+,Q8o+,J8o+,T8o+,98o'};
const W=(s)=>{const o={};for(const t of s.split(',')){const[k,v]=t.split(':');o[k]=v?+v:1}return o};
function range(sz,h,b){const set=P.parse(G[sz.R]||sz.R),w=sz.w?W(sz.w):null,o=new Float64Array(1326),c=Array(1326),dead=new Set([...h,...b]);for(let i=0;i<1326;i++){const[x,y]=COMBO[i];if(dead.has(x)||dead.has(y)||!set.has(CKEY[i]))continue;c[i]=cls([x,y],b);o[i]=w?w[c[i]]||0:1}return{o,c}}
const sum=a=>a.reduce((x,y)=>x+y,0);
let seed=7;const rnd=()=>{seed=seed*1664525+1013904223>>>0;return seed/4294967296};
function rechne(sz){const h=cards(sz.h),b=cards(sz.b),{o,c}=range(sz,h,b),n=60000,eq=P.equity(h,b,[o],n,rnd),tot=sum(o),mix={};for(let i=0;i<1326;i++)if(o[i])mix[c[i]]=(mix[c[i]]||0)+o[i]/tot;
 const ev=sz.o.map(([l,a,x])=>{if(a==='f')return 0;if(a==='c')return eq*(sz.P+sz.tc)-sz.tc;const s=(x-sz.tc)/(sz.P+sz.tc),k=weiter(sz.typ,s,b.length===5,sz.tc>0),q=o.map((v,i)=>v*(k[c[i]]||0)),f=1-sum(q)/tot,e=P.equity(h,b,[q],n,rnd);return f*sz.P+(1-f)*(e*(sz.P+2*x-sz.tc)-x)});return{eq,ev,mix,req:sz.tc/(sz.P+sz.tc)}}
module.exports={rechne,cls};
if(require.main===module){const L=require('./szenen-quelle.js'),nur=process.argv.includes('--nur');let bad=0;const ids=new Set;const out=L.map(z=>{const q=rechne({typ:'normal',tc:0,...z}),m=Math.max(...q.ev),best=q.ev.indexOf(m),sec=Math.max(...q.ev.filter((_,i)=>i!==best)),ok=best===z.r&&m-sec>=.03*z.P;if(!ok||ids.has(z.id))bad++;ids.add(z.id);
 console.log(ok?'  ':'!!',z.id.padEnd(4),z.h,'|',z.b.padEnd(14),'P'+z.P,'tc'+(z.tc||0),'eq',(q.eq*100).toFixed(0),z.tc?'req '+(q.req*100).toFixed(0):'',z.o.map(([l],i)=>(i===z.r?'*':'')+l+'='+q.ev[i].toFixed(0)).join(' '),nur?JSON.stringify(Object.fromEntries(Object.entries(q.mix).map(([k,v])=>[k,+v.toFixed(2)]))):'');
 const nb=P.cards(z.b).length,pos=x=>x;return{id:z.id,th:z.th,p:z.p,g:z.g,typ:z.typ||'normal',h:z.h,b:z.b,P:z.P,tc:z.tc||0,v:z.v,o:z.o.map(x=>x[0]),r:z.r,ev:q.ev.map(x=>Math.round(x/5)*5),eq:Math.round(q.eq*100),e:z.e}});
 console.log(out.length,'Szenen,',bad,'Probleme');if(!nur){if(bad)process.exit(1);fs.writeFileSync(__dirname+'/../szenen.js','// Erzeugt mit werkzeuge/szenen.js, nicht von Hand ändern.\nconst SZENEN = [\n'+out.map(x=>JSON.stringify(x)).join(',\n')+'\n];\nif (typeof module !== \'undefined\') module.exports = SZENEN;\n')}}
