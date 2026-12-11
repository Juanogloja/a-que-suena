'use strict';

const retos = [
 {id:'olas', opts:['Oleaje en la Costa','Lluvia en la Amazonía','Tren por la Sierra'], ok:0, detalle:'El vaivén grave y la espuma que se disipa imitan olas acercándose a la orilla.'},
 {id:'lluvia', opts:['Fiesta andina','Lluvia en la Amazonía','Mercado de Quito'], ok:1, detalle:'Las gotas forman una lluvia continua, con pequeños croares y trinos entre las pausas.'},
 {id:'mercado', opts:['Mercado de Quito','Tren por la Sierra','Oleaje en la Costa'], ok:0, detalle:'Las voces sin palabras y las bolsas que crujen recrean el movimiento de un mercado.'},
 {id:'tren', opts:['Mercado de Quito','Lluvia en la Amazonía','Tren por la Sierra'], ok:2, detalle:'El traqueteo de las ruedas y el silbato recrean un tren de montaña.'},
 {id:'fiesta', opts:['Oleaje en la Costa','Fiesta andina','Lluvia en la Amazonía'], ok:1, detalle:'La melodía de vientos y el pulso del bombo evocan música festiva andina.'}
];
const $=sel=>document.getElementById(sel);
const el=Object.fromEntries(['paso','marcador','reto','escuchar','parar','audioestado','opciones','mensaje','siguiente','copiar','reiniciar','texto','seguir'].map(id=>[id,$(id)]));
let paso=0, aciertos=0, respondido=false, fin=false, iniciado=false, context, audio, solicitud=0;
const cache=new Map();
const tau=Math.PI*2, rate=22050;
const env=(x,d,r=.12)=>x<=0||x>=d?0:Math.min(1,x/r,(d-x)/r);
function synth(id){
 const count=rate*6, samples=new Float32Array(count);let seed=14321, brown=0, smooth=0;
 const notes=[392,440,523.25,587.33,523.25,440,392,330,392,440,523.25,440];
 for(let i=0;i<count;i++){
  seed=(1664525*seed+1013904223)>>>0;
  const n=seed/2147483648-1,t=i/rate;
  brown=.96*brown+.04*n; smooth=.72*smooth+.28*n;
  let v=0;
  if(id==='olas'){
   const wave=(.5+.5*Math.sin(tau*(t*.37-.18)))**2;
   v=(.3*brown+.12*smooth)*(.12+1.6*wave)+.06*n*wave;
  }else if(id==='lluvia'){
   v=n*.11 + smooth*.18;
   const chirp=(t+.24)%1.12, frog=(t+.5)%1.91;
   v+=.09*env(chirp,.22,.025)*Math.sin(tau*(2400*chirp+1250*chirp*chirp));
   v+=.13*env(frog,.37,.035)*Math.sin(tau*210*frog)*(.5+.5*Math.sin(tau*23*frog));
   v+=.14*n*env((t+(i%29)*.0009)%.18,.017,.004);
  }else if(id==='mercado'){
   for(let k=0;k<5;k++){
    const f=86+28*k+9*Math.sin(tau*(.63+k*.13)*t), s=tau*f*t;
    const g=(.5+.5*Math.sin(tau*(1.63+.43*k)*t+k*3))**3;
    v+=.035*g*(Math.sin(s)+.48*Math.sin(2*s)+.25*Math.sin(5*s))*(.75+.25*Math.cos(6*t+k));
   }
   v+=.09*smooth+.14*n*env((t+.07)%1.09,.14,.02);
  }else if(id==='tren'){
   const click=t%(.235-.012*t);
   v=.12*brown+.24*env(click,.035,.006)*(.8*Math.sin(tau*95*t)+.5*n);
   const z=t-2.25;
   v+=.26*env(z,1.53,.22)*(.68*Math.sin(tau*420*t)+.32*Math.sin(tau*535*t));
  }else{
   const p=t% .5, f=notes[Math.floor(t*2)%notes.length];
   const tone=tau*f*p+.22*Math.sin(tau*4.7*p);
   v=.24*env(p,.46,.055)*(Math.sin(tone)+.24*Math.sin(2*tone)+.10*n);
   const b=t% .5;
   v+=.18*Math.exp(-b*24)*Math.sin(tau*95*b)*env(b,.5,.009);
  }
  samples[i]=Math.max(-.95,Math.min(.95,v*env(t,6,.12)));
 }
 return samples;
}
function stopAudio(show=false){
 ++solicitud;
 if(audio){audio.onended=null;try{audio.stop();}catch{} audio=null;}
 el.parar.disabled=true;
 if(show)el.audioestado.textContent='Audio detenido.';
}
async function play(){
 if(fin)return;
 stopAudio();
 const peticion=solicitud;
 try{
  const AudioEngine=window.AudioContext||window.webkitAudioContext;
  if(!AudioEngine)throw new Error('Audio no compatible');
  context ||= new AudioEngine();
  if(context.state==='suspended')await context.resume();
  if(peticion!==solicitud)return;
  const id=retos[paso].id;
  if(!cache.has(id)){
   const sample=synth(id),buffer=context.createBuffer(1,sample.length,rate);
   buffer.copyToChannel(sample,0);cache.set(id,buffer);
  }
  const src=context.createBufferSource();
  src.buffer=cache.get(id);src.connect(context.destination);
  src.onended=()=>{if(audio===src){audio=null;el.parar.disabled=true;el.audioestado.textContent='Fin de la pista. Puedes escucharla otra vez.';}};
  src.start();audio=src;iniciado=true;
  el.parar.disabled=false;el.audioestado.textContent='Reproduciendo: 6 segundos.';
 }catch{el.audioestado.textContent='No se pudo iniciar el audio. Comprueba el volumen o prueba otro navegador.';}
}
function draw(focus=false){
 const n=retos[paso];
 respondido=false;iniciado=false;
 el.paso.textContent='Reto '+(paso+1)+' de '+retos.length;
 el.marcador.textContent=aciertos+(aciertos===1?' acierto':' aciertos');
 el.reto.textContent='Elige el paisaje sonoro';
 el.mensaje.textContent='';el.audioestado.textContent='';
 el.escuchar.disabled=false;el.siguiente.hidden=true;el.copiar.hidden=true;el.reiniciar.hidden=true;el.texto.hidden=true;el.seguir.hidden=true;
 el.opciones.replaceChildren(...n.opts.map((op,i)=>{
  const b=document.createElement('button');b.type='button';b.textContent=(i+1)+'. '+op;b.addEventListener('click',()=>answer(i));return b;
 }));
 if(focus)el.reto.focus();
}
function answer(i){
 if(respondido||fin)return;
 if(!iniciado){el.mensaje.textContent='Escucha la pista antes de elegir.';el.escuchar.focus();return;}
 const n=retos[paso], correct=i===n.ok;
 respondido=true;if(correct)aciertos++;
 el.marcador.textContent=aciertos+(aciertos===1?' acierto':' aciertos');
 el.opciones.querySelectorAll('button').forEach((b,j)=>{b.disabled=true;if(j===n.ok)b.classList.add('correct');if(j===i&&!correct)b.classList.add('wrong');});
 el.mensaje.textContent=(correct?'¡Correcto! ':'Era '+n.opts[n.ok]+'. ')+n.detalle;
 el.siguiente.textContent=paso+1===retos.length?'Ver resultado':'Siguiente reto';el.siguiente.hidden=false;el.siguiente.focus();
}
function next(){
 if(!respondido)return;
 stopAudio();
 if(paso+1<retos.length){paso++;draw(true);return;}
 fin=true;el.reto.textContent='Adivinaste '+aciertos+' de '+retos.length;el.paso.textContent='Ronda completa';el.audioestado.textContent='';
 el.escuchar.disabled=true;el.opciones.replaceChildren();el.siguiente.hidden=true;el.copiar.hidden=false;el.reiniciar.hidden=false;el.seguir.hidden=false;
 el.mensaje.textContent='¿Quién de tus amigos reconoce más sonidos?';el.reto.focus();
}
function reset(){stopAudio();paso=0;aciertos=0;fin=false;draw(true);}
async function copy(){
 const texto='¿A qué suena? · Juano Labs. Adiviné '+aciertos+' de '+retos.length+' paisajes sonoros inspirados en Ecuador. ¿Cuántos reconoces tú? @diegx_xd_gl';
 try{await navigator.clipboard.writeText(texto);el.mensaje.textContent='Resultado copiado.';}
 catch{el.texto.hidden=false;el.texto.value=texto;el.texto.select();el.mensaje.textContent='Seleccioné el resultado para que puedas copiarlo.';}
}
el.escuchar.addEventListener('click',play);el.parar.addEventListener('click',()=>stopAudio(true));
el.siguiente.addEventListener('click',next);el.copiar.addEventListener('click',copy);el.reiniciar.addEventListener('click',reset);
document.addEventListener('keydown',e=>{
 if(e.altKey||e.ctrlKey||e.metaKey||e.repeat||['TEXTAREA','INPUT'].includes(e.target.tagName))return;
 if(e.key.toLowerCase()==='r'&&!fin){e.preventDefault();play();}
 if(/^[123]$/.test(e.key)&&!fin){e.preventDefault();answer(Number(e.key)-1);}
});
draw();
