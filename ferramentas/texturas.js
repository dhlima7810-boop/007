const {chromium}=require('/opt/node-tools/node_modules/playwright');const fs=require('fs');
const S={calabresa:['Calabresa II','calabresa coberta com mussarela'],marguerita:['Marguerita','mussarela, manjericão e rodelas de tomate'],portuguesa:['Portuguesa','presunto, ovos, cebola e mussarela'],sensacao:['Sensação','chocolate derretido com morango picado']};
(async()=>{const b=await chromium.launch();const p=await b.newPage();await p.goto('http://localhost:8111/privacidade.html');await p.addScriptTag({path:'../assets/js/pizza.js'});
for(const [k,a] of Object.entries(S)){const r=await p.evaluate(async a=>{const z=await PizzaPipa.carregar(PizzaPipa.montar(...a));const c=document.createElement('canvas');c.width=c.height=1400;const x=c.getContext('2d');PizzaPipa.pintar(x,z,1);const t=c.toDataURL();
const v=document.createElement('canvas');v.width=v.height=8;const d=x.drawImage.bind(x);x.drawImage=(i,...r)=>{if(i===z.fundo){x.fillStyle='#000';x.filter='none';x.fillRect(0,0,1400,1400);return}x.filter='brightness(0) invert(1) opacity(.75)';x.shadowColor='transparent';d(i,...r)};PizzaPipa.pintar(x,z,1);return [t,c.toDataURL()]},a);
fs.writeFileSync(k+'.png',Buffer.from(r[0].split(',')[1],'base64'));fs.writeFileSync(k+'_h.png',Buffer.from(r[1].split(',')[1],'base64'))}
await b.close()})()
