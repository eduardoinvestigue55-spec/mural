import {$,avisar,escolher,abrirVarias,paraJpeg} from './fotos.js';
import * as colagem from './colagem.js';
import * as editor from './editor.js';

const pilha=['inicio'];
function mostrar(id){document.querySelectorAll('.tela').forEach(t=>t.classList.toggle('ativa',t.id===id));if(id==='colagem')colagem.medir();if(id==='editor')editor.medir()}
export function ir(id){pilha.push(id);mostrar(id)}
export function voltar(){pilha.pop();mostrar(pilha.at(-1))}
export function inicio(){pilha.length=1;mostrar('inicio')}

export const LADO_EDICAO=8192, ladoColagem=n=>n<=4?4096:n<=6?3200:2400;
export async function abrirColagem(fotos,legendas){
  if(!fotos.length)return;
  colagem.iniciar(fotos,legendas);ir('colagem');
}
export function abrirEditor(foto,aoAplicar,comeco){editor.iniciar(foto,aoAplicar,comeco);ir('editor')}

document.querySelectorAll('[data-ir]').forEach(b=>b.onclick=async()=>{
  const q=b.dataset.ir,um=q==='editar'||q==='rosto',arq=await escolher(!um);
  if(!arq.length)return;
  if(um){const [f]=await abrirVarias(arq.slice(0,1),LADO_EDICAO);if(f)abrirEditor(f,null,q==='rosto'?'rosto':'efeitos');return}
  const max=q==='antes'?2:colagem.MAX;
  if(arq.length>max)avisar(`Usei as primeiras ${max} fotos.`);
  abrirColagem(await abrirVarias(arq.slice(0,max),ladoColagem(Math.min(max,arq.length))),q==='antes'?['Antes','Depois']:null);
});
document.querySelectorAll('[data-voltar]').forEach(b=>b.onclick=()=>{
  const t=pilha.at(-1);
  if(t==='editor'&&editor.mexeu()&&!confirm('Sair sem salvar as mudanças desta foto?'))return;
  if(t==='colagem'&&!confirm('Sair e perder esta colagem?'))return;
  voltar();
});
document.querySelectorAll('.abas').forEach(n=>n.addEventListener('click',e=>{
  const b0=e.target.closest('[data-para]'),p=b0?.dataset.para;if(!p)return;
  n.querySelectorAll('[data-para]').forEach(b=>b.classList.toggle('on',b===b0));
  n.parentElement.querySelectorAll('[data-aba]').forEach(a=>a.hidden=a.dataset.aba!==p);
  n.dispatchEvent(new CustomEvent('aba',{detail:p}));
}));

// Resultado: o arquivo já fica pronto antes do toque, como o iPhone exige para compartilhar.
let pronto,url;
const mb=n=>(n/1048576).toFixed(1).replace('.',',')+' MB', lados=(w,h)=>`${w} × ${h}`;
// canvas nulo: nada mudou, devolve o próprio arquivo original.
export async function entregar(canvas,original){
  const b=canvas?await paraJpeg(canvas,original):original.blob,w=canvas?canvas.width:original.w,h=canvas?canvas.height:original.h;
  pronto=new File([b],`IMG_${new Date().toISOString().slice(0,19).replace(/\D/g,'')}.jpg`,{type:'image/jpeg'});
  URL.revokeObjectURL(url);url=URL.createObjectURL(pronto);$('#resImg').src=url;
  $('#resInfo').textContent=`JPEG, ${lados(w,h)}, ${mb(b.size)}`;
  $('#resOrig').textContent=!original?'':!canvas?'Nada mudou: é o arquivo original.':`Original: ${lados(original.w,original.h)}, ${mb(original.blob.size)}`;
  const pode=!!navigator.canShare?.({files:[pronto]});
  $('#resDica').textContent=pode?'Toque em Salvar foto e escolha "Salvar Imagem".':'Se preferir, segure o dedo na foto para salvar.';
  ir('resultado');
}
$('#resSalvar').onclick=async()=>{
  if(navigator.canShare?.({files:[pronto]})){
    try{await navigator.share({files:[pronto]})}catch(e){if(e.name!=='AbortError')avisar('Não deu certo. Segure o dedo na foto e escolha Salvar.')}
  }else{const a=document.createElement('a');a.href=url;a.download=pronto.name;a.click()}
};
$('#resInicio').onclick=inicio;
export async function ocupar(botao,fn){
  const t=botao.textContent;botao.disabled=true;botao.textContent='Aguarde';
  await new Promise(r=>setTimeout(r,30));
  try{await fn()}catch(e){console.error(e);avisar('Não consegui terminar. Tente de novo.')}
  finally{botao.disabled=false;botao.textContent=t}
}
colagem.montar();editor.montar();
addEventListener('resize',()=>{colagem.medir();editor.medir()});
document.addEventListener('gesturestart',e=>e.preventDefault());
if('serviceWorker' in navigator&&location.hostname!=='127.0.0.1')navigator.serviceWorker.register('sw.js').catch(()=>{});
