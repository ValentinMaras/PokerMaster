const P=require('../engine.js'),A=require('assert'),{cards,evalN,catOf,Hand,handName}=P;
// alle 2.598.960 Fünferhände: bekannte Häufigkeiten
{const c=Array(9).fill(0),h=[0,0,0,0,0];for(let a=0;a<52;a++)for(let b=a+1;b<52;b++)for(let d=b+1;d<52;d++)for(let e=d+1;e<52;e++)for(let f=e+1;f<52;f++){h[0]=a;h[1]=b;h[2]=d;h[3]=e;h[4]=f;c[catOf(evalN(h))]++}
A.deepEqual(c,[1302540,1098240,123552,54912,10200,5108,3744,624,40]);console.log('5er ok')}
// 7 Karten = bestes aus 21 Fünfern
for(let t=0;t<60000;t++){const s=P.shuffle(P.deck()).slice(0,7);let m=0;for(let i=0;i<7;i++)for(let j=i+1;j<7;j++)m=Math.max(m,evalN(s.filter((_,k)=>k!==i&&k!==j)));A.equal(evalN(s),m);const b=P.best5(s);A.equal(b.length,5);A.equal(evalN(b),m)}
console.log('7er ok');
const eq=(a,b,n=200000)=>{const w=new Float64Array(1326);const[c,d]=cards(b);w[P.cid[c*52+d]]=1;return P.equity(cards(a),[],[w],n)};
const exact=(a,b)=>{const A1=cards(a),B1=cards(b),d=P.deck([...A1,...B1]),n=d.length;let w=0,t=0;const h=Array(7),g=Array(7);h[5]=A1[0];h[6]=A1[1];g[5]=B1[0];g[6]=B1[1];for(let i=0;i<n;i++)for(let j=i+1;j<n;j++)for(let k=j+1;k<n;k++)for(let l=k+1;l<n;l++)for(let m=l+1;m<n;m++){h[0]=g[0]=d[i];h[1]=g[1]=d[j];h[2]=g[2]=d[k];h[3]=g[3]=d[l];h[4]=g[4]=d[m];const x=evalN(h),y=evalN(g);w+=x>y?1:x===y?.5:0;t++}return w/t};
for(const[a,b]of[['As Ah','Ks Kh'],['As Ks','Qh Qd'],['As Kd','2h 2c'],['Js Ts','Ah Kd']]){const x=exact(a,b),e=eq(a,b);console.log(a,b,e.toFixed(4),'exakt',x.toFixed(4));A(Math.abs(e-x)<.005)}
A(Math.abs(P.equity(cards('As Ah'),[],[null],100000)-.852)<.01);
A.equal(Object.keys(P.PCT).length,169);for(const k in P.CH)console.log(k,P.CH[k].pct.toFixed(1)+'%',[...P.CH[k].R].filter(x=>P.CH[k].C.has(x)));
// Seitentöpfe: 100 / 300 / 1000 all-in
{const h=new Hand([100,300,1000,1000,1000,1000],0);// BTN0 SB1 BB2 UTG3
h.hole[0]=cards('As Ah');h.hole[1]=cards('Ks Kh');h.hole[2]=cards('Qs Qh');h.d=cards('2c 3d 7h 8c Jd').reverse();
h.act('f');h.act('f');h.act('f');h.act('r',100);h.act('r',300);h.act('r',1000);A(h.over);A.deepEqual(h.stack.slice(0,3),[300,400,700]);}
// zu kleines All-in eröffnet das Erhöhen nicht neu
{const h=new Hand([1000,1000,1000,1000,250,1000],0);h.act('r',200);h.act('r',250);h.act('f');h.act('f');h.act('f');h.act('f');A.equal(h.turn,3);A(!h.canRaise());A.equal(h.toCall(),50);h.act('c');A(h.over);}
// BB hat Option
{const h=new Hand(Array(6).fill(1000),0);for(let i=0;i<5;i++)h.act('c');A.equal(h.turn,2);A(h.canRaise());h.act('c');A.equal(h.street,1);A.equal(h.turn,1)}
// Zufallspartien: Chips bleiben erhalten
for(let g=0;g<40000;g++){const st=Array.from({length:6},()=>1+Math.random()*600|0),h=new Hand(st,g%6);h.track=()=>{};let n=0;while(!h.over){A(n++<300);A(h.stack[h.turn]>0);const u=Math.random();u<.2?h.act('f'):u<.65?h.act('c'):h.act('r',h.minTo()+Math.random()*200)}A.equal(h.stack.reduce((a,b)=>a+b),st.reduce((a,b)=>a+b));A(h.stack.every(x=>x>=0))}
console.log('Ablauf ok');
for(let i=0;i<1500;i++){let t=P.outsTask(i%2?3:4);A(t.outs.length===t.fl+t.st,JSON.stringify(t));P.duel();P.callTask();P.startTask(Object.keys(P.CH))}
A(Math.abs(P.hit2(9)-.3497)<.001);console.log('Aufgaben ok');
// Bots gegeneinander
const sty=['eng','solide','solide','wild','klebt','eng'],net=Array(6).fill(0),vp=Array(6).fill(0),pf=Array(6).fill(0);let sd=0,N=6000,t0=Date.now(),mx=0,adv={};
for(let g=0;g<N;g++){const h=new Hand(Array(6).fill(2000),g%6),v=new Set,r=new Set;while(!h.over){const i=h.turn,t=performance.now();const[a,to]=P.bot(h,sty[i]);mx=Math.max(mx,performance.now()-t);if(g<250){const ad=P.advise(h,i,300);A(ad.ok.includes(ad.a));const j=P.judge(ad,a,h.toCall());(adv[sty[i]]??=[0,0,0])[j.g]++;if(h.toCall()===0)A(ad.a!=='f')}const e=h.act(a,to);if(!e.s&&(e.k==='call'||e.k==='raise'))v.add(i);if(!e.s&&e.k==='raise')r.add(i)}h.res.net.forEach((x,i)=>net[i]+=x);v.forEach(i=>vp[i]++);r.forEach(i=>pf[i]++);if(h.res.show)sd++}
sty.forEach((s,i)=>console.log(s,'BB/100',(net[i]/20/N*100).toFixed(0),'VPIP',(vp[i]/N*100).toFixed(0),'PFR',(pf[i]/N*100).toFixed(0)));console.log('Showdown',(sd/N*100).toFixed(0)+'%','ms/Hand',((Date.now()-t0)/N).toFixed(1),'max',mx.toFixed(0),adv);
// spielt der Trainer besser als die Bots?
{let n=0,M=2500;for(let g=0;g<M;g++){const h=new Hand(Array(6).fill(2000),g%6);while(!h.over){if(h.turn===0){const a=P.advise(h,0,400).a;h.act(a,h.street?h.max+(h.pot+h.toCall())*.6:h.raises?h.max*3:50)}else{const[a,to]=P.bot(h,sty[h.turn]);h.act(a,to)}}n+=h.res.net[0]}console.log('Trainer BB/100',(n/20/M*100).toFixed(0))}
