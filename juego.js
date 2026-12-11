'use strict';

const retos = [
 {id:'olas', opts:['Waves on the coast','Rain in the Amazon','Train through the Andes'], ok:0, detalle:'The low swell and fading hiss imitate waves washing onto the shore.'},
 {id:'lluvia', opts:['Andean celebration','Rain in the Amazon','Quito market'], ok:1, detalle:'Listen for steady raindrops, with faint croaks and chirps in between.'},
 {id:'mercado', opts:['Quito market','Train through the Andes','Waves on the coast'], ok:0, detalle:'Wordless chatter and rustling bags recreate the bustle of a market.'},
 {id:'tren', opts:['Quito market','Rain in the Amazon','Train through the Andes'], ok:2, detalle:'Clattering wheels and a whistle recreate a mountain train.'},
 {id:'fiesta', opts:['Waves on the coast','Andean celebration','Rain in the Amazon'], ok:1, detalle:'The wind melody and bass drum evoke festive Andean music.'}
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
 if(show)el.audioestado.textContent='Audio stopped.';
}
async function play(){
 if(fin)return;
 stopAudio();
 const peticion=solicitud;
 try{
  const AudioEngine=window.AudioContext||window.webkitAudioContext;
  if(!AudioEngine)throw new Error('Audio is not supported');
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
  src.onended=()=>{if(audio===src){audio=null;el.parar.disabled=true;el.audioestado.textContent='End of the clue. You can play it again.';}};
  src.start();audio=src;iniciado=true;
  el.parar.disabled=false;el.audioestado.textContent='Playing a 6-second clue.';
 }catch{el.audioestado.textContent='Audio could not start. Check your volume or try a different browser.';}
}
function draw(focus=false){
 const n=retos[paso];
 respondido=false;iniciado=false;
 el.paso.textContent='Challenge '+(paso+1)+' of '+retos.length;
 el.marcador.textContent=aciertos+' correct';
 el.reto.textContent='Guess the soundscape';
 el.mensaje.textContent='';el.audioestado.textContent='';
 el.escuchar.disabled=false;el.siguiente.hidden=true;el.copiar.hidden=true;el.reiniciar.hidden=true;el.texto.hidden=true;el.seguir.hidden=true;
 el.opciones.replaceChildren(...n.opts.map((op,i)=>{
  const b=document.createElement('button');b.type='button';b.textContent=(i+1)+'. '+op;b.addEventListener('click',()=>answer(i));return b;
 }));
 if(focus)el.reto.focus();
}
function answer(i){
 if(respondido||fin)return;
 if(!iniciado){el.mensaje.textContent='Play the clue before picking an answer.';el.escuchar.focus();return;}
 const n=retos[paso], correct=i===n.ok;
 respondido=true;if(correct)aciertos++;
 el.marcador.textContent=aciertos+' correct';
 el.opciones.querySelectorAll('button').forEach((b,j)=>{b.disabled=true;if(j===n.ok)b.classList.add('correct');if(j===i&&!correct)b.classList.add('wrong');});
 el.mensaje.textContent=(correct?'Correct! ':'The answer was '+n.opts[n.ok]+'. ')+n.detalle;
 el.siguiente.textContent=paso+1===retos.length?'See score':'Next challenge';el.siguiente.hidden=false;el.siguiente.focus();
}
function next(){
 if(!respondido)return;
 stopAudio();
 if(paso+1<retos.length){paso++;draw(true);return;}
 fin=true;el.reto.textContent='You got '+aciertos+' out of '+retos.length;el.paso.textContent='All challenges complete';el.audioestado.textContent='';
 el.escuchar.disabled=true;el.opciones.replaceChildren();el.siguiente.hidden=true;el.copiar.hidden=false;el.reiniciar.hidden=false;el.seguir.hidden=false;
 el.mensaje.textContent='Can your friends recognize more of these sounds?';el.reto.focus();
}
function reset(){stopAudio();paso=0;aciertos=0;fin=false;draw(true);}
const publicChallenge='https://juano-labs.juano-xd-gl.chatgpt.site/apps/a-que-suena/';
function scoreMessage(){
 return 'I got '+aciertos+'/'+retos.length+' in Sound Safari: Ecuador. Can you beat my score? @diegx_xd_gl';
}
async function shareScore(){
 const text=scoreMessage();
 const payload={title:'Sound Safari: Ecuador',text,url:publicChallenge};
 if(typeof navigator.share==='function'){
  try{await navigator.share(payload);return;}
  catch(error){if(error?.name==='AbortError')return;}
 }
 const message=text+'\n'+publicChallenge;
 try{await navigator.clipboard.writeText(message);el.mensaje.textContent='Score and challenge link copied.';}
 catch{
  el.texto.hidden=false;el.texto.value=message;el.texto.focus();el.texto.select();
  el.mensaje.textContent='Copy the selected score and link to share.';
 }
}
el.escuchar.addEventListener('click',play);el.parar.addEventListener('click',()=>stopAudio(true));
el.siguiente.addEventListener('click',next);el.copiar.addEventListener('click',shareScore);el.reiniciar.addEventListener('click',reset);
document.addEventListener('keydown',e=>{
 if(e.altKey||e.ctrlKey||e.metaKey||e.repeat||['TEXTAREA','INPUT'].includes(e.target.tagName))return;
 if(e.key.toLowerCase()==='r'&&!fin){e.preventDefault();play();}
 if(/^[123]$/.test(e.key)&&!fin){e.preventDefault();answer(Number(e.key)-1);}
});
draw();
