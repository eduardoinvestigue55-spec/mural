// Desenha a foto com os efeitos usando a placa de vídeo do aparelho.
import {novoCanvas,ctx,P3} from './fotos.js';
export const AJUSTES=['exp','som','luz','preto','branco','con','cla','vib','sat','tem','tin','fade','vin','pb','sepS','sepL','azulS','azulL','azulH','cianoS','cianoL','cianoH','verdeS','verdeL','verdeH'];
export const TONS={natural:[.55,.95,1.35],dourado:[.36,.78,1.5],moreno:[.95,1.38,1.78]};
const VS=`#version 300 es
in vec2 p;out vec2 uv;void main(){uv=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0,1);}`;
const FS=`#version 300 es
precision highp float;
in vec2 uv;out vec4 sai;
uniform sampler2D uImg,uBase,uMasc;
uniform float ${AJUSTES.join(',')},tan_,ver;
uniform vec3 absor;
uniform sampler2D uR1,uR2,uCab,uDef;
uniform vec4 rec;uniform vec2 prop;uniform float maior,suave,claro,vico,fBatom,blush,fio,sombra,velho,fDef,fCab,cabMeio,cabAlvo,cabGanho;uniform vec3 batom,cabCor;
vec3 lin(vec3 c){return mix(c/12.92,pow((c+.055)/1.055,vec3(2.4)),step(.04045,c));}
vec3 gam(vec3 c){c=max(c,0.);return mix(c*12.92,1.055*pow(c,vec3(1./2.4))-.055,step(.0031308,c));}
float lum(vec3 c){return dot(c,vec3(.299,.587,.114));}
vec3 hsv(vec3 c){vec4 K=vec4(0.,-1./3.,2./3.,-1.);vec4 a=mix(vec4(c.bg,K.wz),vec4(c.gb,K.xy),step(c.b,c.g));vec4 q=mix(vec4(a.xyw,c.r),vec4(c.r,a.yzx),step(a.x,c.r));float d=q.x-min(q.w,q.y);return vec3(abs(q.z+(q.w-q.y)/(6.*d+1e-6)),d/(q.x+1e-6),q.x);}
vec3 rgb(vec3 c){vec3 q=abs(fract(c.xxx+vec3(1.,2./3.,1./3.))*6.-3.);return c.z*mix(vec3(1),clamp(q-1.,0.,1.),c.y);}
float faixa(float h,float c,float l){float d=abs(h-c);d=min(d,1.-d);return 1.-smoothstep(l*.45,l,d);}
// Suaviza só as marcas de tamanho médio (linhas e manchas). Poros e contornos ficam, para não parecer plástico.
vec3 rosto(vec3 s,vec3 s0,vec2 q){
  vec4 a=textureLod(uR1,q,0.),b=textureLod(uR2,q,0.);float Y;
  if(a.r>.004&&(suave>0.||velho>0.)){
    vec2 e=b.a*prop;float t=b.a*maior,l1=max(0.,log2(t*.006)),l2=max(0.,log2(t*.012));
    vec3 mid=vec3(0);for(int i=0;i<8;i++){float g=float(i)*.7854;mid+=textureLod(uImg,q+vec2(cos(g),sin(g))*e*.0065,l1).rgb;}mid=(mid+textureLod(uImg,q,l1).rgb)/9.;
    vec3 so=vec3(0);float pe=0.,Lm=lum(mid);
    for(int i=0;i<32;i++){float g=float(i)*2.39996,r=sqrt((float(i)+.5)/32.)*.058;vec2 z=q+vec2(cos(g),sin(g))*e*r;vec3 c=textureLod(uImg,z,l2).rgb;float d=lum(c)-Lm;float w=textureLod(uR1,z,0.).r*exp(-d*d/(d>0.?.045:.012))+1e-4;so+=c*w;pe+=w;}
    vec3 low=so/pe,det=s-mid,ban=mid-low;float n=lum(ban);
    float k=n<0.?1.-suave*.88:1.-suave*.5;
    vec3 liso=low+ban*k*(1.+velho*1.3)+det*(1.-suave*.22+velho*.7);
    liso+=((low-lum(low))-(liso-lum(liso)))*suave*.35;
    s=mix(s,liso,a.r);
  }
  s=mix(s,1.-(1.-s)*(1.-.10*vico),a.r);s*=mix(vec3(1),vec3(1.012,1.,.985),vico*a.r);
  s*=mix(vec3(1),vec3(.965,.95,.90),velho*a.r);
  s*=1.+(b.b-.502)*velho*1.15;
  s=mix(s,s*vec3(1.05,.74,.74),a.a*blush*.75);
  Y=lum(s);s=mix(s,clamp(batom*(Y*.92/max(lum(batom),.05)),0.,1.),a.g*fBatom);
  s=mix(s,s*vec3(.55,.43,.40),a.b*sombra*.75);s*=1.-b.r*fio*.72;
  Y=lum(s);float mx=max(s.r,max(s.g,s.b)),st=(mx-min(s.r,min(s.g,s.b)))/max(mx,.01),wc=b.g*smoothstep(.28,.6,Y)*(1.-smoothstep(.3,.55,st));
  s=mix(s,min(vec3(Y)*1.12,1.),wc*claro*.6);
  if(fCab>0.){vec4 k=textureLod(uCab,q,0.);float h=smoothstep(.25,.8,dot(k.rgb,s0)+k.a)*(1.-a.r)*fCab;Y=lum(s);
    float y=clamp(cabAlvo+(Y-cabMeio)*cabGanho*mix(1.,cabAlvo/max(cabMeio,.08),.45),0.,1.);y=mix(y,y*smoothstep(0.,max(cabMeio*.7,.03),Y),.6);
    vec3 cc=cabCor*mix(vec3(1.10,.96,.82),vec3(1),smoothstep(.1,.65,y)*.8+.2*step(cabCor.r,cabCor.b));vec3 c=cc*y/max(lum(cc),.05);float m2=max(c.r,max(c.g,c.b));if(m2>1.)c=mix(c/m2,vec3(1),clamp((m2-1.)*.5,0.,1.));s=mix(s,c,h);}
  return clamp(s,0.,1.);
}
void main(){
  vec2 tela=rec.xy+uv*rec.zw,q=tela+textureLod(uDef,tela,0.).rg*fDef;
  vec3 s0=texture(uImg,q).rgb,s=rosto(s0,s0,q);float L=lum(s);
  vec2 ab=texture(uBase,q).rg;float B=clamp(ab.x*L+ab.y,0.,1.);
  vec4 k=texture(uMasc,q);float m=smoothstep(.2,.8,dot(k.rgb,s0)+k.a);
  vec3 c=lin(s);
  // Bronzeado: a pele absorve luz como a melanina (mais azul, menos vermelho). Sombras e textura ficam.
  float brilho=smoothstep(.78,1.,min(s.r,min(s.g,s.b)));
  c*=exp(-tan_*m*(1.-.7*brilho)*absor);
  c*=vec3(1.+tem*.9,1.-tin*.6,1.-tem*.9);
  float ws=1.-smoothstep(.0,.62,B),wl=smoothstep(.45,1.,B);
  float g=exp+som*2.4*ws*smoothstep(-.03,.12,B)+luz*1.1*wl;
  c*=exp2(g);
  float j=1.-.35*clamp(max(exp,0.)+max(som,0.)*.4+max(tem,0.),0.,1.);
  if(j<.999)c=mix(c,j+(1.-j)*(1.-exp(-(c-j)/(1.-j))),step(j,c));
  c=gam(c);
  c+=(L-B)*cla*1.1;
  c=(c-preto)/(1.-preto-branco);c=clamp(c,0.,1.);
  c=con>=0.?mix(c,c*c*(3.-2.*c),con*1.6):mix(c,.5+(c-.5)*.6,-con);
  vec3 h=hsv(c);
  float cor=smoothstep(.06,.22,h.y),wa=faixa(h.x,.605,.115)*cor,wc=faixa(h.x,.5,.085)*cor,wv=faixa(h.x,.29,.14)*cor,wp=faixa(h.x,.065,.075);
  h.x=fract(h.x+wa*azulH+wc*cianoH+wv*verdeH);
  h.y*=1.+wa*azulS+wc*cianoS+wv*verdeS;
  h.y*=1.+vib*(1.-h.y)*1.3*(1.-.65*wp);
  h.y=clamp(h.y*(1.+sat),0.,1.);
  c=rgb(h);c*=1.+wa*azulL+wc*cianoL+wv*verdeL;
  float Y=lum(c);
  c=mix(c,vec3(dot(c,vec3(.36,.5,.14))),pb);
  c+=sepS*(1.-smoothstep(0.,.6,Y))*vec3(.09,.0,-.07)+sepL*smoothstep(.4,1.,Y)*vec3(.05,.02,-.06);
  c=mix(c,.09+c*.87,fade);
  vec2 v=tela-.5;c*=1.-vin*smoothstep(.12,.55,dot(v,v))*1.4;
  if(ver>0.)c=mix(c,vec3(1.,.32,.28),m*.5*ver);
  sai=vec4(clamp(c,0.,1.),1);
}`.replace(/uniform float exp,/,'uniform float expo,').replace('g=exp+','g=expo+').replace('max(exp,0.)','max(expo,0.)');

// Médias rápidas em janelas, base dos filtros que respeitam bordas.
export function media(a,w,h,r){
  const t=new Float32Array(w*h),o=new Float32Array(w*h);
  for(let y=0;y<h;y++){let s=0,n=0,l=y*w;for(let x=0;x<Math.min(r,w);x++){s+=a[l+x];n++}
    for(let x=0;x<w;x++){if(x+r<w){s+=a[l+x+r];n++}if(x-r-1>=0){s-=a[l+x-r-1];n--}t[l+x]=s/n}}
  for(let x=0;x<w;x++){let s=0,n=0;for(let y=0;y<Math.min(r,h);y++){s+=t[y*w+x];n++}
    for(let y=0;y<h;y++){if(y+r<h){s+=t[(y+r)*w+x];n++}if(y-r-1>=0){s-=t[(y-r-1)*w+x];n--}o[y*w+x]=s/n}}
  return o;
}
export class Motor{
  constructor(){
    this.cv=novoCanvas(4,4);const g=this.gl=this.cv.getContext('webgl2',{alpha:false,antialias:false,preserveDrawingBuffer:true});
    if(!g)throw new Error('webgl2');
    if(P3){g.drawingBufferColorSpace='display-p3';g.unpackColorSpace='display-p3'}
    this.maior=g.getParameter(g.MAX_TEXTURE_SIZE);
    const pr=g.createProgram();
    for(const[t,f]of[[g.VERTEX_SHADER,VS],[g.FRAGMENT_SHADER,FS]]){const s=g.createShader(t);g.shaderSource(s,f);g.compileShader(s);if(!g.getShaderParameter(s,g.COMPILE_STATUS))throw new Error(g.getShaderInfoLog(s));g.attachShader(pr,s)}
    g.linkProgram(pr);if(!g.getProgramParameter(pr,g.LINK_STATUS))throw new Error(g.getProgramInfoLog(pr));
    g.useProgram(pr);
    this.u=n=>(this.us??={})[n]??=g.getUniformLocation(pr,n==='exp'?'expo':n);
    g.bindBuffer(g.ARRAY_BUFFER,g.createBuffer());g.bufferData(g.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),g.STATIC_DRAW);
    const l=g.getAttribLocation(pr,'p');g.enableVertexAttribArray(l);g.vertexAttribPointer(l,2,g.FLOAT,false,0,0);
    this.t=['uImg','uBase','uMasc','uR1','uR2','uCab','uDef'].map((n,i)=>{const t=g.createTexture();g.activeTexture(g.TEXTURE0+i);g.bindTexture(g.TEXTURE_2D,t);
      g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE);
      g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,i?g.LINEAR:g.LINEAR_MIPMAP_LINEAR);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MAG_FILTER,g.LINEAR);
      g.uniform1i(this.u(n),i);return t});
    this.limpar();
  }
  foto(c){
    const g=this.gl;this.w=c.width;this.h=c.height;
    g.activeTexture(g.TEXTURE0);g.texImage2D(g.TEXTURE_2D,0,g.RGBA8,g.RGBA,g.UNSIGNED_BYTE,c);g.generateMipmap(g.TEXTURE_2D);
    // Luz geral de cada região, sem criar auréola nas bordas.
    const k=320/Math.max(c.width,c.height),q=novoCanvas(c.width*k,c.height*k),x=ctx(q,{willReadFrequently:true});x.imageSmoothingQuality='high';x.drawImage(c,0,0,q.width,q.height);
    const w=q.width,h=q.height,d=x.getImageData(0,0,w,h).data,L=new Float32Array(w*h),L2=new Float32Array(w*h);
    for(let i=0;i<L.length;i++){L[i]=(d[i*4]*.299+d[i*4+1]*.587+d[i*4+2]*.114)/255;L2[i]=L[i]*L[i]}
    const r=14,m=media(L,w,h,r),v=media(L2,w,h,r),A=new Float32Array(w*h),B=new Float32Array(w*h);
    for(let i=0;i<A.length;i++){const z=v[i]-m[i]*m[i];A[i]=z/(z+.008);B[i]=m[i]*(1-A[i])}
    const a=media(A,w,h,r),b=media(B,w,h,r),o=new Float32Array(w*h*4);for(let i=0;i<a.length;i++){o[i*4]=a[i];o[i*4+1]=b[i]}
    g.activeTexture(g.TEXTURE1);g.texImage2D(g.TEXTURE_2D,0,g.RGBA16F,w,h,0,g.RGBA,g.FLOAT,o);
    this.limpar();return d;
  }
  coef(n,m){const g=this.gl;g.activeTexture(g.TEXTURE0+n);g.texImage2D(g.TEXTURE_2D,0,g.RGBA16F,m?m.w:1,m?m.h:1,0,g.RGBA,g.FLOAT,m?m.d:new Float32Array([0,0,0,-1]))}
  mascara(m){this.coef(2,m)}
  cabelo(m){this.coef(5,m)}
  areas(m){const g=this.gl;[m?.a,m?.b].forEach((d,i)=>{g.activeTexture(g.TEXTURE3+i);g.texImage2D(g.TEXTURE_2D,0,g.RGBA8,m?m.w:1,m?m.h:1,0,g.RGBA,g.UNSIGNED_BYTE,d||new Uint8Array(i?[0,0,128,0]:4))})}
  deformar(m){const g=this.gl;g.activeTexture(g.TEXTURE6);g.pixelStorei(g.UNPACK_ALIGNMENT,1);g.texImage2D(g.TEXTURE_2D,0,g.RG16F,m?m.w:1,m?m.h:1,0,g.RG,g.FLOAT,m?m.d:new Float32Array(2));g.pixelStorei(g.UNPACK_ALIGNMENT,4)}
  limpar(){this.mascara(null);this.cabelo(null);this.areas(null);this.deformar(null)}
  desenhar(w,h,{aj={},forca=0,tan=0,tom='natural',ver=0,rec=[0,0,1,1],r={}}={}){
    const g=this.gl;w=Math.round(w);h=Math.round(h);if(this.cv.width!==w)this.cv.width=w;if(this.cv.height!==h)this.cv.height=h;
    g.viewport(0,0,w,h);for(const n of AJUSTES)g.uniform1f(this.u(n),(aj[n]||0)*forca);
    g.uniform1f(this.u('tan_'),tan);g.uniform3fv(this.u('absor'),TONS[tom]);g.uniform1f(this.u('ver'),ver);
    const mai=Math.max(this.w,this.h);g.uniform4fv(this.u('rec'),rec);g.uniform1f(this.u('maior'),mai);g.uniform2f(this.u('prop'),mai/this.w,mai/this.h);
    for(const n of['suave','claro','vico','fBatom','blush','fio','sombra','velho','fDef','fCab','cabMeio','cabAlvo','cabGanho'])g.uniform1f(this.u(n),r[n]||0);
    g.uniform3fv(this.u('batom'),r.batom||[1,1,1]);g.uniform3fv(this.u('cabCor'),r.cabCor||[1,1,1]);
    g.drawArrays(g.TRIANGLES,0,3);return this.cv;
  }
  // Tamanho cheio, em pedaços, para não estourar a memória do celular.
  inteiro(o){
    const c=novoCanvas(this.w,this.h),x=ctx(c),T=2048;
    for(let y=0;y<this.h;y+=T)for(let i=0;i<this.w;i+=T){const l=Math.min(T,this.w-i),a=Math.min(T,this.h-y);x.drawImage(this.desenhar(l,a,{...o,rec:[i/this.w,y/this.h,l/this.w,a/this.h]}),i,y)}
    return c;
  }
}
