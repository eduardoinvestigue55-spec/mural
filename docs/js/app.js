import {$,avisar,escolher,abrirVarias,paraJpeg} from './fotos.js';
import * as colagem from './colagem.js';
import * as editor from './editor.js';

const pilha=['inicio'];
function mostrar(id){document.querySelectorAll('.tela').forEach(t=>t.classList.toggle('ativa',t.id===id));if(id==='colagem')colagem.medir();if(id==='editor')editor.medir()}
export function ir(id){pilha.push(id);mostrar(id)}
export function voltar(){pilha.pop();mostrar(pilha.at(-1))}
export function inicio(){pilha.length=1;mostrar('inicio')}

const LADO_COLAGEM=2400, LADO_EDICAO=4096;
export async function abrirColagem(fotos,legendas){
  if(!fotos.length)return;
  colagem.iniciar(fotos,legendas);ir('colagem');
}
export function abrirEditor(foto,aoAplicar){editor.iniciar(foto,aoAplicar);ir('editor')}

document.querySelectorAll('[data-ir]').forEach(b=>b.onclick=async()=>{
  const q=b.dataset.ir,arq=await escolher(q!=='editar');
  if(!arq.length)return;
  if(q==='editar'){const [f]=await abrirVarias(arq.slice(0,1),LADO_EDICAO);if(f)abrirEditor(f);return}
  const max=q==='antes'?2:colagem.MAX;
  if(arq.length>max)avisar(`Usei as primeiras ${max} fotos.`);
  abrirColagem(await abrirVarias(arq.slice(0,max),LADO_COLAGEM),q==='antes'?['Antes','Depois']:null);
});
document.querySelectorAll('[data-voltar]').forEach(b=>b.onclick=()=>{
  const t=pilha.at(-1);
  if(t==='editor'&&editor.mexeu()&&!confirm('Sair sem salvar as mudanças desta foto?'))return;
  if(t==='colagem'&&!confirm('Sair e perder esta colagem?'))return;
  voltar();
});
document.querySelectorAll('.abas').forEach(n=>n.addEventListener('click',e=>{
  const p=e.target.dataset.para;if(!p)return;
  n.querySelectorAll('[data-para]').forEach(b=>b.classList.toggle('on',b===e.target));
  n.parentElement.querySelectorAll('[data-aba]').forEach(a=>a.hidden=a.dataset.aba!==p);
  n.dispatchEvent(new CustomEvent('aba',{detail:p}));
}));

// Resultado: o arquivo já fica pronto antes do toque, como o iPhone exige para compartilhar.
let pronto,url;
export async function entregar(canvas){
  const b=await paraJpeg(canvas);
  pronto=new File([b],`mural-${new Date().toISOString().slice(0,19).replace(/\D/g,'')}.jpg`,{type:'image/jpeg'});
  URL.revokeObjectURL(url);url=URL.createObjectURL(pronto);$('#resImg').src=url;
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
