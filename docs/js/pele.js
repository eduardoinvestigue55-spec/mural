// Encontra a pele e separa rosto, braços, pernas e tronco. Tudo roda no aparelho.
import {novoCanvas,ctx} from './fotos.js';
import {media} from './motor.js';
export const IA=new URL('../ia/',import.meta.url).href;
const M_PELE=IA+'pele.tflite';
const M_POSE=IA+'pose.task';
const LADO=640, N=256;
export const PARTES={rosto:1,bracos:2,pernas:3,tronco:4};

export async function baixar(url,total,soma){
  const r=await fetch(url);if(!r.ok)throw new Error('modelo '+r.status);
  const l=r.body.getReader(),p=[];let n=0;
  for(;;){const{done,value}=await l.read();if(done)break;p.push(value);n+=value.length;soma(value.length/total)}
  const o=new Uint8Array(n);let k=0;for(const v of p){o.set(v,k);k+=v.length}return o;
}
let ia,vis;
export const visao=()=>vis??=import(IA+'vision_bundle.mjs').then(async V=>({ImageSegmenter:V.ImageSegmenter,PoseLandmarker:V.PoseLandmarker,FaceLandmarker:V.FaceLandmarker,arquivos:await V.FilesetResolver.forVisionTasks(IA+'wasm')})).catch(e=>{vis=null;throw e});
export function preparar(progresso=()=>{}){
  return ia??=(async()=>{
    let s=0;const soma=v=>progresso(Math.min(1,s+=v)),total=16371837+5777746;
    const [V,a,b]=await Promise.all([visao(),baixar(M_PELE,total,soma),baixar(M_POSE,total,soma)]);
    const arq=await V.arquivos;
    const seg=await V.ImageSegmenter.createFromOptions(arq,{baseOptions:{modelAssetBuffer:a,delegate:'CPU'},runningMode:'IMAGE',outputConfidenceMasks:true,outputCategoryMask:false});
    const pose=await V.PoseLandmarker.createFromOptions(arq,{baseOptions:{modelAssetBuffer:b,delegate:'CPU'},runningMode:'IMAGE',numPoses:4,minPoseDetectionConfidence:.4});
    return{seg,pose};
  })().catch(e=>{ia=null;throw e});
}

// Roda a IA em um quadrado da foto e soma o resultado no mapa de trabalho.
function passada(seg,foto,q,ac,w,h,peso){
  const c=novoCanvas(N,N),x=ctx(c);x.fillStyle='#808080';x.fillRect(0,0,N,N);x.imageSmoothingQuality='high';
  const e=foto.width/w;x.drawImage(foto,q.x*e,q.y*e,q.l*e,q.l*e,0,0,N,N);
  const r=seg.segment(c),m=r.confidenceMasks.map(k=>k.getAsFloat32Array().slice());r.close?.();
  const x0=Math.max(0,Math.floor(q.x)),x1=Math.min(w,Math.ceil(q.x+q.l)),y0=Math.max(0,Math.floor(q.y)),y1=Math.min(h,Math.ceil(q.y+q.l));
  for(let y=y0;y<y1;y++){
    const v=Math.max(0,Math.min(N-1.001,(y+.5-q.y)/q.l*N-.5)),j=v|0,fy=v-j;
    for(let i=x0;i<x1;i++){
      const u=Math.max(0,Math.min(N-1.001,(i+.5-q.x)/q.l*N-.5)),k=u|0,fx=u-k,p=j*N+k;
      const f=a=>(a[p]*(1-fx)+a[p+1]*fx)*(1-fy)+(a[p+N]*(1-fx)+a[p+N+1]*fx)*fy,o=y*w+i;
      ac.corpo[o]+=f(m[2])*peso;ac.rosto[o]+=f(m[3])*peso;ac.cabelo[o]+=f(m[1])*peso;ac.gente[o]+=(1-f(m[0]))*peso;ac.n[o]+=peso;
    }
  }
}
function caixa(a,w,h,corte){
  let x0=w,x1=0,y0=h,y1=0,n=0;for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(a[y*w+x]>corte){n++;if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y}
  return n>w*h*.002?{x0,x1:x1+1,y0,y1:y1+1}:null;
}
const seg2=(px,py,a,b)=>{const dx=b.x-a.x,dy=b.y-a.y,t=Math.max(0,Math.min(1,((px-a.x)*dx+(py-a.y)*dy)/(dx*dx+dy*dy+1e-6)));return Math.hypot(px-a.x-t*dx,py-a.y-t*dy)};

export class Pele{
  constructor(foto){
    const k=Math.min(1,LADO/Math.max(foto.width,foto.height));
    const c=novoCanvas(foto.width*k,foto.height*k),x=ctx(c,{willReadFrequently:true});x.imageSmoothingQuality='high';x.drawImage(foto,0,0,c.width,c.height);
    const w=this.w=c.width,h=this.h=c.height,n=w*h,d=x.getImageData(0,0,w,h).data;this.foto=foto;this.c=c;
    this.R=new Float32Array(n);this.G=new Float32Array(n);this.B=new Float32Array(n);
    for(let i=0;i<n;i++){this.R[i]=d[i*4]/255;this.G[i]=d[i*4+1]/255;this.B[i]=d[i*4+2]/255}
    this.auto=new Float32Array(n);this.parte=new Uint8Array(n);this.edicao=new Float32Array(n);this.passos=[];this.frente=[];this.achou={};this.face=new Float32Array(n);this.cabelo=new Float32Array(n);
  }
  async achar(){
    const{seg,pose}=await preparar(),w=this.w,h=this.h,n=w*h;
    const novo=()=>({cabelo:new Float32Array(n),corpo:new Float32Array(n),rosto:new Float32Array(n),gente:new Float32Array(n),n:new Float32Array(n)});
    const ac=novo(),L=Math.max(w,h);
    passada(seg,this.foto,{x:(w-L)/2,y:(h-L)/2,l:L},ac,w,h,1);
    // Olha de novo, mais de perto, só onde há gente.
    const b=caixa(ac.gente,w,h,.5);
    if(b){
      const lb=(b.x1-b.x0)*1.15,ab=(b.y1-b.y0)*1.1,l=Math.max(lb,ab),mx=(b.x0+b.x1)/2,my=(b.y0+b.y1)/2;
      if(l<L*.85)passada(seg,this.foto,{x:mx-l/2,y:my-l/2,l},ac,w,h,1.5);
      const curto=Math.min(lb,ab),t=Math.max(curto,l*.55);
      if(t<l*.8)for(const s of[-1,1]){const dx=lb>ab?s*(l-t)/2:0,dy=lb>ab?0:s*(l-t)/2;passada(seg,this.foto,{x:mx+dx-t/2,y:my+dy-t/2,l:t},ac,w,h,1.2)}
    }
    for(let i=0;i<n;i++){const c=ac.corpo[i]/ac.n[i],r=ac.rosto[i]/ac.n[i];this.auto[i]=Math.min(1,c+r);this.parte[i]=r>c?1:5;this.face[i]=r;this.cabelo[i]=ac.cabelo[i]/ac.n[i]}
    // Junta cada ponto de pele ao osso mais próximo.
    const ps=pose.detect(this.c).landmarks||[];
    const corpos=ps.map(p=>{
      const P=p.map(q=>({x:q.x*w,y:q.y*h,v:q.visibility??1})),tam=Math.max(Math.hypot(P[11].x-P[23].x,P[11].y-P[23].y),Math.hypot(P[12].x-P[24].x,P[12].y-P[24].y),8);
      return{P,tam};
    });
    const ossos=[[2,.13,[[11,13],[13,15],[15,19],[12,14],[14,16],[16,20]]],[3,.2,[[23,25],[25,27],[27,31],[24,26],[26,28],[28,32]]],[4,.24,[[11,12],[11,23],[12,24],[23,24],[11,24],[12,23]]]];
    if(corpos.length)for(let y=0;y<h;y++)for(let x=0;x<w;x++){
      const i=y*w+x;if(this.auto[i]<.1||this.parte[i]===1)continue;let m=1e9,q=4;
      for(const{P,tam}of corpos)for(const[id,raio,ls]of ossos)for(const[a,z]of ls){const d=seg2(x,y,P[a],P[z])/(raio*tam);if(d*tam<m){m=d*tam;q=id}}
      this.parte[i]=q;
    }
    const conta=[0,0,0,0,0,0];for(let i=0;i<n;i++)if(this.auto[i]>.5)conta[this.parte[i]]++;
    this.achou={pose:corpos.length>0,total:conta.reduce((a,b)=>a+b,0)>n*.002};
    for(const[k,v]of Object.entries(PARTES))this.achou[k]=conta[v]>n*.0008;
    return this.achou;
  }
  // partes: null (tudo) ou lista de números
  base(partes){
    const n=this.w*this.h,o=new Float32Array(n);
    if(!partes)o.set(this.auto);
    else if(partes.length){const s=new Float32Array(n);for(let i=0;i<n;i++)s[i]=partes.includes(this.parte[i])?1:0;const r=media(s,this.w,this.h,4);for(let i=0;i<n;i++)o[i]=this.auto[i]*r[i]}
    for(let i=0;i<n;i++){const e=this.edicao[i];if(e>0)o[i]=Math.max(o[i],e);else if(e<0)o[i]*=1+e}
    return o;
  }
  // Máscara no tamanho de trabalho; rápida, usada enquanto o dedo pinta.
  crua(partes){const p=this.base(partes),d=new Float32Array(p.length*4);for(let i=0;i<p.length;i++)d[i*4+3]=p[i];return{w:this.w,h:this.h,d}}
  // Máscara fina: segue as bordas da foto em tamanho cheio (filtro guiado por cor).
  fina(partes){return this.guiada(this.base(partes))}
  guiada(p){
    const{w,h,R,G,B}=this,n=w*h,r=6,e=4e-4,f=a=>media(a,w,h,r),mul=(a,b)=>{const o=new Float32Array(n);for(let i=0;i<n;i++)o[i]=a[i]*b[i];return o};
    const g=this.guia??={r:f(R),g:f(G),b:f(B),rr:f(mul(R,R)),rg:f(mul(R,G)),rb:f(mul(R,B)),gg:f(mul(G,G)),gb:f(mul(G,B)),bb:f(mul(B,B))};
    const mp=f(p),pr=f(mul(p,R)),pg=f(mul(p,G)),pb=f(mul(p,B)),A=[0,0,0,0].map(()=>new Float32Array(n));
    for(let i=0;i<n;i++){
      const a=g.rr[i]-g.r[i]**2+e,b=g.rg[i]-g.r[i]*g.g[i],c=g.rb[i]-g.r[i]*g.b[i],d=g.gg[i]-g.g[i]**2+e,q=g.gb[i]-g.g[i]*g.b[i],k=g.bb[i]-g.b[i]**2+e;
      const x=pr[i]-g.r[i]*mp[i],y=pg[i]-g.g[i]*mp[i],z=pb[i]-g.b[i]*mp[i];
      const c0=d*k-q*q,c1=c*q-b*k,c2=b*q-c*d,D=a*c0+b*c1+c*c2;
      const ar=(c0*x+c1*y+c2*z)/D,ag=(c1*x+(a*k-c*c)*y+(b*c-a*q)*z)/D,ab=(c2*x+(b*c-a*q)*y+(a*d-b*b)*z)/D;
      A[0][i]=ar;A[1][i]=ag;A[2][i]=ab;A[3][i]=mp[i]-ar*g.r[i]-ag*g.g[i]-ab*g.b[i];
    }
    const o=A.map(a=>media(a,w,h,3)),t=new Float32Array(n*4);for(let i=0;i<n;i++)for(let j=0;j<4;j++)t[i*4+j]=o[j][i];
    return{w,h,d:t};
  }
  guardar(){this.passos.push(this.edicao.slice());if(this.passos.length>25)this.passos.shift();this.frente=[]}
  cancelar(){const e=this.passos.pop();if(e)this.edicao=e}
  voltar(){const e=this.passos.pop();if(e){this.frente.push(this.edicao);this.edicao=e}}
  avancar(){const e=this.frente.pop();if(e){this.passos.push(this.edicao);this.edicao=e}}
  corEm(x,y){let r=0,g=0,b=0,n=0;for(let j=-2;j<=2;j++)for(let i=-2;i<=2;i++){const X=x+i|0,Y=y+j|0;if(X>=0&&Y>=0&&X<this.w&&Y<this.h){const k=Y*this.w+X;r+=this.R[k];g+=this.G[k];b+=this.B[k];n++}}return n?[r/n,g/n,b/n]:null}
  // Diferença de cor; dá menos importância à luz, para pegar pele na sombra.
  dif(i,c){const r=this.R[i]-c[0],g=this.G[i]-c[1],b=this.B[i]-c[2],l=r*.3+g*.59+b*.11;return Math.sqrt(l*l*.22+(r-l)**2+(g-l)**2+(b-l)**2)}
  // Pincel esperto: dentro do círculo, só pega o que tem cor parecida com a do centro.
  pintar(x,y,raio,sinal){
    const c=this.corEm(x,y);if(!c)return;const{w,h}=this;
    for(let j=Math.max(0,y-raio|0);j<Math.min(h,y+raio);j++)for(let i=Math.max(0,x-raio|0);i<Math.min(w,x+raio);i++){
      const D=Math.hypot(i-x,j-y)/raio;if(D>1)continue;const k=j*w+i,d=this.dif(k,c),v=Math.max(0,Math.min(1,(.13-d)/.06))*Math.min(1,(1-D)*3);
      const a=this.edicao[k];if(sinal>0)this.edicao[k]=a<0?Math.min(1,a+v*2):Math.max(a,v);else this.edicao[k]=a>0?Math.max(-1,a-v*2):Math.min(a,-v);
    }
  }
  // Um toque: espalha pela pele vizinha até a cor mudar.
  varinha(x,y){
    x|=0;y|=0;const{w,h}=this,c=this.corEm(x,y);if(!c)return 0;
    const v=new Uint8Array(w*h),f=[y*w+x];v[f[0]]=1;let n=0;
    while(f.length){
      const i=f.pop();n++;this.edicao[i]=1;const X=i%w,Y=i/w|0,q=[this.R[i],this.G[i],this.B[i]];
      for(const[a,b]of[[X-1,Y],[X+1,Y],[X,Y-1],[X,Y+1]]){if(a<0||b<0||a>=w||b>=h)continue;const k=b*w+a;if(!v[k]&&this.dif(k,c)<.12&&this.dif(k,q)<.035){v[k]=1;f.push(k)}}
    }
    // Fecha furinhos.
    const s=new Float32Array(w*h);for(let i=0;i<s.length;i++)s[i]=v[i];const m=media(s,w,h,3);for(let i=0;i<s.length;i++)if(m[i]>.55&&this.edicao[i]<1)this.edicao[i]=1;
    return n/(w*h);
  }
}
