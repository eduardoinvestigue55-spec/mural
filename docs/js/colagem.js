import {$,avisar,escolher,abrirVarias,novoCanvas,reduzir,ctx} from './fotos.js';
import {abrirEditor,entregar,ocupar} from './app.js';

export const MAX=12;
const FORMATOS=[['1:1',1,1,'Quadrado'],['4:5',4,5,'Post 4:5'],['9:16',9,16,'Stories 9:16'],['16:9',16,9,'Deitado 16:9'],['3:4',3,4,'Foto 3:4']];
const CORES=['#ffffff','#151417','#f4ece1','#f3d3cf','#d9b99b','#cfdccb','#bcd2e2','#8c5a4a'];
let fotos=[],legendas=[],comLegenda=false,titulo='',formato=FORMATOS[0],modelo=null,modelos=[],borda=16,canto=0,cor='#ffffff';
let sel=-1,movendo=false,cv,cx,escala=1;

/* ---------- modelos ---------- */
// Cada modelo é uma lista de retângulos [x,y,l,a] de 0 a 1.
function composicoes(n,maxParte,maxPartes){
  const r=[];(function f(s,p){if(!s){r.push(p);return}if(p.length>=maxPartes)return;for(let i=1;i<=Math.min(s,maxParte);i++)f(s-i,[...p,i])})(n,[]);return r;
}
const girarR=m=>m.map(([x,y,l,a])=>[y,x,a,l]);
function linhas(p,pesos){
  const t=pesos.reduce((a,b)=>a+b,0);let y=0;const r=[];
  p.forEach((q,i)=>{const a=pesos[i]/t;for(let k=0;k<q;k++)r.push([k/q,y,1/q,a]);y+=a});return r;
}
const encaixar=(m,[x,y,l,a])=>m.map(r=>[x+r[0]*l,y+r[1]*a,r[2]*l,r[3]*a]);
export function gerarModelos(n){
  if(n===1)return [[[0,0,1,1]]];
  const r=[],por=m=>{r.push(m);r.push(girarR(m))};
  for(const p of composicoes(n,4,n>8?5:4)){
    por(linhas(p,p.map(()=>1)));
    if(p.length>1&&n<=6)por(linhas(p,p.map(q=>q===Math.min(...p)?1.6:1)));
  }
  // Uma foto em destaque e as outras ao lado.
  if(n>=3)for(const p of composicoes(n-1,3,4)){
    const m=linhas(p,p.map(()=>1));
    for(const f of [.5,.62]){
      por([[0,0,f,1],...encaixar(m,[f,0,1-f,1])]);
      por([...encaixar(m,[0,0,1-f,1]),[1-f,0,f,1]]);
    }
  }
  const visto=new Set;
  return r.filter(m=>{const k=m.map(q=>q.map(v=>v.toFixed(3))).sort().join('|');return !visto.has(k)&&visto.add(k)});
}
// Primeiro os modelos que menos cortam as fotos escolhidas.
function ordenar(){
  const f=formato[1]/formato[2];
  const nota=m=>m.reduce((s,r,i)=>{const a=r[2]*f/r[3],b=fotos[i].c.width/fotos[i].c.height;return s+Math.abs(Math.log(a/b))},0)/m.length+(Math.min(...m.map(r=>r[2]*r[3]))<.35/m.length?.5:0);
  modelos=gerarModelos(fotos.length).map(m=>[nota(m),m]).sort((a,b)=>a[0]-b[0]).slice(0,30).map(x=>x[1]);
}

/* ---------- desenho ---------- */
const alturaTitulo=(L,A)=>titulo?Math.min(L,A)*.12:0;
function celulas(L,A){
  const b=borda/1000*Math.min(L,A)*1.2,T=alturaTitulo(L,A),W=L-b,H=A-b-T;
  return modelo.map(([x,y,l,a])=>[b+x*W,b+y*H,l*W-b,a*H-b]);
}
function prender(f,l,a){
  const k=Math.max(l/f.c.width,a/f.c.height)*f.zoom,mx=Math.max(0,(f.c.width*k-l)/2/l),my=Math.max(0,(f.c.height*k-a)/2/a);
  f.x=Math.max(-mx,Math.min(mx,f.x));f.y=Math.max(-my,Math.min(my,f.y));return k;
}
function pintar(x,L,A,final){
  x.fillStyle=cor;x.fillRect(0,0,L,A);x.imageSmoothingQuality='high';
  celulas(L,A).forEach(([cx0,cy,l,a],i)=>{
    const f=fotos[i],k=prender(f,l,a),r=canto/100*Math.min(l,a)/2;
    x.save();x.beginPath();if(r)x.roundRect(cx0,cy,l,a,r);else x.rect(cx0,cy,l,a);x.clip();
    const w=f.c.width*k,h=f.c.height*k;
    x.drawImage(f.c,cx0+l/2+f.x*l-w/2,cy+a/2+f.y*a-h/2,w,h);
    if(comLegenda&&legendas[i]){
      const t=Math.min(Math.min(L,A)*.042,l*.13),p=t*.55;
      x.font=`650 ${t}px -apple-system,system-ui,sans-serif`;x.textAlign='center';x.textBaseline='middle';
      const lw=Math.min(x.measureText(legendas[i]).width+p*2.4,l*.94),ly=cy+a-t*1.7-r*.25;
      x.fillStyle='#fffffff0';x.beginPath();x.roundRect(cx0+l/2-lw/2,ly-t*.85,lw,t*1.7,t*.85);x.fill();
      x.fillStyle='#1b181c';x.fillText(legendas[i],cx0+l/2,ly+t*.05,lw-p*1.4);
    }
    x.restore();
    if(!final&&i===sel){x.save();x.strokeStyle='#f0a070';x.lineWidth=4*escala;x.beginPath();x.roundRect(cx0+x.lineWidth/2,cy+x.lineWidth/2,l-x.lineWidth,a-x.lineWidth,Math.max(0,r-2));x.stroke();x.restore()}
  });
  const T=alturaTitulo(L,A);
  if(T){
    const n=parseInt(cor.slice(1),16),claro=(n>>16)*.3+(n>>8&255)*.59+(n&255)*.11>140;
    x.fillStyle=claro?'#1b181c':'#fff';x.textAlign='center';x.textBaseline='middle';x.font=`650 ${T*.44}px -apple-system,system-ui,sans-serif`;
    x.fillText(titulo,L/2,A-T/2-borda/1000*Math.min(L,A)*.6,L*.92);
  }
}
let pedido=0;
function desenhar(){if(pedido)return;pedido=requestAnimationFrame(()=>{pedido=0;if(modelo&&cv.width)pintar(cx,cv.width,cv.height,false)})}
export function medir(){
  if(!modelo)return;const p=$('#colPalco'),L=p.clientWidth-24,A=p.clientHeight-16;if(L<=0||A<=0)return;
  const k=Math.min(L/formato[1],A/formato[2]);escala=Math.min(3,devicePixelRatio||1);
  cv.style.width=formato[1]*k+'px';cv.style.height=formato[2]*k+'px';
  cv.width=Math.round(formato[1]*k*escala);cv.height=Math.round(formato[2]*k*escala);desenhar();
}

/* ---------- telas ---------- */
const novaFoto=c=>({c,x:0,y:c.height>c.width*1.1?.12:0,zoom:1});
function reorganizar(){ordenar();modelo=modelos[0];sel=-1;telaModelos();telaTextos();telaSel();medir()}
function telaModelos(){
  $('#colFormatos').replaceChildren(...FORMATOS.map(f=>{const b=document.createElement('button');b.textContent=f[3];b.classList.toggle('on',f===formato);b.onclick=()=>{formato=f;const m=modelo;ordenar();if(!modelos.includes(m)){const k=JSON.stringify(m);const i=modelos.findIndex(q=>JSON.stringify(q)===k);if(i<0)modelos.unshift(m);else modelo=modelos[i]}telaModelos();medir()};return b}));
  const [, w,h]=formato,e=58/h;
  $('#colModelos').replaceChildren(...modelos.map((m,i)=>{
    const b=document.createElement('button');b.classList.toggle('on',m===modelo);b.setAttribute('aria-label','Modelo '+(i+1));
    const W=w*e,g=1.2;
    b.innerHTML=`<svg width="${W}" viewBox="0 0 ${W} 58">${m.map(r=>`<rect x="${r[0]*W+g}" y="${r[1]*58+g}" width="${r[2]*W-2*g}" height="${r[3]*58-2*g}" rx="1.5"/>`).join('')}</svg>`;
    b.onclick=()=>{modelo=m;fotos.forEach(f=>{f.x=f.y=0;f.zoom=1});telaModelos();desenhar()};return b;
  }));
}
function telaCores(){
  const p=CORES.map(c=>{const b=document.createElement('button');b.style.setProperty('--c',c);b.setAttribute('aria-label','Cor '+c);b.classList.toggle('on',c===cor);b.onclick=()=>{cor=c;telaCores();desenhar()};return b});
  const l=document.createElement('label'),i=document.createElement('input');i.type='color';i.value=cor;i.setAttribute('aria-label','Outra cor');i.oninput=()=>{cor=i.value;$('#colCores').querySelectorAll('.on').forEach(b=>b.classList.remove('on'));desenhar()};l.append(i);
  $('#colCores').replaceChildren(...p,l);
}
function telaTextos(){
  $('#colLegendas').checked=comLegenda;$('#colTextos').hidden=!comLegenda;
  $('#colTextos').replaceChildren(...fotos.map((_,i)=>{const l=document.createElement('label');l.className='campo';l.textContent='Foto '+(i+1);const e=document.createElement('input');e.type='text';e.maxLength=30;e.value=legendas[i]||'';e.oninput=()=>{legendas[i]=e.value;desenhar()};l.append(e);return l}));
}
function telaSel(){
  $('#colAcoes').hidden=sel<0;$('#colAbas').hidden=sel>=0;
  $('#colDica').textContent=movendo?'Toque na foto que vai trocar de lugar com esta.':sel>=0?'Arraste para posicionar. Use dois dedos para aproximar.':'Arraste as fotos para ajustar. Toque em uma para mais opções.';
  $('#colAcoes [data-a=remover]').disabled=fotos.length<2;
  medir();
}
export function iniciar(cs,leg){
  fotos=cs.map(novaFoto);legendas=leg?[...leg]:[];comLegenda=!!leg;titulo='';$('#colTitulo').value='';movendo=false;reorganizar();
}
const transformar=(f,fn)=>{const c=fn(f.c);Object.assign(f,novaFoto(c))};
function girar(c){const n=novoCanvas(c.height,c.width),x=ctx(n);x.translate(n.width,0);x.rotate(Math.PI/2);x.drawImage(c,0,0);return n}
function espelhar(c){const n=novoCanvas(c.width,c.height),x=ctx(n);x.translate(n.width,0);x.scale(-1,1);x.drawImage(c,0,0);return n}

export function montar(){
  cv=$('#colCanvas');cx=ctx(cv);telaCores();
  $('#colBorda').oninput=e=>{borda=+e.target.value;desenhar()};
  $('#colCanto').oninput=e=>{canto=+e.target.value;desenhar()};
  $('#colTitulo').oninput=e=>{titulo=e.target.value.trim();desenhar()};
  $('#colLegendas').onchange=e=>{comLegenda=e.target.checked;telaTextos();desenhar()};
  $('#colMais').onclick=async()=>{
    const vagas=MAX-fotos.length;if(!vagas)return avisar(`O máximo é ${MAX} fotos.`);
    const n=await abrirVarias((await escolher(true)).slice(0,vagas),fotos.length<4?3200:2400);
    if(n.length){fotos.push(...n.map(novaFoto));reorganizar()}
  };
  $('#colAcoes').onclick=async e=>{
    const a=e.target.dataset.a,f=fotos[sel];if(!a||!f)return;
    if(a!=='mover')movendo=false;
    if(a==='ok')sel=-1;
    if(a==='girar')transformar(f,girar);
    if(a==='espelhar')transformar(f,espelhar);
    if(a==='mover')movendo=!movendo;
    if(a==='remover'&&fotos.length>1){fotos.splice(sel,1);legendas.splice(sel,1);return reorganizar()}
    if(a==='trocar'){const [n]=await abrirVarias((await escolher(false)).slice(0,1),fotos.length<=4?4096:2400);if(n)Object.assign(f,novaFoto(n))}
    if(a==='editar')return abrirEditor(f.c,c=>{f.c=reduzir(c,c.width,c.height,fotos.length<=4?4096:3200);desenhar()});
    telaSel();
  };
  $('#colSalvar').onclick=e=>ocupar(e.target,async()=>{
    const k=Math.sqrt(16e6/(formato[1]*formato[2])),c=novoCanvas(formato[1]*k,formato[2]*k);
    pintar(ctx(c),c.width,c.height,true);await entregar(c);c.width=c.height=0;
  });
  // Toques: um dedo move, dois aproximam, toque curto seleciona.
  const dedos=new Map;let alvo=-1,andou=0,d0=0;
  const ponto=e=>{const r=cv.getBoundingClientRect();return[(e.clientX-r.left)*cv.width/r.width,(e.clientY-r.top)*cv.height/r.height]};
  const achar=([x,y])=>celulas(cv.width,cv.height).findIndex(([a,b,l,h])=>x>=a&&x<=a+l&&y>=b&&y<=b+h);
  const dist=()=>{const[a,b]=[...dedos.values()];return Math.hypot(a[0]-b[0],a[1]-b[1])};
  cv.onpointerdown=e=>{cv.setPointerCapture(e.pointerId);const p=ponto(e);if(!dedos.size){alvo=achar(p);andou=0}dedos.set(e.pointerId,p);if(dedos.size===2){d0=dist();andou=99}};
  cv.onpointermove=e=>{
    const o=dedos.get(e.pointerId);if(!o)return;const p=ponto(e),f=fotos[alvo];dedos.set(e.pointerId,p);if(!f)return;
    const[,,l,a]=celulas(cv.width,cv.height)[alvo];andou+=Math.hypot(p[0]-o[0],p[1]-o[1])/escala;
    if(andou<6)return;
    f.x+=(p[0]-o[0])/l/dedos.size;f.y+=(p[1]-o[1])/a/dedos.size;
    if(dedos.size===2){const d=dist();f.zoom=Math.max(1,Math.min(6,f.zoom*d/d0));d0=d}
    desenhar();
  };
  cv.onpointerup=cv.onpointercancel=e=>{
    if(!dedos.delete(e.pointerId)||dedos.size||andou>=6||e.type==='pointercancel')return;
    if(movendo&&alvo>=0&&alvo!==sel){[fotos[sel],fotos[alvo]]=[fotos[alvo],fotos[sel]];for(const f of[fotos[sel],fotos[alvo]]){f.x=f.y=0;f.zoom=1}movendo=false;sel=-1}
    else sel=alvo===sel?-1:alvo;
    if(sel<0)movendo=false;
    telaSel();
  };
  cv.addEventListener('wheel',e=>{e.preventDefault();const f=fotos[achar(ponto(e))];if(f){f.zoom=Math.max(1,Math.min(6,f.zoom*(e.deltaY<0?1.08:.926)));desenhar()}},{passive:false});
}
