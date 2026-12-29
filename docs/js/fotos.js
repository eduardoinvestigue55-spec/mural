// Abrir, reduzir e salvar fotos.
export const $=s=>document.querySelector(s);
export function novoCanvas(w,h){const c=document.createElement('canvas');c.width=Math.max(1,Math.round(w));c.height=Math.max(1,Math.round(h));return c}

let tempo;
export function avisar(t){const a=$('#aviso');a.textContent=t;a.classList.add('on');clearTimeout(tempo);tempo=setTimeout(()=>a.classList.remove('on'),3800)}

// Usa <img>: respeita a rotação da câmera e lê HEIC no Safari.
export async function abrirFoto(blob,maior){
  const url=URL.createObjectURL(blob);
  try{
    const i=new Image();i.src=url;await i.decode();
    return reduzir(i,i.naturalWidth,i.naturalHeight,maior);
  }finally{URL.revokeObjectURL(url)}
}
export function reduzir(f,w,h,maior){
  const k=Math.min(1,maior/Math.max(w,h)),c=novoCanvas(w*k,h*k),x=c.getContext('2d');
  x.imageSmoothingQuality='high';x.drawImage(f,0,0,c.width,c.height);return c;
}
export function escolher(varias){
  return new Promise(ok=>{
    const e=$('#arquivos');e.multiple=varias;e.value='';
    e.onchange=()=>ok([...e.files]);e.oncancel=()=>ok([]);e.click();
  });
}
export async function abrirVarias(blobs,maior){
  const r=[];let ruins=0;
  for(const b of blobs){try{r.push(await abrirFoto(b,maior))}catch{ruins++}}
  if(ruins)avisar(ruins===1?'Uma foto não pôde ser aberta.':ruins+' fotos não puderam ser abertas.');
  return r;
}
export const paraJpeg=c=>new Promise((ok,no)=>c.toBlob(b=>b?ok(b):no(new Error('jpeg')),'image/jpeg',.94));
