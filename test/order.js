// erzeugt die Reihenfolge der 169 Starthände: Mittel aus Gewinnchance gegen 1 und gegen 3 beliebige Hände
const fs=require('fs'),f=__dirname+'/../engine.js',P=require(f);let L=[];
const seen=new Set();P.COMBO.forEach((c,i)=>{const k=P.CKEY[i];if(seen.has(k))return;seen.add(k);const e1=P.equity(c,[],[null],40000),e3=P.equity(c,[],[null,null,null],40000);L.push([k,e1+1.6*e3])});
L.sort((a,b)=>b[1]-a[1]);const o=L.map(x=>x[0]).join(' ');let s=fs.readFileSync(f,'utf8');s=s.replace(/const ORDER = '[^']*'/,`const ORDER = '${o}'`);fs.writeFileSync(f,s);console.log(o)
