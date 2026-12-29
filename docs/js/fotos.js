// Abrir e salvar fotos sem perder qualidade.
export const $=s=>document.querySelector(s);
export function novoCanvas(w,h){const c=document.createElement('canvas');c.width=Math.max(1,Math.round(w));c.height=Math.max(1,Math.round(h));return c}

// O iPhone fotografa em Display P3, com mais cores que o sRGB. Trabalha em P3 quando o aparelho mostra e o navegador aceita.
export const P3=(()=>{try{
  if(!(matchMedia('(color-gamut: p3)').matches||location.hash==='#p3'))return false;
  const x=novoCanvas(1,1).getContext('2d',{colorSpace:'display-p3'}),g=novoCanvas(1,1).getContext('webgl2');
  return x.getContextAttributes?.().colorSpace==='display-p3'&&!!g&&'drawingBufferColorSpace' in g&&'unpackColorSpace' in g;
}catch{return false}})();
export const ctx=(c,o)=>c.getContext('2d',P3?{...o,colorSpace:'display-p3'}:o);

let tempo;
export function avisar(t){const a=$('#aviso');a.textContent=t;a.classList.add('on');clearTimeout(tempo);tempo=setTimeout(()=>a.classList.remove('on'),3800)}

const AREA=24.6e6, AREA_SEGURA=16.7e6; // pontos; celulares antigos só aceitam a segunda
export function reduzir(f,w,h,maior,area=AREA){
  const k=Math.min(1,maior/Math.max(w,h),Math.sqrt(area/(w*h))),c=novoCanvas(w*k,h*k),x=ctx(c);
  let ok=false;
  if(x){x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.imageSmoothingQuality='high';x.drawImage(f,0,0,c.width,c.height);
    try{ok=x.getImageData(c.width-1,c.height-1,1,1).data[3]===255}catch{}}
  if(!ok&&area>AREA_SEGURA){c.width=c.height=0;return reduzir(f,w,h,maior,AREA_SEGURA)}
  if(!ok)throw new Error('memória');
  return c;
}
// Usa <img>: respeita a rotação da câmera e lê HEIC no Safari.
export async function abrirFoto(blob,maior){
  const url=URL.createObjectURL(blob);
  try{
    const i=new Image();i.src=url;await i.decode();
    const c=reduzir(i,i.naturalWidth,i.naturalHeight,maior);
    c.original={blob,w:i.naturalWidth,h:i.naturalHeight,dados:await lerDados(blob).catch(()=>null)};
    return c;
  }finally{URL.revokeObjectURL(url)}
}
export function escolher(varias){
  return new Promise(ok=>{
    const e=$('#arquivos');e.multiple=varias;e.value='';
    e.onchange=()=>ok([...e.files]);e.oncancel=()=>ok([]);e.click();
  });
}
export async function abrirVarias(blobs,maior){
  const r=[];let ruins=0;
  for(const b of blobs){try{r.push(await abrirFoto(b,maior))}catch(e){console.error(e);ruins++}}
  if(ruins)avisar(ruins===1?'Uma foto não pôde ser aberta.':ruins+' fotos não puderam ser abertas.');
  return r;
}

/* ---------- salvar ---------- */
// Sobe a qualidade até o arquivo ficar do porte do original.
export async function paraJpeg(c,original){
  const faz=q=>new Promise((ok,no)=>c.toBlob(b=>b?ok(b):no(new Error('jpeg')),'image/jpeg',q));
  let b;const alvo=(original?.blob.size||0)*(original?Math.min(1,c.width*c.height/(original.w*original.h)):1);
  for(const q of[.96,.985,1]){b=await faz(q);if(b.size>=alvo*.97)break}
  return original?.dados?gravarDados(b,original.dados):b;
}

/* ---------- dados da câmera (EXIF) ---------- */
// Leva data, câmera e lente para a foto salva, para ela ficar no dia certo da galeria. Não leva a localização.
const T0={0x10F:1,0x110:1,0x132:1}, TE={0x829A:1,0x829D:1,0x8822:1,0x8827:1,0x9003:1,0x9004:1,0x9010:1,0x9011:1,0x9012:1,0x9201:1,0x9202:1,0x9203:1,0x9204:1,0x9207:1,0x9209:1,0x920A:1,0x9291:1,0x9292:1,0xA402:1,0xA403:1,0xA405:1,0xA406:1,0xA432:1,0xA433:1,0xA434:1};
const TAM=[0,1,1,2,4,8,1,1,2,4,8,4,8];
export async function lerDados(blob){
  const v=new DataView(await blob.slice(0,262144).arrayBuffer());if(v.byteLength<4||v.getUint16(0)!==0xFFD8)return null;
  for(let p=2;p+4<v.byteLength;){
    const m=v.getUint16(p),n=v.getUint16(p+2);if((m&0xFF00)!==0xFF00||m===0xFFDA)return null;
    if(m===0xFFE1&&v.getUint32(p+4)===0x45786966)return separar(new DataView(v.buffer,p+10,Math.min(n-8,v.byteLength-p-10)));
    p+=2+n;
  }
  return null;
}
function separar(v){
  const le=v.getUint16(0)===0x4949,ler=(o,quer)=>{
    const r=[];let sub=0;for(let i=0,n=v.getUint16(o,le);i<n;i++){
      const e=o+2+i*12,tag=v.getUint16(e,le),tipo=v.getUint16(e+2,le),q=v.getUint32(e+4,le),t=TAM[tipo]*q;if(tag===0x8769)sub=v.getUint32(e+8,le);
      if(!quer[tag]||!t||t>2048)continue;const s=t>4?v.getUint32(e+8,le):e+8;if(s+t>v.byteLength)continue;
      r.push({tag,tipo,q,b:new Uint8Array(v.buffer.slice(v.byteOffset+s,v.byteOffset+s+t))});
    }return[r,sub]};
  const[z,sub]=ler(v.getUint32(4,le),T0),x=sub?ler(sub,TE)[0]:[];return z.length||x.length?{le,z,x}:null;
}
async function gravarDados(blob,{le,z,x}){
  const tam=l=>2+l.length*12+4+l.reduce((s,e)=>s+(e.b.length>4?e.b.length+(e.b.length&1):0),0);
  const p={tag:0x8769,tipo:4,q:1,b:new Uint8Array(4)},a=[...z,p].sort((m,n)=>m.tag-n.tag),n0=tam(a),total=8+n0+tam(x),o=new Uint8Array(10+total),v=new DataView(o.buffer,10);
  new DataView(p.b.buffer).setUint32(0,8+n0,le);
  const c=new DataView(o.buffer);c.setUint16(0,0xFFE1);c.setUint16(2,8+total);c.setUint32(4,0x45786966);
  v.setUint16(0,le?0x4949:0x4D4D);v.setUint16(2,42,le);v.setUint32(4,8,le);
  const ifd=(l,i)=>{v.setUint16(i,l.length,le);let d=i+2+l.length*12+4;l.forEach((e,k)=>{const q=i+2+k*12;v.setUint16(q,e.tag,le);v.setUint16(q+2,e.tipo,le);v.setUint32(q+4,e.q,le);if(e.b.length>4){v.setUint32(q+8,d,le);o.set(e.b,10+d);d+=e.b.length+(e.b.length&1)}else o.set(e.b,10+q+8)})};
  ifd(a,8);ifd(x,8+n0);
  // Tira o EXIF que o navegador possa ter posto e coloca este no começo.
  const h=new DataView(await blob.slice(0,65536*2).arrayBuffer()),partes=[blob.slice(0,2),o];let i=2;
  while(i+4<h.byteLength){const m=h.getUint16(i);if((m&0xFFF0)!==0xFFE0)break;const n=2+h.getUint16(i+2);if(!(m===0xFFE1&&h.getUint32(i+4)===0x45786966))partes.push(blob.slice(i,i+n));i+=n}
  partes.push(blob.slice(i));return new Blob(partes,{type:'image/jpeg'});
}
