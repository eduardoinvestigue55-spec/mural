import {$,avisar,novoCanvas} from './fotos.js';
import {Motor} from './motor.js';
import {EFEITOS,medirFoto} from './efeitos.js';
import {Pele,PARTES,preparar} from './pele.js';
import {abrirColagem,entregar,ocupar,voltar} from './app.js';

const NOMES=[['tudo','Toda a pele'],['pernas','Pernas'],['bracos','Braços'],['tronco','Colo e barriga'],['rosto','Rosto']];
const TONS=[['natural','Natural'],['dourado','Dourado'],['moreno','Moreno']];
const FERR=[['toque','Toque na pele'],['mais','Pintar'],['menos','Apagar']];
let motor,foto,medidas,aplicar,efeito,forca,tan,tom,partes,pele,estado,ferr,raio=34,vez=0,mexida=false,cv,cx,original=false,mostra=0,aba='efeitos';
let vista={x:0,y:0,k:1};
export const mexeu=()=>mexida;

function motorPronto(){
  if(!motor||motor.gl.isContextLost()){motor=new Motor();if(foto){motor.foto(foto);mascara()}}return motor;
}
const usaTan=()=>pele&&estado==='pronto'?Math.pow(tan/100,1.15)*1.15:0;
let pedido=0;
function desenhar(){if(!pedido)pedido=requestAnimationFrame(()=>{pedido=0;if(foto&&cv.width)quadro()})}
function quadro(){
  const m=motorPronto();
  cx.drawImage(original?m.desenhar(cv.width,cv.height,{},0):m.desenhar(cv.width,cv.height,efeito.fn(medidas),forca/100,usaTan(),tom,mostra),0,0);
}
let quando;
function mostrarArea(ms=1100){mostra=1;clearTimeout(quando);desenhar();if(ms)quando=setTimeout(()=>{mostra=0;desenhar()},ms)}
const listaPartes=()=>partes.has('tudo')?null:[...partes].map(p=>PARTES[p]);
function mascara(rapida){if(pele)motor.mascara(rapida?pele.crua(listaPartes()):pele.fina(listaPartes()))}

export function medir(){
  if(!foto)return;const p=$('#edPalco'),L=p.clientWidth-16,A=p.clientHeight-16;if(L<=0||A<=0)return;
  const k=Math.min(L/foto.width,A/foto.height),w=foto.width*k,h=foto.height*k,d=Math.min(2.5,Math.max(2,devicePixelRatio||1),foto.width/w,2048/Math.max(w,h));
  cv.style.width=w+'px';cv.style.height=h+'px';cv.width=Math.max(1,Math.round(w*d));cv.height=Math.max(1,Math.round(h*d));olhar();desenhar();
}
function olhar(){const z=$('#edZoom');if(vista.k<=1.02)vista={x:0,y:0,k:1};z.style.transform=`translate(${vista.x}px,${vista.y}px) scale(${vista.k})`}

export function iniciar(f,aoAplicar){
  foto=f;aplicar=aoAplicar;pele=null;estado='';efeito=EFEITOS[0];forca=80;tan=40;tom='natural';partes=new Set(['tudo']);ferr=null;mexida=false;mostra=0;vez++;vista={x:0,y:0,k:1};
  $('#edForca').value=forca;$('#edTan').value=tan;$('#edSalvar').textContent=aplicar?'Aplicar':'Salvar';$('#edAntesDepois').hidden=!!aplicar;espera(null);
  motorPronto();medidas=medirFoto(motor.foto(f));
  $('#editor [data-para=efeitos]').click();miniaturas();telas();
}
function miniaturas(){
  const k=156/Math.min(foto.width,foto.height),w=foto.width*k,h=foto.height*k;
  $('#edEfeitos').replaceChildren(...EFEITOS.map(e=>{
    const b=document.createElement('button'),c=novoCanvas(156,156);c.getContext('2d').drawImage(motor.desenhar(w,h,e.fn(medidas),.8),(156-w)/2,(156-h)/2);
    b.append(c,e.nome);b.dataset.id=e.id;b.onclick=()=>{efeito=e;mexida=true;telas();desenhar()};return b;
  }));
  $('#edEfeitos').scrollLeft=0;
}
const chips=(alvo,itens,ligado,fn)=>$(alvo).replaceChildren(...itens.map(([id,n,off])=>{const b=document.createElement('button');b.textContent=n;b.classList.toggle('on',ligado(id));b.setAttribute('aria-pressed',ligado(id));b.disabled=!!off;b.onclick=()=>fn(id);return b}));
function telas(){
  document.querySelectorAll('#edEfeitos button').forEach(b=>b.classList.toggle('on',b.dataset.id===efeito.id));
  $('#edForca').disabled=efeito.id==='original';
  const ok=estado==='pronto';
  chips('#edPartes',NOMES.map(([i,n])=>[i,n,!ok||(i==='tudo'?!pele.achou.total:!pele.achou[i])]),i=>ok&&partes.has(i),i=>{
    if(i==='tudo')partes=new Set(['tudo']);else{partes.delete('tudo');partes.has(i)?partes.delete(i):partes.add(i)}
    mexida=true;mascara();telas();mostrarArea();
  });
  chips('#edTons',TONS.map(t=>[...t,!ok]),i=>i===tom,i=>{tom=i;mexida=true;telas();desenhar()});
  chips('#edPinceis',[...FERR.map(t=>[...t,!ok]),['desfazer','Desfazer',!ok||!pele.passos.length]],i=>i===ferr,i=>{
    if(i==='desfazer'){pele.desfazer();mascara();mostrarArea()}else{ferr=ferr===i?null:i;if(ferr)mostrarArea()}
    telas();
  });
  $('#edTan').disabled=!ok;$('#edRaioL').hidden=!ok||!ferr||ferr==='toque';dica();
}
function dica(){
  let t='';
  if(aba==='bronze'&&estado==='pronto')t=ferr==='toque'?'Toque na pele que faltou.':ferr?'Pinte com um dedo. Use dois para aproximar.':pele.achou.total?'Escolha as partes e ajuste o tom.':'Não achei a pele sozinho. Use "Toque na pele" e toque na perna ou no braço.';
  else if(aba==='bronze'&&estado==='erro')t='Preciso de internet na primeira vez. Toque em Bronzeado para tentar de novo.';
  $('#edDica').textContent=t;
}
function espera(t,v){$('#edEspera').hidden=!t;if(t){$('#edEspera span').textContent=t;const p=$('#edEspera progress');if(v==null)p.removeAttribute('value');else p.value=v}}
async function procurarPele(){
  if(estado==='pronto'||estado==='indo')return;
  const eu=vez;estado='indo';telas();espera('Preparando o bronzeado. Só demora na primeira vez.',0);
  try{
    await preparar(v=>{if(eu===vez&&v<1)espera('Preparando o bronzeado. Só demora na primeira vez.',v)});
    if(eu!==vez)return;espera('Procurando a pele na foto');await new Promise(r=>setTimeout(r,60));
    const p=new Pele(foto);await p.achar();if(eu!==vez)return;
    pele=p;estado='pronto';partes=new Set(p.achou.total?['tudo']:[]);if(!p.achou.total)ferr='toque';
    mascara();mexida=true;espera(null);telas();mostrarArea(p.achou.total?1300:1);
  }catch(e){console.error(e);if(eu===vez){estado='erro';espera(null);telas()}}
}
function final(){
  const m=motorPronto(),c=novoCanvas(foto.width,foto.height);
  c.getContext('2d').drawImage(m.desenhar(foto.width,foto.height,efeito.fn(medidas),forca/100,usaTan(),tom),0,0);
  desenhar();return c;
}
export function montar(){
  cv=$('#edCanvas');cx=cv.getContext('2d');
  $('#edForca').oninput=e=>{forca=+e.target.value;mexida=true;desenhar()};
  $('#edTan').oninput=e=>{tan=+e.target.value;mexida=true;mostra=0;desenhar()};
  $('#edRaio').oninput=e=>{raio=+e.target.value};
  $('#editor .abas').addEventListener('aba',e=>{aba=e.detail;ferr=null;telas();medir();if(aba==='bronze')procurarPele()});
  const cp=$('#edComparar');cp.onpointerdown=e=>{cp.setPointerCapture(e.pointerId);original=true;desenhar()};cp.onpointerup=cp.onpointercancel=()=>{original=false;desenhar()};cp.oncontextmenu=e=>e.preventDefault();
  $('#edSalvar').onclick=e=>ocupar(e.target,async()=>{const c=final();if(aplicar){aplicar(c);voltar()}else{await entregar(c);c.width=c.height=0;mexida=false}});
  $('#edAntesDepois').onclick=e=>ocupar(e.target,async()=>{if(!mexida){avisar('Mude algo na foto primeiro.');return}await abrirColagem([foto,final()],['Antes','Depois'])});

  const dedos=new Map;let pintando=false,ult=null,p0=null,d0=0,m0=null;
  const local=e=>{const r=cv.getBoundingClientRect();return[(e.clientX-r.left)/r.width*pele.w,(e.clientY-r.top)/r.height*pele.h,pele.w/r.width]};
  const pal=$('#edPalco');
  const pincel=e=>{const[x,y,s]=local(e),r=raio*s;if(!ult){pele.pintar(x,y,r,ferr==='mais'?1:-1);ult=[x,y]}
    else{const d=Math.hypot(x-ult[0],y-ult[1]),n=Math.min(12,Math.floor(d/(r*.35)));for(let i=1;i<=n;i++)pele.pintar(ult[0]+(x-ult[0])*i/n,ult[1]+(y-ult[1])*i/n,r,ferr==='mais'?1:-1);if(n)ult=[x,y]}
    mascara(true);mostra=1;clearTimeout(quando);desenhar()};
  const meio=()=>{const v=[...dedos.values()],r=pal.getBoundingClientRect(),z=$('#edZoom');return{x:v.reduce((s,q)=>s+q[0],0)/v.length-r.left-z.offsetLeft,y:v.reduce((s,q)=>s+q[1],0)/v.length-r.top-z.offsetTop,d:v.length>1?Math.hypot(v[0][0]-v[1][0],v[0][1]-v[1][1]):0}};
  const parar=()=>{if(pintando){pintando=false;ult=null;mascara();telas();mostrarArea(700)}};
  cv.onpointerdown=e=>{
    cv.setPointerCapture(e.pointerId);dedos.set(e.pointerId,[e.clientX,e.clientY]);p0=[e.clientX,e.clientY];
    if(dedos.size===2){if(pintando){pintando=false;ult=null;pele.desfazer();mascara();mostra=0;desenhar()}p0=null}
    else if(dedos.size===1&&aba==='bronze'&&estado==='pronto'&&(ferr==='mais'||ferr==='menos')){pele.guardar();pintando=true;ult=null;mexida=true;pincel(e)}
    m0=meio();d0=m0.d;
  };
  cv.onpointermove=e=>{
    if(!dedos.has(e.pointerId))return;dedos.set(e.pointerId,[e.clientX,e.clientY]);
    if(pintando)return pincel(e);
    if(p0&&Math.hypot(e.clientX-p0[0],e.clientY-p0[1])>8)p0=null;
    const m=meio();if(dedos.size>1&&d0){const k=Math.max(1,Math.min(6,vista.k*m.d/d0)),f=k/vista.k;vista.x=m.x-(m0.x-vista.x)*f;vista.y=m.y-(m0.y-vista.y)*f;vista.k=k;d0=m.d}
    else if(vista.k>1){vista.x+=m.x-m0.x;vista.y+=m.y-m0.y}
    m0=m;olhar();
  };
  cv.onpointerup=cv.onpointercancel=e=>{
    dedos.delete(e.pointerId);parar();if(dedos.size){m0=meio();d0=m0.d;p0=null;return}
    if(p0&&e.type==='pointerup'&&ferr==='toque'&&estado==='pronto'){const[x,y]=local(e);pele.guardar();const n=pele.varinha(x,y);mexida=true;mascara();telas();mostrarArea();if(n>.6)avisar('Pegou muita coisa. Toque em Desfazer e use Pintar.')}
  };
}
