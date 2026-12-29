// Efeitos de um toque. Cada um recebe as medidas da foto (m) e devolve os ajustes.
// Todo ajuste vale 0 quando neutro, então a "força" é só multiplicar.
const lim=(v,a,b)=>Math.max(a,Math.min(b,v)), lin=v=>Math.pow(Math.max(v,.004),2.2);

export function medirFoto(d){ // d: pixels RGBA de uma cópia pequena
  const h=new Float64Array(256),n=d.length/4;let r=0,g=0,b=0,q=0;
  for(let i=0;i<d.length;i+=4){
    const R=d[i],G=d[i+1],B=d[i+2];h[Math.round(R*.299+G*.587+B*.114)]++;
    const mx=Math.max(R,G,B),mn=Math.min(R,G,B);
    if(mx>40&&mx<245&&mx-mn<mx*.22){r+=R;g+=G;b+=B;q++}
  }
  const pc=p=>{let s=0;for(let i=0;i<256;i++){s+=h[i];if(s>=n*p)return i/255}return 1};
  const soma=(a,z)=>{let s=0;for(let i=a;i<z;i++)s+=h[i];return s/n};
  const m={p1:pc(.005),p25:pc(.25),p50:pc(.5),p99:pc(.995),escuro:soma(0,70),claro:soma(215,256),quente:0,verde:0};
  // Só corrige a cor quando há cinza suficiente para confiar.
  if(q>n*.12){const t=(r+g+b)/3;m.quente=lim((b-r)/t,-.25,.25);m.verde=lim((2*g-r-b)/t/2,-.12,.12)}
  return m;
}
const subir=(m,alvo,f)=>lim(Math.log2(lin(alvo)/lin(m.p50))*f,-.08,1.4);
export const EFEITOS=[
  ['original','Original',()=>({})],
  ['melhorar','Melhorar',m=>({exp:subir(m,.47,.45),som:.22+m.escuro*.6,luz:-.12-m.claro*.4,preto:lim(m.p1*.7,0,.12),branco:lim((1-m.p99)*.7,0,.15),con:.1,cla:.22,vib:.24,tem:m.quente*.45,tin:-m.verde*.5})],
  ['contraluz','Contra a luz',m=>({som:.75+m.escuro*.45,exp:lim(.28+m.escuro*.3-m.claro*.2,0,.6),luz:-.6,con:.12,cla:.3,vib:.24,tem:.05})],
  ['sombras','Clarear sombras',m=>({som:.6+m.escuro*.3,luz:-.15,cla:.15,vib:.12})],
  ['ceu','Céu azul',m=>({azulS:.55,azulL:-.32,cianoS:.4,cianoL:-.22,cianoH:.035,luz:-.4,som:.18,cla:.2,vib:.1})],
  ['agua','Água cristalina',m=>({azulS:.25,azulL:0,azulH:-.02,cianoS:.6,cianoL:.1,cianoH:-.01,verdeH:.05,exp:.05,luz:-.25,som:.2,cla:.3,vib:.15})],
  ['por','Pôr do sol',m=>({tem:.2,tin:.05,luz:-.35,som:.15,con:.1,vib:.35,cla:.12,sepS:.25})],
  ['pele','Pele natural',m=>({exp:subir(m,.5,.3)+.08,som:.28,luz:-.22,cla:-.22,vib:.06,tem:.035,tin:.015})],
  ['praia','Praia',m=>({exp:.12,tem:.08,azulS:.3,azulH:-.03,cianoS:.4,luz:-.4,som:.3,vib:.25,cla:.15})],
  ['verde','Natureza',m=>({verdeS:.4,verdeL:-.06,verdeH:.02,azulS:.2,som:.25,luz:-.3,cla:.28,con:.08,vib:.15})],
  ['comida','Comida',m=>({exp:subir(m,.52,.35)+.08,tem:.07,som:.25,con:.12,cla:.3,vib:.38})],
  ['noite','Noite',m=>({exp:lim(subir(m,.34,.4),0,.9),som:.45,luz:-.5,con:.15,cla:.1,vib:.12,tem:-.06,preto:.02})],
  ['festa','Festa',m=>({exp:subir(m,.48,.35),som:.4,luz:-.45,con:.12,vib:.3,cla:.15,tem:m.quente*.4})],
  ['filme','Filme',m=>({fade:.6,con:.1,vib:-.12,sat:-.08,tem:.05,sepS:-.4,sepL:.35,vin:.2})],
  ['suave','Suave',m=>({exp:.18,som:.35,luz:-.25,con:-.2,cla:-.15,fade:.35,sat:-.08,tem:.03})],
  ['pb','Preto e branco',m=>({pb:1,con:.22,cla:.35,som:.15,luz:-.15,vin:.15})]
].map(([id,nome,fn])=>({id,nome,fn}));
