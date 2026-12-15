
const W=1200,H=800,X=600,Y=330,AX=525;
const SKY='#63eaff', BLUE='#83aaff', WHITE='#effcff';
const names=['Média','Distribuição','Grupos','Histórico','Previsão'];
const domains=['Matemática','Leitura','Ciências'], years=[2015,2018,2022];
// Dados fictícios: [média PT, média OCDE, distribuição, quarto inferior, quarto superior].
const data=[[[495,490,[6,14,23,26,19,9,3],452,539],[491,487,[6,15,24,25,19,8,3],448,535],[470,475,[9,21,24,23,15,6,2],426,518]],[[485,481,[7,17,25,24,17,8,2],443,530],[493,484,[6,16,24,25,19,8,2],448,534],[479,478,[8,19,25,24,16,6,2],435,523]],[[490,488,[6,15,25,26,18,8,2],450,531],[484,486,[7,17,25,25,17,7,2],442,527],[487,485,[7,16,25,25,18,7,2],446,530]]];
let mode=0,d=0,y=2,guess=null,reveal=false,mirror=false;
let hist=0,zoom=0,travel=0,radius=145,glow=0,t=0,hits=[],dots=[],drag=null,twist=0;
let alpha=[1,0,0,0,0];
const panel=document.body.dataset.page==='control';
const bus=new BroadcastChannel('pisa-orbe-v1');
const row=()=>data[d][y], sx=n=>150+(n-350)*3.6;
const clamp=n=>Math.min(1,Math.max(0,n)), mix=(a,b,u)=>a+(b-a)*u;
const ease=n=>{n=clamp(n);return n*n*(3-2*n)};
function sync(){if(!panel)bus.postMessage({state:{mode,d,y,guess,reveal,mirror}})}
bus.onmessage=({data:m})=>{if(panel&&m.state){({mode,d,y,guess,reveal,mirror}=m.state)}else if(!panel){if(m.hello)sync();if(m.action)apply(m.action)}};
function command(a){if(panel)bus.postMessage({action:a});else apply(a)}
function apply(a){
 if(a==='reset'){mode=0;d=0;y=2;guess=null;reveal=false;buildDots()}
 else if(a==='domain'||a==='prev'||a==='next'){if(a==='domain')d=(d+1)%3;else y=Math.max(0,Math.min(2,y+(a==='next'?1:-1)));guess=null;reveal=false;buildDots()}
 else if(a==='mirror')mirror=!mirror;
 else if(a==='reveal'&&mode===4&&guess!==null)reveal=true;
 else if(a.mode>=0&&a.mode<5){mode=a.mode;drag=null}
 else if(Number.isFinite(a.guess)&&mode===4&&!reveal)guess=Math.round(350+250*clamp((a.guess-350)/250));
 sync();
}
function buildDots(){dots=[];row()[2].forEach((n,g)=>{for(let j=0;j<n;j++){const i=dots.length;dots.push({i,g,x:150+135*g+(j%5-2)*13,y:505-Math.floor(j/5)*17})}})}
function setup(){pixelDensity(1);const c=createCanvas(W,H);textFont('monospace');buildDots();if(panel)bus.postMessage({hello:true});else sync();
 c.elt.addEventListener('pointerdown',e=>{if(e.button!==0)return;const [x,y]=coords(e);const b=hits.find(b=>x>=b.x&&x<=b.x+b.w&&y>=b.y&&y<=b.y+b.h);if(b){command(b.a);return}const ay=panel?460:AX;if(mode===4&&!reveal&&Math.abs(y-ay)<35&&x>=150&&x<=1050){drag='guess';command({guess:350+(x-150)/3.6})}else if(!panel&&mode===0&&Math.hypot(x-X,y-Y)<radius*1.2)drag=x;if(drag!==null)c.elt.setPointerCapture(e.pointerId)});
 c.elt.addEventListener('pointermove',e=>{const [x]=coords(e);if(drag==='guess')command({guess:350+(x-150)/3.6});else if(drag!==null)twist=Math.max(-2,Math.min(2,(x-drag)/90))});
 for(const name of ['pointerup','pointercancel','lostpointercapture'])c.elt.addEventListener(name,()=>drag=null);
 // if(!panel) startESP32();
}
function coords(e){const r=e.currentTarget.getBoundingClientRect();const x=(e.clientX-r.left)*W/r.width;return [!panel&&mirror?W-x:x,(e.clientY-r.top)*H/r.height]}
function approach(v,q,dt,ms){return Math.abs(v-q)<.001?q:mix(v,q,1-Math.exp(-dt/ms))}
function draw(){background(0);hits=[];const dt=Math.min(40,deltaTime);t+=dt/1000;
 if(panel){label('PISA // CONTROLo DA INSTALAÇÃO'.toUpperCase(),600,135,32,SKY);label(`${domains[d]} · ${years[y]} · ${names[mode]}`,600,213,24);label('Abre a página Gráficos no mesmo navegador.',600,265,17);if(mode===4){axis(460);if(guess!==null)mark(guess,'Palpite',BLUE,460)}controls();return}
 const target=mode===3;if(!target||hist>0||zoom<.04&&travel<.025)hist=clamp(hist+dt/(target?1100:850)*(target?1:-1));
 const open=mode===1&&hist===0;
 zoom=approach(zoom,open?1:.76*travel,dt,240);travel=approach(travel,open?ease((zoom-.4)/.55):0,dt,215);
 radius=approach(radius,111+(row()[0]-350)*.268,dt,180);if(drag===null)twist=approach(twist,0,dt,150);
 glow=approach(glow,reveal?1:0,dt,160);
 for(let i=0;i<5;i++)alpha[i]=approach(alpha[i],mode===i?1:0,dt,145);
 push();if(mirror){translate(W,0);scale(-1,1)}
 label('PISA // O QUE A MÉDIA ESCONDE',295,36,23,SKY);label('DEMONSTRAÇÃO · DADOS FICTÍCIOS',965,36,15,BLUE);label(`Portugal · ${domains[d]} · ${years[y]} · ${names[mode]}`,600,83,19);
 const core=1-ease(hist/.48);const cy=Y-10*zoom,r=radius*(1+.42*zoom);
 layer(1-alpha[4],()=>{
 orb(X,cy,r,core*(1-.64*travel));
 layer(core,()=>{for(const p of dots){const u=ease((travel-(p.i%19)*.012)/(1-(p.i%19)*.012));const [x,y]=point(p.i*37%64,.15+(p.i*29%97)/140,r);const ctx=drawingContext;ctx.fillStyle=p.g<2?BLUE:SKY;ctx.beginPath();ctx.arc(mix(X+x,p.x,u),mix(cy+y,p.y,u)-Math.sin(Math.PI*u)*(20+p.i%7*6),mix(1.7,4.2,u),0,Math.PI*2);ctx.fill()}});
 layer(core,()=>{const my=mix(503,226,(row()[0]-350)/250);stroke('#306981');line(1090,226,1090,503);stroke(SKY);line(1082,my,1098,my);label('MÉDIA',1090,207,13,SKY);label(row()[0],1124,my,15,SKY)});
 history();layer(alpha[0]*core,()=>{label(`${row()[0]} pontos`,600,144,24,SKY);label('Arrasta a esfera para torcer os fios.',600,583,16)});
 layer(alpha[1]*ease(zoom),()=>{['< N1','N1','N2','N3','N4','N5','N6'].forEach((n,i)=>{label(n,150+i*135,546,15);label(`${row()[2][i]}%`,150+i*135,571,16,i<2?BLUE:SKY)});label('Cada ponto ≈ 1 ponto percentual; não é um aluno.',600,613,15)});
 layer(alpha[2]*core,groups);
 });
 layer(alpha[4],prediction);controls();pop();
}
function point(i,u,r,phase=0){const lane=Math.floor(i/4),z=t+phase,e=Math.pow(Math.max(0,Math.sin(Math.PI*u)),.78);const a=i%4*Math.PI/2+z*.15+u*(3.45+.22*Math.sin(z*.63)+twist*.9)+(lane/15-.5)*.85+.29*Math.sin(6.283*u-z*.77)*e;const b=r*(1+.024*Math.sin(z*2))*e*(.92+.13*Math.cos(lane*.73+z*.62))*(1+.065*Math.sin(6.283*u+lane*.2+z*1.2));return [b*Math.cos(a),.94*b*Math.sin(a)]}
function orb(x,y,r,opacity=1,phase=0,alternate=false){if(opacity<.003)return;const c=drawingContext;c.save();c.translate(x,y);c.globalCompositeOperation='lighter';for(let i=0;i<64;i++){c.beginPath();for(let j=0;j<=40;j++){const [x,y]=point(i,j/40,r,phase);if(j)c.lineTo(x,y);else c.moveTo(x,y)}const h=(alternate?204:182)+Math.floor(i/4)*1.6;c.lineWidth=3;c.strokeStyle=`hsla(${h},100%,62%,${opacity*.043})`;c.stroke();c.lineWidth=.92;c.strokeStyle=`hsla(${h},100%,70%,${opacity*.28})`;c.stroke()}c.restore()}
function history(){if(hist===0)return;const details=ease((hist-.52)/.38);years.forEach((v,i)=>{const u=ease((hist-i*.06)/(1-i*.06));const n=data[d][i][0];const x=mix(X,sx(n),u)+Math.sin(Math.PI*u)*(i-1)*44, yy=mix(Y,190+i*108,u);orb(x,yy,mix(radius*.7,i===y?68:51,u),ease(u/.4),-.22*i*u,i!==y);layer(details,()=>label(`${v} · ${n}`,x+130,yy,17,i===y?SKY:BLUE))});layer(details,()=>{axis(AX);mark(row()[0],years[y],SKY);label('Posição horizontal = pontuação de cada edição.',600,602,16)})}
function groups(){const a=row()[3],b=row()[4];axis(AX);stroke(SKY);line(sx(a),AX,sx(mix(a,b,ease(alpha[2]))),AX);mark(a,'A',BLUE);mark(b,'B',SKY);label(`${b-a} pontos de diferença`,600,142,24,SKY);label('A: quarto menos favorecido · B: quarto mais favorecido',600,590,16);label('Diferença entre médias; não demonstra uma causa.',600,616,14)}
function prediction(){const [a,b]=row();label('Onde colocarias Portugal nesta escala?',600,144,24);label('Arrasta na régua e carrega em «Revelar».',600,179,16);axis(AX);mark(b,'OCDE',WHITE,AX,30);if(guess!==null){orb(sx(guess),365,78,1-.42*glow,0,true);mark(guess,'Palpite',BLUE)}if(reveal){orb(sx(a),272,mix(40,90,glow),glow);layer(glow,()=>{mark(a,'Portugal',SKY,AX,61);label(`Distância ao resultado: ${Math.abs(a-guess)} pontos`,600,605,17)})}}
function layer(a,f){if(a<.003)return;const c=drawingContext;c.save();c.globalAlpha*=a;f();c.restore()}
function label(str,x,y,size=16,ink=WHITE){push();noStroke();fill(ink);textAlign(CENTER,CENTER);textSize(size);text(str,x,y);pop()}
function axis(y){push();stroke('#558397');line(150,y,1050,y);for(let n=350;n<=600;n+=50){const x=sx(n);line(x,y-5,x,y+5);label(n,x,y+23,14)}pop()}
function mark(n,title,ink,y=AX,offset=0){push();stroke(ink);line(sx(n),y+6,sx(n),y-13-offset);label(`${title} ${n}`,sx(n),y-24-offset,15,ink);pop()}
function btn(x,y,w,title,a,active=false,enabled=true){if(enabled)hits.push({x,y,w,h:42,a});push();stroke(active?SKY:'#315f79');fill(active?'#092638':'#020911');rect(x,y,w,42,5);label(title,x+w/2,y+21,15,enabled?WHITE:'#607784');pop()}
function controls(){names.forEach((n,i)=>btn(39+i*226,650,216,`${i+1}  ${n}`,{mode:i},mode===i));btn(39,706,235,`D  ${domains[d]}`,'domain');btn(286,706,62,'←','prev',false,y>0);btn(358,706,62,'→','next',false,y<2);btn(432,706,155,'Revelar','reveal',false,mode===4&&guess!==null&&!reveal);btn(599,706,167,'R  Reiniciar','reset');btn(778,706,193,'M  Espelhar','mirror',mirror)}
function keyPressed(){const k=key.toLowerCase();if(/^[1-5]$/.test(k))command({mode:Number(k)-1});else if(k==='d')command('domain');else if(k==='m')command('mirror');else if(k==='r')command('reset');else if(keyCode===ENTER)command('reveal');else if(keyCode===LEFT_ARROW||keyCode===RIGHT_ARROW){const v=keyCode===LEFT_ARROW?-1:1;command(mode===4&&!reveal?{guess:(guess??row()[1])+5*v}:v<0?'prev':'next')}else return;return false}
/* ESP32 opcional: descomenta esta função e a chamada em setup().
GET /api/trigger: 204 ou {"id":"arranque1-42","action":"history"}.
Para palpite: {"id":"arranque1-43","action":"guess","value":475}.
A URL relativa pressupõe que a página e a API são servidas na mesma origem.
function startESP32(){
 const modes=['mean','distribution','groups','history','prediction'];
 const commands={domain:'domain',prev_year:'prev',next_year:'next',reveal:'reveal',reset:'reset'};
 let last=null,armed=false;
 async function poll(){const c=new AbortController();const timer=setTimeout(()=>c.abort(),1200);
  try{const r=await fetch('/api/trigger',{cache:'no-store',signal:c.signal});if(r.status===204){armed=true;return}if(!r.ok)return;const e=await r.json();if(typeof e?.id!=='string'||e.id===last)return;last=e.id;if(!armed){armed=true;return}const i=modes.indexOf(e.action);if(i>=0)apply({mode:i});else if(e.action==='guess')apply({guess:e.value});else if(Object.hasOwn(commands,e.action))apply(commands[e.action]);}
  catch{}finally{clearTimeout(timer);setTimeout(poll,180)}
 }poll();
}
*/
