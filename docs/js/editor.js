import {$,avisar,novoCanvas,ctx} from './fotos.js';
import {Motor} from './motor.js';
import {EFEITOS,medirFoto} from './efeitos.js';
import {Pele,PARTES,preparar} from './pele.js';
import {Rosto,prepararRosto,RETOQUES,MAQUIAGENS,CABELOS,BRINCADEIRAS} from './rosto.js';
import {abrirColagem,entregar,ocupar,voltar} from './app.js';

const NOMES=[['tudo','Toda a pele'],['pernas','Pernas'],['bracos','Braços'],['tronco','Colo e barriga'],['rosto','Rosto']];
const TONS=[['natural','Natural'],['dourado','Dourado'],['moreno','Moreno']];
const FERR=[['toque','Toque na pele'],['mais','Pintar'],['menos','Apagar']];
const GRUPOS={retoque:['Retoque',RETOQUES,'Força'],maquiagem:['Maquiagem',MAQUIAGENS,'Força'],cabelo:['Cabelo',CABELOS,'Força da cor'],brincar:['Brincar',BRINCADEIRAS,'Exagero']};
let motor,foto,medidas,aplicar,efeito,forca,tan,usouTan,tom,partes,pele,estado,rosto,estRosto,grupo,escolha,intens,ferr,raio=34,vez=0,mexida=false,cv,cx,original=false,mostra=0,aba='efeitos';
let vista={x:0,y:0,k:1},kPintado=1;
export const mexeu=()=>mexida;

/* ---------- desenho ---------- */
function motorPronto(){
  if(!motor||motor.gl.isContextLost()){motor=new Motor();if(foto){motor.foto(foto);mascara();if(estRosto==='pronto')texturasRosto()}}return motor;
}
const usaTan=()=>usouTan&&estado==='pronto'?Math.pow(tan/100,1.15)*1.15:0;
const CASA=new Map;
const opcao=(g,id)=>GRUPOS[g][1].find(o=>o[0]===id)[2]||{};
// Junta retoque, maquiagem, cabelo e brincadeira em um só ajuste.
function ajusteRosto(e=escolha,f=intens){
  if(estRosto!=='pronto')return{};
  const r={},v=g=>f[g]/100,re=opcao('retoque',e.retoque),ma=opcao('maquiagem',e.maquiagem),br=opcao('brincar',e.brincar);let ca=opcao('cabelo',e.cabelo),fc=v('cabelo');
  for(const k of['suave','claro','vico'])r[k]=(re[k]||0)*v('retoque');
  for(const k of['fBatom','blush','fio','sombra'])r[k]=(ma[k]||0)*v('maquiagem');r.batom=ma.batom;
  r.suave=Math.max(r.suave,(br.suave||0)*v('brincar'));r.blush=Math.max(r.blush,(br.blush||0)*v('brincar'));r.velho=(br.velho||0)*v('brincar');
  if(!ca.cor&&br.cab){ca=opcao('cabelo',br.cab);fc=Math.min(1,v('brincar')*1.1)*.9}
  if(ca.cor&&rosto.temCabelo)Object.assign(r,{fCab:fc,cabCor:ca.cor,cabAlvo:rosto.luzCabelo*.15+ca.alvo*.85,cabMeio:rosto.luzCabelo,cabGanho:ca.ganho});
  if(br.ops)r.fDef=v('brincar');return r;
}
const tudo=()=>({aj:efeito.fn(medidas),forca:forca/100,tan:usaTan(),tom,r:ajusteRosto()});
let pedido=0;
function desenhar(){if(!pedido)pedido=requestAnimationFrame(()=>{pedido=0;if(foto&&cv.width)quadro()})}
function quadro(){const m=motorPronto();cx.drawImage(m.desenhar(cv.width,cv.height,original?{}:{...tudo(),ver:mostra}),0,0);if(aneis&&!original)desenharAneis()}
let aneis=false,quandoA;
function mostrarAneis(){if(rosto?.faces.length>1){aneis=true;clearTimeout(quandoA);quandoA=setTimeout(()=>{aneis=false;desenhar()},1600)}desenhar()}
function desenharAneis(){
  const k=cv.width/foto.width,u=cv.width/cv.clientWidth/vista.k;
  for(const f of rosto.faces){const c=f.pts.meio;cx.save();cx.translate(c.x*k,c.y*k);cx.rotate(Math.atan2(f.lado.y,f.lado.x));cx.beginPath();cx.ellipse(0,0,f.fw*.58*k,f.fw*.78*k,0,0,7);cx.lineWidth=3*u;cx.setLineDash(f.ativo?[]:[6*u,6*u]);cx.strokeStyle=f.ativo?'#f0a070':'#ffffffb0';cx.stroke();cx.restore()}
}
let quando;
function mostrarArea(ms=1100){mostra=1;clearTimeout(quando);desenhar();quando=setTimeout(()=>{mostra=0;desenhar()},ms)}
const listaPartes=()=>partes.has('tudo')?null:[...partes].map(p=>PARTES[p]);
function mascara(rapida){if(pele)motor.mascara(rapida?pele.crua(listaPartes()):pele.fina(listaPartes()))}

export function medir(){
  if(!foto)return;const p=$('#edPalco'),L=p.clientWidth-16,A=p.clientHeight-16;if(L<=0||A<=0)return;
  const k=Math.min(L/foto.width,A/foto.height),w=foto.width*k,h=foto.height*k,d=Math.min(Math.min(3,Math.max(2,devicePixelRatio||1))*vista.k,foto.width/w,(vista.k>1.3?3072:2048)/Math.max(w,h));kPintado=vista.k;
  cv.style.width=w+'px';cv.style.height=h+'px';cv.width=Math.max(1,Math.round(w*d));cv.height=Math.max(1,Math.round(h*d));olhar();if(pedido){cancelAnimationFrame(pedido);pedido=0}quadro();
}
function olhar(){if(vista.k<=1.02)vista={x:0,y:0,k:1};$('#edZoom').style.transform=`translate(${vista.x}px,${vista.y}px) scale(${vista.k})`}

/* ---------- telas ---------- */
export function iniciar(f,aoAplicar,comeco='efeitos'){
  foto=f;aplicar=aoAplicar;pele=null;estado='';rosto=null;estRosto='';efeito=EFEITOS[0];forca=80;tan=40;usouTan=false;tom='natural';partes=new Set(['tudo']);ferr=null;mexida=false;mostra=0;vez++;vista={x:0,y:0,k:1};
  grupo='retoque';escolha={retoque:'nada',maquiagem:'nada',cabelo:'nada',brincar:'nada'};intens={retoque:80,maquiagem:80,cabelo:85,brincar:80};
  $('#edForca').value=forca;$('#edTan').value=tan;$('#edSalvar').textContent=aplicar?'Aplicar':'Salvar';$('#edAntesDepois').hidden=!!aplicar;espera(null);
  $('#edRostos').replaceChildren();
  motorPronto();medidas=medirFoto(motor.foto(f));miniaturas();telas();
  setTimeout(()=>$(`#editor [data-para=${comeco}]`).click());
}
function mini(nome,id,desenho,fn){
  const b=document.createElement('button'),c=novoCanvas(156,156);desenho(ctx(c));b.append(c,nome);b.dataset.id=id;b.onclick=fn;return b;
}
function miniaturas(){
  const k=156/Math.min(foto.width,foto.height),w=foto.width*k,h=foto.height*k;
  $('#edEfeitos').replaceChildren(...EFEITOS.map(e=>mini(e.nome,e.id,x=>x.drawImage(motor.desenhar(w,h,{aj:e.fn(medidas),forca:.8}),(156-w)/2,(156-h)/2),()=>{efeito=e;mexida=true;telas();desenhar()})));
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
  chips('#edPinceis',FERR.map(t=>[...t,!ok]),i=>i===ferr,i=>{ferr=ferr===i?null:i;if(ferr)mostrarArea();telas()});
  $('#edTan').disabled=!ok;$('#edRaioL').hidden=!ok||!ferr||ferr==='toque';
  $('#edSetas').hidden=!(aba==='bronze'&&ok&&(ferr||pele.passos.length||pele.frente.length));
  if(ok){$('#edVoltar').disabled=!pele.passos.length;$('#edAvancar').disabled=!pele.frente.length}
  telaRosto();dica();
}
function telaRosto(){
  const ok=estRosto==='pronto';
  chips('#edGrupos',Object.entries(GRUPOS).map(([i,g])=>[i,g[0],!ok]),i=>i===grupo,i=>{grupo=i;miniRosto();telas()});
  document.querySelectorAll('#edRostos button').forEach(b=>b.classList.toggle('on',b.dataset.id===escolha[grupo]));
  $('#edIntensN').textContent=GRUPOS[grupo][2];$('#edIntens').value=intens[grupo];$('#edIntens').disabled=!ok||escolha[grupo]==='nada';
}
function miniRosto(){
  const m=motorPronto(),rec=rosto.recorte(),zero={retoque:'nada',maquiagem:'nada',cabelo:'nada',brincar:'nada'},serve=grupo==='cabelo'?rosto.temCabelo:rosto.faces.length>0;
  $('#edRostos').replaceChildren(...(serve?GRUPOS[grupo][1]:[]).map(([id,n,o])=>{
    if(o?.ops)m.deformar(CASA.get(id)??CASA.set(id,rosto.deformar(o.ops)).get(id));
    return mini(n,id,x=>x.drawImage(m.desenhar(156,156,{rec,r:ajusteRosto({...zero,[grupo]:id},{retoque:100,maquiagem:100,cabelo:90,brincar:85})}),0,0),()=>{
      escolha[grupo]=id;if(grupo==='brincar')deformacao();if(id!=='nada')mexida=true;telas();desenhar();
    });
  }));
  $('#edRostos').scrollLeft=0;deformacao();
}
function deformacao(){const id=escolha.brincar;motor.deformar(id==='nada'?null:CASA.get(id)??null)}
function texturasRosto(){motor.areas(rosto.ativos().length?rosto.areas():null);motor.cabelo(rosto.temCabelo?pele.guiada(rosto.mapaCabelo()):null);deformacao()}
function dica(){
  let t='';
  if(aba==='bronze'&&estado==='pronto')t=ferr==='toque'?'Toque na pele que faltou.':ferr?'Pinte com um dedo. Use dois para aproximar.':pele.achou.total?'Escolha as partes e ajuste o tom.':'Não achei a pele sozinho. Use "Toque na pele" e toque na perna ou no braço.';
  else if(aba==='rosto'&&estRosto==='pronto')t=!rosto.faces.length&&grupo!=='cabelo'?'Não achei um rosto de frente nesta foto.':grupo==='cabelo'&&!rosto.temCabelo?'Não achei cabelo nesta foto.':rosto.faces.length>1?'Toque em um rosto para incluir ou tirar.':'';
  else if((aba==='bronze'&&estado==='erro')||(aba==='rosto'&&estRosto==='erro'))t='Não consegui preparar. Confira a internet e toque na aba de novo.';
  $('#edDica').textContent=t;
}
function espera(t,v){$('#edEspera').hidden=!t;if(t){$('#edEspera span').textContent=t;const p=$('#edEspera progress');if(v==null)p.removeAttribute('value');else p.value=v}}
const respira=()=>new Promise(r=>setTimeout(r,60));

/* ---------- IA ---------- */
let buscando;
function acharPele(){ // uma busca por foto, usada pelo bronzeado e pelo rosto
  if(pele)return Promise.resolve(true);if(buscando?.vez===vez)return buscando.p;
  const eu=vez,p=(async()=>{
    const m='Preparando. Só demora na primeira vez.';espera(m,0);
    await preparar(v=>{if(eu===vez&&v<1)espera(m,v)});if(eu!==vez)return false;
    espera('Olhando a foto');await respira();const n=new Pele(foto);await n.achar();if(eu!==vez)return false;pele=n;return true;
  })().finally(()=>{if(buscando?.vez===eu)buscando=null});
  buscando={vez:eu,p};return p;
}
async function abrirBronze(){
  if(estado==='pronto'||estado==='indo')return;const eu=vez;estado='indo';telas();
  try{
    if(!await acharPele())return;
    estado='pronto';usouTan=true;partes=new Set(pele.achou.total?['tudo']:[]);if(!pele.achou.total)ferr='toque';
    mascara();mexida=true;espera(null);telas();if(aba==='bronze')mostrarArea(pele.achou.total?1300:1);
  }catch(e){console.error(e);if(eu===vez){estado='erro';espera(null);telas()}}
}
async function abrirRosto(){
  if(estRosto==='pronto'||estRosto==='indo')return;const eu=vez;estRosto='indo';telas();
  try{
    if(!await acharPele())return;espera('Procurando o rosto');await respira();await prepararRosto();if(eu!==vez)return;
    const r=new Rosto(foto,pele);await r.achar();if(eu!==vez)return;
    rosto=r;CASA.clear();estRosto='pronto';motorPronto();texturasRosto();if(!r.faces.length&&r.temCabelo)grupo='cabelo';
    miniRosto();espera(null);telas();mostrarAneis();
  }catch(e){console.error(e);if(eu===vez){estRosto='erro';espera(null);telas()}}
}
const intacta=()=>efeito.id==='original'&&!usaTan()&&Object.values(escolha).every(v=>v==='nada');
export function montar(){
  cv=$('#edCanvas');cx=ctx(cv);
  $('#edForca').oninput=e=>{forca=+e.target.value;mexida=true;desenhar()};
  $('#edTan').oninput=e=>{tan=+e.target.value;mexida=true;mostra=0;desenhar()};
  $('#edIntens').oninput=e=>{intens[grupo]=+e.target.value;mexida=true;desenhar()};
  $('#edRaio').oninput=e=>{raio=+e.target.value};
  const passo=f=>()=>{pele[f]();mascara();telas();mostrarArea()};$('#edVoltar').onclick=passo('voltar');$('#edAvancar').onclick=passo('avancar');
  $('#editor .abas').addEventListener('aba',e=>{aba=e.detail;ferr=null;telas();medir();if(aba==='bronze')abrirBronze();if(aba==='rosto')abrirRosto()});
  const cp=$('#edComparar');cp.onpointerdown=e=>{cp.setPointerCapture(e.pointerId);original=true;desenhar()};cp.onpointerup=cp.onpointercancel=()=>{original=false;desenhar()};cp.oncontextmenu=e=>e.preventDefault();
  $('#edSalvar').onclick=e=>ocupar(e.target,async()=>{
    if(aplicar){if(!intacta())aplicar(motorPronto().inteiro(tudo()));return voltar()}
    if(intacta()&&foto.original?.blob.type==='image/jpeg'){await entregar(null,foto.original);mexida=false;return}
    const c=motorPronto().inteiro(tudo());desenhar();await entregar(c,foto.original);c.width=c.height=0;mexida=false;
  });
  $('#edAntesDepois').onclick=e=>{if(intacta()){avisar('Mude algo na foto primeiro.');return}abrirColagem([foto,motorPronto().inteiro(tudo())],['Antes','Depois']);desenhar()};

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
    if(dedos.size===2){if(pintando){pintando=false;ult=null;pele.cancelar();mascara();mostra=0;telas();desenhar()}p0=null}
    else if(dedos.size===1&&aba==='bronze'&&estado==='pronto'&&(ferr==='mais'||ferr==='menos')){pele.guardar();pintando=true;ult=null;mexida=true;pincel(e)}
    m0=meio();d0=m0.d;
  };
  cv.onpointermove=e=>{
    if(!dedos.has(e.pointerId))return;dedos.set(e.pointerId,[e.clientX,e.clientY]);
    if(pintando)return pincel(e);
    if(p0&&Math.hypot(e.clientX-p0[0],e.clientY-p0[1])>8)p0=null;
    const m=meio();if(dedos.size>1&&d0){const k=Math.max(1,Math.min(8,vista.k*m.d/d0)),f=k/vista.k;vista.x=m.x-(m0.x-vista.x)*f;vista.y=m.y-(m0.y-vista.y)*f;vista.k=k;d0=m.d}
    else if(vista.k>1){vista.x+=m.x-m0.x;vista.y+=m.y-m0.y}
    m0=m;olhar();
  };
  cv.onpointerup=cv.onpointercancel=e=>{
    dedos.delete(e.pointerId);parar();if(dedos.size){m0=meio();d0=m0.d;p0=null;return}
    if(Math.abs(vista.k/kPintado-1)>.15)medir(); // redesenha nítido no novo zoom
    if(p0&&e.type==='pointerup'&&aba==='rosto'&&estRosto==='pronto'&&rosto.faces.length>1){
      const r=cv.getBoundingClientRect(),f=rosto.em((e.clientX-r.left)/r.width*foto.width,(e.clientY-r.top)/r.height*foto.height);
      if(f){f.ativo=!f.ativo;CASA.clear();for(const[id,,o]of BRINCADEIRAS)if(o.ops)CASA.set(id,rosto.deformar(o.ops));texturasRosto();mostrarAneis()}
    }
    if(p0&&e.type==='pointerup'&&ferr==='toque'&&aba==='bronze'&&estado==='pronto'){const[x,y]=local(e);pele.guardar();const n=pele.varinha(x,y);mexida=true;mascara();telas();mostrarArea();if(n>.6)avisar('Pegou muita coisa. Volte na setinha e use Pintar.')}
  };
}
