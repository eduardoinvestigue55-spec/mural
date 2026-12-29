// Desenha a foto com os efeitos usando a placa de vídeo do aparelho.
import {novoCanvas} from './fotos.js';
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
vec3 lin(vec3 c){return mix(c/12.92,pow((c+.055)/1.055,vec3(2.4)),step(.04045,c));}
vec3 gam(vec3 c){c=max(c,0.);return mix(c*12.92,1.055*pow(c,vec3(1./2.4))-.055,step(.0031308,c));}
float lum(vec3 c){return dot(c,vec3(.299,.587,.114));}
vec3 hsv(vec3 c){vec4 K=vec4(0.,-1./3.,2./3.,-1.);vec4 a=mix(vec4(c.bg,K.wz),vec4(c.gb,K.xy),step(c.b,c.g));vec4 q=mix(vec4(a.xyw,c.r),vec4(c.r,a.yzx),step(a.x,c.r));float d=q.x-min(q.w,q.y);return vec3(abs(q.z+(q.w-q.y)/(6.*d+1e-6)),d/(q.x+1e-6),q.x);}
vec3 rgb(vec3 c){vec3 q=abs(fract(c.xxx+vec3(1.,2./3.,1./3.))*6.-3.);return c.z*mix(vec3(1),clamp(q-1.,0.,1.),c.y);}
float faixa(float h,float c,float l){float d=abs(h-c);d=min(d,1.-d);return 1.-smoothstep(l*.45,l,d);}
void main(){
  vec3 s=texture(uImg,uv).rgb;float L=lum(s);
  vec2 ab=texture(uBase,uv).rg;float B=clamp(ab.x*L+ab.y,0.,1.);
  vec4 k=texture(uMasc,uv);float m=smoothstep(.2,.8,dot(k.rgb,s)+k.a);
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
  vec2 v=uv-.5;c*=1.-vin*smoothstep(.12,.55,dot(v,v))*1.4;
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
    this.maior=Math.min(4096,g.getParameter(g.MAX_TEXTURE_SIZE));
    const pr=g.createProgram();
    for(const[t,f]of[[g.VERTEX_SHADER,VS],[g.FRAGMENT_SHADER,FS]]){const s=g.createShader(t);g.shaderSource(s,f);g.compileShader(s);if(!g.getShaderParameter(s,g.COMPILE_STATUS))throw new Error(g.getShaderInfoLog(s));g.attachShader(pr,s)}
    g.linkProgram(pr);if(!g.getProgramParameter(pr,g.LINK_STATUS))throw new Error(g.getProgramInfoLog(pr));
    g.useProgram(pr);
    this.u=n=>(this.us??={})[n]??=g.getUniformLocation(pr,n==='exp'?'expo':n);
    g.bindBuffer(g.ARRAY_BUFFER,g.createBuffer());g.bufferData(g.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),g.STATIC_DRAW);
    const l=g.getAttribLocation(pr,'p');g.enableVertexAttribArray(l);g.vertexAttribPointer(l,2,g.FLOAT,false,0,0);
    this.t=['uImg','uBase','uMasc'].map((n,i)=>{const t=g.createTexture();g.activeTexture(g.TEXTURE0+i);g.bindTexture(g.TEXTURE_2D,t);
      g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE);
      g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,i?g.LINEAR:g.LINEAR_MIPMAP_LINEAR);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MAG_FILTER,g.LINEAR);
      g.uniform1i(this.u(n),i);return t});
    this.mascara(null);
  }
  foto(c){
    const g=this.gl;this.w=c.width;this.h=c.height;
    g.activeTexture(g.TEXTURE0);g.texImage2D(g.TEXTURE_2D,0,g.RGBA8,g.RGBA,g.UNSIGNED_BYTE,c);g.generateMipmap(g.TEXTURE_2D);
    // Luz geral de cada região, sem criar auréola nas bordas.
    const k=320/Math.max(c.width,c.height),q=novoCanvas(c.width*k,c.height*k),x=q.getContext('2d',{willReadFrequently:true});x.imageSmoothingQuality='high';x.drawImage(c,0,0,q.width,q.height);
    const w=q.width,h=q.height,d=x.getImageData(0,0,w,h).data,L=new Float32Array(w*h),L2=new Float32Array(w*h);
    for(let i=0;i<L.length;i++){L[i]=(d[i*4]*.299+d[i*4+1]*.587+d[i*4+2]*.114)/255;L2[i]=L[i]*L[i]}
    const r=14,m=media(L,w,h,r),v=media(L2,w,h,r),A=new Float32Array(w*h),B=new Float32Array(w*h);
    for(let i=0;i<A.length;i++){const z=v[i]-m[i]*m[i];A[i]=z/(z+.008);B[i]=m[i]*(1-A[i])}
    const a=media(A,w,h,r),b=media(B,w,h,r),o=new Float32Array(w*h*4);for(let i=0;i<a.length;i++){o[i*4]=a[i];o[i*4+1]=b[i]}
    g.activeTexture(g.TEXTURE1);g.texImage2D(g.TEXTURE_2D,0,g.RGBA16F,w,h,0,g.RGBA,g.FLOAT,o);
    this.mascara(null);return d;
  }
  mascara(m){const g=this.gl;g.activeTexture(g.TEXTURE2);g.texImage2D(g.TEXTURE_2D,0,g.RGBA16F,m?m.w:1,m?m.h:1,0,g.RGBA,g.FLOAT,m?m.d:new Float32Array([0,0,0,-1]))}
  desenhar(w,h,aj,forca,tan=0,tom='natural',ver=0){
    const g=this.gl;w=Math.round(w);h=Math.round(h);if(this.cv.width!==w)this.cv.width=w;if(this.cv.height!==h)this.cv.height=h;
    g.viewport(0,0,w,h);for(const n of AJUSTES)g.uniform1f(this.u(n),(aj[n]||0)*forca);
    g.uniform1f(this.u('tan_'),tan);g.uniform3fv(this.u('absor'),TONS[tom]);g.uniform1f(this.u('ver'),ver);
    g.drawArrays(g.TRIANGLES,0,3);return this.cv;
  }
}
