const kits=[
['Mafalala Piano','Mozpiano',112,890,'#c0fa43','Log drums quentes e shakers soltos para um groove envolvente de Mozpiano.'],
['Chapa Pressure','Pandza',126,690,'#ff562d','Bumbos quebrados, palmas secas e um pulso metálico para a pista de Maputo.'],
['Beira Night','Afro House',122,790,'#aa93ff','Bumbos fundos a quatro tempos com uma linha de percussão afinada.'],
['Inhambane Heat','Marrabenta',118,690,'#57deff','Três bumbos por compasso com espaço para timbalões sincopados.'],
['Matola Bass','Mozpiano',114,890,'#ff8fbb','Log drums graves e ressonantes com hi-hats saltitantes.'],
['Xipa Drive','Pandza',130,750,'#ffbe38','Graves cortados e pratos rápidos com um contratempo seco.']]
const names=['Bumbo','Palma','Prato','Log Drum','Rim','Shaker','Timbalão','Sino']
function hit(i,j,v){
let rate=44100,len=[.5,.31,.12,.78,.15,.21,.44,.39][j],a=new Float32Array(len*rate|0),seed=750+i*100+j*9+v,prev=0
for(let k=0;k<a.length;k++){
let t=k/rate,s=Math.sin,e=Math.exp,w=6.283185*t*(1+i*.035)*2**(v/12),r=(seed=Math.imul(seed,16807)>>>0)/2147483648-1,n=r-prev;prev=r
let f=w*(48+i)+4*(1-e(-50*t)),x
switch(j){
case 0:x=Math.tanh((1.6+i*.25)*s(f))*e(-10*t);break
case 1:x=(r*.55+s(w*194)*.2)*e(-18*t)*(t<.034?(.4+Math.abs(s(t*240))):1);break
case 2:x=n*.33*e(-48*t);break
case 3:x=Math.tanh(1.6*s(w*55+3.5*e(-12*t)*s(w*110))+s(w*110)*.28)*e(-5*t);break
case 4:x=(s(w*490)+s(w*778)+r)*.33*e(-46*t);break
case 5:x=n*.28*e(-24*t)*(1-e(-180*t));break
case 6:x=s(w*127+2*s(w*190)*e(-19*t))*e(-11*t);break
case 7:x=(s(w*615)+s(w*878))*.35*e(-12*t)}
a[k]=x*Math.min(1,k/16,(a.length-k)/450)*.92
}return a}
function mix(i){
let d=44100*15/kits[i][2],buf=new Float32Array(Math.round(d*64)),cache={}
function add(p,j,v=0,g=1){let key=j+'-'+v,a=cache[key]??=hit(i,j,v),start=Math.round(p*d)
for(let k=0;k<a.length;k++)buf[(start+k)%buf.length]+=a[k]*g}
for(let b=0;b<64;b+=16){
for(let t of [[0,4,8,12],[0,3,7,10,14],[0,4,8,12],[0,4,8],[0,4,8,12],[0,6,9,14]][i])add(b+t,0,0,.73)
for(let t=0;t<16;t++){if(t%4==2)add(b+t,2,3,.76);if(t%2||i==0)add(b+t+.1,5,t%3,.23+t%4*.08)}
for(let t of [4,12])add(b+t+.06,1,2,.7)
for(let t of [[3,6,10,13],[2,8,12],[3,7,10,15],[6,10,13],[2,5,7,11,14],[3,7,12]][i])add(b+t,3,[0,3,7,0][(t+b/16)%4],.68)
add(b+7,4,1,.55);add(b+14,6,3,.52);if(b%32)add(b+15,7,0,.34)}
return buf.map(x=>Math.tanh(x)*.91)}
if(typeof module!='undefined')module.exports={kits,hit,mix,names}
