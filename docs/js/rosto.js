// Rosto: acha boca, olhos e contorno, prepara as áreas de retoque, maquiagem, cabelo e brincadeiras.
import {novoCanvas,ctx} from './fotos.js';
import {media} from './motor.js';
import {IA,baixar,visao} from './pele.js';

let ia;
export function prepararRosto(progresso=()=>{}){
  return ia??=(async()=>{
    let s=0;const[V,m]=await Promise.all([visao(),baixar(IA+'rosto.task',3758596,v=>progresso(Math.min(1,s+=v)))]);
    return V.FaceLandmarker.createFromOptions(V.arquivos,{baseOptions:{modelAssetBuffer:m,delegate:'CPU'},runningMode:'IMAGE',numFaces:6,minFaceDetectionConfidence:.4});
  })().catch(e=>{ia=null;throw e});
}
/* ---------- opções ---------- */
export const RETOQUES=[['nada','Sem retoque',{}],['leve','Leve',{suave:.45,claro:.25}],['natural','Natural',{suave:.75,claro:.4,vico:.4}],['descansada','Descansada',{suave:.85,claro:.75,vico:.7}],['caprichado','Caprichado',{suave:1,claro:.7,vico:1}]];
const cor=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255);
export const MAQUIAGENS=[['nada','Sem maquiagem',{}],
  ['nude','Nude',{batom:cor('#b5685c'),fBatom:.4,blush:.4,fio:.35,sombra:.2}],
  ['rosada','Rosada',{batom:cor('#c4566b'),fBatom:.5,blush:.6,fio:.4,sombra:.2}],
  ['pessego','Pêssego',{batom:cor('#cf6a55'),fBatom:.5,blush:.55,fio:.35,sombra:.25}],
  ['malva','Malva',{batom:cor('#9c4a5c'),fBatom:.55,blush:.45,fio:.5,sombra:.4}],
  ['vermelho','Batom vermelho',{batom:cor('#b01f2e'),fBatom:.75,blush:.35,fio:.6,sombra:.2}],
  ['noite','Noite',{batom:cor('#7d2f3d'),fBatom:.65,blush:.5,fio:.95,sombra:.85}]];
// cor, claridade que o fio deve ter (0 a 1) e contraste
export const CABELOS=[['nada','Natural',null],['preto','Preto','#2a2624',.13,.8],['castanho','Castanho','#6b4a35',.27,1],['chocolate','Chocolate','#5a3022',.22,1],['mel','Mel','#a8743f',.42,1.15],['loiro','Loiro','#d8aa6e',.63,1.2],['platinado','Platinado','#ddd2bf',.7,1.15],['ruivo','Ruivo','#a8492a',.36,1.1],['cereja','Cereja','#6e1a2a',.22,1.05],['grisalho','Grisalho','#a5a4a3',.55,1.25],['rosa','Rosa','#d9799a',.55,1.15],['azul','Azul','#3d62a8',.36,1.1],['roxo','Roxo','#6e4596',.33,1.1],['verde','Verde','#3f8a68',.42,1.1]]
  .map(([id,n,c,alvo,ganho])=>[id,n,c&&{cor:cor(c),alvo,ganho},c]);
// Deformações em unidades de largura do rosto. e: aumenta (+) ou diminui (-). d: empurra [para fora, para cima].
const OLHOS=(e,r=.27)=>[{p:'olhoE',r,e},{p:'olhoD',r,e}], par=(p,r,d)=>[{p:p+'E',r,d:[-d[0],d[1]]},{p:p+'D',r,d}];
export const BRINCADEIRAS=[['nada','Normal',{}],
  ['velha','Mais velha',{velho:1,cab:'grisalho',ops:[...par('papada',.3,[.02,-.035]),...OLHOS(-.1),{p:'nariz',r:.25,e:.1},...par('canto',.16,[0,-.02])]}],
  ['crianca','Criança',{suave:1,blush:.5,ops:[...OLHOS(.33,.3),{p:'nariz',r:.22,e:-.28},{p:'boca',r:.26,e:-.14},{p:'queixo',r:.55,d:[0,.075]},...par('papada',.36,[-.045,.02]),...par('bochecha',.28,[.022,0]),{p:'testa',r:.6,e:.1}]}],
  ['sorriso','Sorriso',{ops:[...par('canto',.17,[.022,.042]),...par('bochecha',.22,[0,.018])]}],
  ['fino','Rosto fino',{ops:[...par('papada',.42,[-.055,.01]),...par('bochecha',.32,[-.022,0])]}],
  ['bochechas','Bochechas',{blush:.4,ops:[{p:'bochechaE',r:.33,e:.36},{p:'bochechaD',r:.33,e:.36}]}],
  ['olhao','Olhos enormes',{ops:OLHOS(.42,.3)}],
  ['narigao','Narigão',{ops:[{p:'nariz',r:.3,e:.45}]}],
  ['bocao','Bocão',{ops:[{p:'boca',r:.36,e:.42}]}],
  ['brava','Brava',{ops:[...par('sobra',.17,[-.012,-.045]),...par('canto',.17,[0,-.045])]}],
  ['cabecao','Cabeção',{ops:[{p:'meio',r:1.25,e:.4}]}],
  ['et','Extraterrestre',{suave:1,ops:[...OLHOS(.4,.3),{p:'testa',r:.75,e:.3},{p:'queixo',r:.5,d:[0,.06]},...par('papada',.42,[-.09,.02]),{p:'boca',r:.26,e:-.3},{p:'nariz',r:.2,e:-.35}]}]];

/* ---------- pontos do rosto ---------- */
const OVAL=[10,338,297,332,284,251,389,356,454,323,361,288,397,365,379,378,400,377,152,148,176,149,150,136,172,58,132,93,234,127,162,21,54,103,67,109];
const BOCA=[61,146,91,181,84,17,314,405,321,375,291,409,270,269,267,0,37,39,40,185], DENTRO=[78,95,88,178,87,14,317,402,318,324,308,415,310,311,312,13,82,81,80,191];
const OLHO=[[33,7,163,144,145,153,154,155,133,173,157,158,159,160,161,246],[263,249,390,373,374,380,381,382,362,398,384,385,386,387,388,466]];
const SOBRA=[[70,63,105,66,107,55,65,52,53,46],[300,293,334,296,336,285,295,282,283,276]];
const CILIO=[[33,246,161,160,159,158,157,173],[263,466,388,387,386,385,384,398]];
const PALPEBRA=[[226,247,30,29,27,28,56,190],[446,467,260,259,257,258,286,414]];
const BIGODE=[[129,203,206,216],[358,423,426,436]], OLHEIRA=[[31,228,229,230,231],[261,448,449,450,451]];
const TESTA=[104,69,108,151,337,299,333], TOPO=[103,67,109,10,338,297,332], CEJA=[63,105,66,9,296,334,293];

export class Rosto{
  constructor(foto,pele){this.foto=foto;this.pele=pele}
  async achar(){
    const det=await prepararRosto(),W=this.foto.width,H=this.foto.height;
    const olhar=(x,y,l,a)=>{ // procura num pedaço da foto e devolve em pontos da foto inteira
      const k=Math.min(1,1280/Math.max(l,a)),c=novoCanvas(l*k,a*k),t=ctx(c);t.imageSmoothingQuality='high';t.drawImage(this.foto,x,y,l,a,0,0,c.width,c.height);
      return det.detect(c).faceLandmarks.map(f=>f.map(p=>({x:x+p.x*l,y:y+p.y*a})));
    };
    let r=olhar(0,0,W,H);
    // Rostos pequenos: olha de perto cada mancha de rosto que ficou sem pontos.
    for(const b of this.manchas()){
      const cx=(b.x0+b.x1)/2,cy=(b.y0+b.y1)/2;if(r.some(f=>Math.hypot(f[1].x-cx,f[1].y-cy)<(b.x1-b.x0+b.y1-b.y0)*.4))continue;
      const l=Math.max(b.x1-b.x0,b.y1-b.y0)*2.2,x=Math.max(0,cx-l/2),y=Math.max(0,cy-l/2);r=r.concat(olhar(x,y,Math.min(W-x,l),Math.min(H-y,l)));
    }
    this.faces=r.map(P=>{
      const d=(a,b)=>Math.hypot(P[a].x-P[b].x,P[a].y-P[b].y),fw=Math.max(d(234,454),d(10,152)*.76),u={x:P[10].x-P[152].x,y:P[10].y-P[152].y},n=Math.hypot(u.x,u.y)||1;
      const cima={x:u.x/n,y:u.y/n},lado={x:-cima.y,y:cima.x},m=(...i)=>({x:i.reduce((s,k)=>s+P[k].x,0)/i.length,y:i.reduce((s,k)=>s+P[k].y,0)/i.length});
      const pts={olhoE:m(33,133),olhoD:m(263,362),nariz:m(1,4),boca:m(13,14),queixo:m(152),testa:m(151),meio:m(10,152),cantoE:m(61),cantoD:m(291),papadaE:m(172,136),papadaD:m(397,365),bochechaE:m(50,205),bochechaD:m(280,425),sobraE:m(107,55),sobraD:m(336,285)};
      return{P,fw,cima,lado,pts,ativo:true};
    }).filter(f=>f.fw>24);
    const p=this.pele;let n=0;const h=new Float64Array(101);
    for(let i=0;i<p.cabelo.length;i++)if(p.cabelo[i]>.7){n++;h[Math.round((p.R[i]*.299+p.G[i]*.587+p.B[i]*.114)*100)]++}
    this.temCabelo=n>p.cabelo.length*.0012;let s=0,k=0;while(k<100&&(s+=h[k])<n/2)k++;this.luzCabelo=k/100;
    return this.faces.length;
  }
  ativos(){return this.faces.filter(f=>f.ativo)}
  // Rosto mais próximo do ponto (em pontos da foto), se o toque caiu nele.
  em(x,y){const d=f=>Math.hypot(f.pts.meio.x-x,f.pts.meio.y-y)/f.fw,f=[...this.faces].sort((a,b)=>d(a)-d(b))[0];return f&&d(f)<.8?f:null}
  // Cabelo só das pessoas escolhidas: cada fio pertence ao rosto mais próximo.
  mapaCabelo(){
    const p=this.pele;if(this.faces.every(f=>f.ativo))return p.cabelo;
    const o=p.cabelo.slice(),k=this.foto.width/p.w;for(let i=0;i<o.length;i++){if(o[i]<.05)continue;const x=(i%p.w)*k,y=(i/p.w|0)*k;let m=1e9,a=true;for(const f of this.faces){const d=Math.hypot(f.pts.testa.x-x,f.pts.testa.y-y)/f.fw;if(d<m){m=d;a=f.ativo}}if(!a)o[i]=0}return o;
  }
  manchas(){ // pedaços ligados de pele de rosto
    const{w,h,face}=this.pele,k=this.foto.width/w,v=new Uint8Array(w*h),r=[];
    for(let i=0;i<v.length;i++){if(v[i]||face[i]<.5)continue;const f=[i];v[i]=1;let n=0,x0=w,x1=0,y0=h,y1=0;
      while(f.length){const q=f.pop(),x=q%w,y=q/w|0;n++;if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y;
        for(const[a,b]of[[x-1,y],[x+1,y],[x,y-1],[x,y+1]])if(a>=0&&b>=0&&a<w&&b<h&&!v[b*w+a]&&face[b*w+a]>=.5){v[b*w+a]=1;f.push(b*w+a)}}
      if(n>50)r.push({n,x0:x0*k,x1:(x1+1)*k,y0:y0*k,y1:(y1+1)*k})}
    return r.sort((a,b)=>b.n-a.n).slice(0,6);
  }
  // Duas imagens com as áreas: a = pele, boca, pálpebra, bochecha; b = contorno dos olhos, brilho, linhas, tamanho do rosto.
  areas(){
    const W=this.foto.width,H=this.foto.height,mai=Math.max(W,H),maiorRosto=Math.max(...this.ativos().map(f=>f.fw)),M=Math.min(2048,mai,620/maiorRosto*mai),k=M/mai,w=Math.max(1,Math.round(W*k)),h=Math.max(1,Math.round(H*k));
    const a=new Uint8Array(w*h*4),b=new Uint8Array(w*h*4);for(let i=0;i<w*h;i++)b[i*4+2]=128;
    for(const f of this.ativos()){
      const fw=f.fw*k,R=fw*.95,c=f.pts.meio,x0=Math.max(0,Math.floor(c.x*k-R)),y0=Math.max(0,Math.floor(c.y*k-R)),x1=Math.min(w,Math.ceil(c.x*k+R)),y1=Math.min(h,Math.ceil(c.y*k+R)),l=x1-x0,t=y1-y0;if(l<4||t<4)continue;
      const cv=novoCanvas(l,t),x=cv.getContext('2d',{willReadFrequently:true}),pt=i=>{const q=typeof i==='number'?f.P[i]:i;return[q.x*k-x0,q.y*k-y0]};
      const via=(ps,fecha)=>{x.beginPath();ps.forEach((i,n)=>{const q=pt(i);n?x.lineTo(...q):x.moveTo(...q)});if(fecha)x.closePath()};
      const cheio=(ps,s='#fff')=>{via(ps,true);x.fillStyle=s;x.fill()};
      const curva=(ps,esp,s='#fff')=>{const q=ps.map(pt);x.beginPath();x.moveTo(...q[0]);for(let i=1;i<q.length-1;i++)x.quadraticCurveTo(...q[i],(q[i][0]+q[i+1][0])/2,(q[i][1]+q[i+1][1])/2);x.lineTo(...q.at(-1));x.lineWidth=Math.max(.7,esp*fw);x.lineCap=x.lineJoin='round';x.strokeStyle=s;x.stroke()};
      const camada=(fn,bl)=>{x.globalAlpha=1;x.fillStyle='#000';x.fillRect(0,0,l,t);fn();x.globalAlpha=1;const d=x.getImageData(0,0,l,t).data,o=new Float32Array(l*t);for(let i=0;i<o.length;i++)o[i]=d[i*4];const r=Math.max(1,Math.round(bl*fw));return media(media(o,l,t,r),l,t,r)};
      const mover=(i,dl,dc)=>{const q=typeof i==='number'?f.P[i]:i;return{x:q.x+(f.lado.x*dl+f.cima.x*dc)*f.fw,y:q.y+(f.lado.y*dl+f.cima.y*dc)*f.fw}};
      const entre=(A,B,v)=>A.map((i,n)=>({x:f.P[i].x*(1-v)+f.P[B[n]].x*v,y:f.P[i].y*(1-v)+f.P[B[n]].y*v}));
      const pele=camada(()=>{cheio(OVAL);for(const s of[0,1]){cheio(OLHO[s],'#000');curva([...OLHO[s],OLHO[s][0]],.03,'#000');cheio(SOBRA[s],'#000');curva([...SOBRA[s],SOBRA[s][0]],.02,'#000')}cheio(BOCA,'#000');curva([...BOCA,BOCA[0]],.02,'#000');for(const i of[98,327]){const[q,r]=pt(i);x.fillStyle='#000';x.beginPath();x.arc(q,r,fw*.035,0,7);x.fill()}},.014);
      const boca=camada(()=>{cheio(BOCA);cheio(DENTRO,'#000')},.007);
      const palp=camada(()=>{for(const s of[0,1]){x.globalAlpha=.55;cheio([...CILIO[s],...[...PALPEBRA[s]].reverse()]);x.globalAlpha=1;curva(CILIO[s],.03)}},.012);
      const boch=camada(()=>{for(const s of['E','D']){const q=mover(f.pts['bochecha'+s],s==='E'?-.035:.035,.03),[X,Y]=pt(q),r=.17*fw,g=x.createRadialGradient(X,Y,0,X,Y,r);g.addColorStop(0,'#fff');g.addColorStop(.5,'#888');g.addColorStop(1,'#000');x.globalCompositeOperation='lighten';x.fillStyle=g;x.fillRect(X-r,Y-r,2*r,2*r);x.globalCompositeOperation='source-over'}},.01);
      const fio=camada(()=>{for(const s of[0,1]){const q=CILIO[s],fim=mover(q[0],s?.022:-.022,.012);curva([fim,...q],.013)}},.004);
      const claro=camada(()=>{cheio(OLHO[0]);cheio(OLHO[1]);cheio(DENTRO)},.004);
      const linhas=(s,dc)=>{const cu=(ps,e)=>curva(dc?ps.map(i=>mover(i,0,dc)):ps,e,s);
        x.globalAlpha=.75;cu(entre(TESTA,CEJA,.3),.008);cu(entre(TESTA,TOPO,.1),.009);x.globalAlpha=.5;cu(entre(TESTA,TOPO,.5).slice(1,6),.007);
        x.globalAlpha=1;for(const L of BIGODE)cu(L,.013);
        for(const e of[0,1]){const sg=e?1:-1,A=e?263:33;x.globalAlpha=.7;for(const[u,v]of[[.085,.05],[.1,.006],[.085,-.045]])cu([mover(A,sg*.022,v*.25),mover(A,sg*(.022+u*.55),v*.75),mover(A,sg*(.022+u),v*1.15)],.007);
          x.globalAlpha=.75;cu(OLHEIRA[e],.009);x.globalAlpha=.4;cu(OLHEIRA[e].slice(1).map(i=>mover(i,sg*.01,-.03)),.007);
          const C=e?291:61;x.globalAlpha=.8;cu([mover(C,sg*.012,-.015),mover(C,sg*.03,-.06),mover(C,sg*.028,-.11)],.011);
          const G=e?336:107;x.globalAlpha=.7;cu([mover(G,-sg*.035,-.035),mover(G,-sg*.042,.02),mover(G,-sg*.036,.05)],.008)}};
      const esc=camada(()=>linhas('#fff',0),.0035),luz=camada(()=>linhas('#fff',-.014),.006);
      const p=this.pele,kp=p.w/w;
      for(let j=0;j<t;j++)for(let i=0;i<l;i++){
        const n=j*l+i,o=((y0+j)*w+x0+i)*4,X=Math.min(p.w-1.001,Math.max(0,(x0+i+.5)*kp-.5)),Y=Math.min(p.h-1.001,Math.max(0,(y0+j+.5)*kp-.5)),q=(Y|0)*p.w+(X|0),u=X%1,v=Y%1,F=p.face,s=(F[q]*(1-u)+(F[q+1]||0)*u)*(1-v)+((F[q+p.w]||0)*(1-u)+(F[q+p.w+1]||0)*u)*v,S=Math.max(0,Math.min(1,(s-.25)/.5));
        const poe=(d,z,val)=>{if(val>d[o+z])d[o+z]=val};
        poe(a,0,pele[n]*S);poe(a,1,boca[n]);poe(a,2,palp[n]);poe(a,3,boch[n]*S*(pele[n]/255));poe(b,0,fio[n]);poe(b,1,claro[n]);
        b[o+2]=Math.max(0,Math.min(255,b[o+2]-(esc[n]*.5-luz[n]*.22)*S));poe(b,3,Math.min(255,f.fw/mai*255));
      }
    }
    return{w,h,a,b};
  }
  // Mapa de deslocamento: para cada ponto da saída, de onde vem na foto.
  deformar(ops){
    if(!ops?.length||!this.ativos().length)return null;
    const W=this.foto.width,H=this.foto.height,k=512/Math.max(W,H),w=Math.max(2,Math.round(W*k)),h=Math.max(2,Math.round(H*k)),d=new Float32Array(w*h*2);
    for(const f of this.ativos())for(const o of ops){
      const c=f.pts[o.p],r=o.r*f.fw,x0=Math.max(0,Math.floor((c.x-r)*k)),x1=Math.min(w-1,Math.ceil((c.x+r)*k)),y0=Math.max(0,Math.floor((c.y-r)*k)),y1=Math.min(h-1,Math.ceil((c.y+r)*k));
      const mx=o.d?(f.lado.x*o.d[0]+f.cima.x*o.d[1])*f.fw:0,my=o.d?(f.lado.y*o.d[0]+f.cima.y*o.d[1])*f.fw:0;
      for(let j=y0;j<=y1;j++)for(let i=x0;i<=x1;i++){const X=(i+.5)/k-c.x,Y=(j+.5)/k-c.y,q=1-(X*X+Y*Y)/(r*r);if(q<=0)continue;const g=q*q,n=(j*w+i)*2;
        if(o.d){d[n]-=mx*g/W;d[n+1]-=my*g/H}else{d[n]-=X*o.e*g/W;d[n+1]-=Y*o.e*g/H}}
    }
    return{w,h,d};
  }
  // Pedaço da foto em volta do maior rosto, para as miniaturas.
  recorte(){const f=[...this.ativos()].sort((a,b)=>b.fw-a.fw)[0],W=this.foto.width,H=this.foto.height,c=f?f.pts.testa:{x:W/2,y:H/2},l=Math.min(W,H,f?f.fw*2:1e9),x=Math.max(0,Math.min(W-l,c.x-l/2)),y=Math.max(0,Math.min(H-l,c.y-l*.42));return[x/W,y/H,l/W,l/H]}
}
