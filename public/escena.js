// Escena en 3D: mar, cielo y globos en un lienzo, la guirnalda en otro y el osito en otro.
// WebGL sin librerías. Si el celular no lo permite, el juego usa las imágenes fijas de siempre.
const Escena = (() => {
  const E = { ok: false, capa: null, decoran: true, tinte: [1, 1, 1, 0], salta() {}, acomoda() {} };
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return E;
  const id = x => document.getElementById(x), mezcla = (a, b, k) => a + (b - a) * k, raiz = document.documentElement;

  // ---------- herramientas ----------
  function abre(lienzo, op) {
    const g = lienzo.getContext('webgl', { premultipliedAlpha: true, antialias: false, depth: false, stencil: false, ...op }); if (!g) return null;
    lienzo.addEventListener('webglcontextlost', e => { e.preventDefault(); apaga(); }); lienzo.addEventListener('webglcontextrestored', () => { clearTimeout(vuelve); vuelve = setTimeout(arma, 150); }); return g;
  }
  // Se compila todo de una vez y se pregunta por el resultado cuando ya está: así no se congela la pantalla
  function programa(g, vs, fs) {
    const p = g.createProgram(), ss = [[g.VERTEX_SHADER, vs], [g.FRAGMENT_SHADER, fs]].map(([tipo, src]) => { const s = g.createShader(tipo); g.shaderSource(s, src); g.compileShader(s); g.attachShader(p, s); return s; });
    g.bindAttribLocation(p, 0, 'a'); g.linkProgram(p); return { g, p, ss, u: {} };
  }
  async function terminados(prs) {
    for (const x of prs) {
      const { g, p, ss, u } = x, k = g.getExtension('KHR_parallel_shader_compile');
      for (let i = 0; k && i < 300 && !g.getProgramParameter(p, k.COMPLETION_STATUS_KHR); i++) await respira();
      if (!g.getProgramParameter(p, g.LINK_STATUS)) throw new Error(g.isContextLost() ? 'contexto perdido' : ss.map(s => g.getShaderInfoLog(s)).join(' ') + g.getProgramInfoLog(p));
      for (let i = 0, n = g.getProgramParameter(p, g.ACTIVE_UNIFORMS); i < n; i++) { const k = g.getActiveUniform(p, i).name.replace('[0]', ''); u[k] = g.getUniformLocation(p, k); } await respira();
    }
  }
  const respira = () => new Promise(si => setTimeout(si, 12));
  const imagen = src => new Promise((si, no) => { const i = new Image(); i.onload = () => si(i); i.onerror = no; i.src = src; });
  const foto = async (src, alfa) => { try { return await createImageBitmap(await (await fetch(src)).blob(), { premultiplyAlpha: alfa ? 'premultiply' : 'none', colorSpaceConversion: 'none' }); } catch { return imagen(src); } };
  function textura(g, unidad, img, alfa) {
    g.activeTexture(g.TEXTURE0 + unidad); g.bindTexture(g.TEXTURE_2D, g.createTexture()); g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, alfa);
    g.texImage2D(g.TEXTURE_2D, 0, alfa ? g.RGBA : g.RGB, alfa ? g.RGBA : g.RGB, g.UNSIGNED_BYTE, img);
    for (const [k, v] of [[g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE], [g.TEXTURE_MIN_FILTER, g.LINEAR], [g.TEXTURE_MAG_FILTER, g.LINEAR]]) g.texParameteri(g.TEXTURE_2D, k, v);
  }
  function malla(g, nx, ny) {
    const v = new Float32Array((nx + 1) * (ny + 1) * 2), t = new Uint16Array(nx * ny * 6); let k = 0;
    for (let y = 0; y <= ny; y++) for (let x = 0; x <= nx; x++) { v[k++] = x / nx; v[k++] = y / ny; }
    k = 0; for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) { const a = y * (nx + 1) + x, b = a + nx + 1; t.set([a, b, a + 1, a + 1, b, b + 1], k); k += 6; }
    g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, v, g.STATIC_DRAW); g.bindBuffer(g.ELEMENT_ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ELEMENT_ARRAY_BUFFER, t, g.STATIC_DRAW);
    g.enableVertexAttribArray(0); g.vertexAttribPointer(0, 2, g.FLOAT, false, 0, 0); return t.length;
  }
  // El ruido sale de una textura. Calcularlo con fórmulas dejaba cortes rectos en el agua, porque cada GPU redondea distinto.
  const RUIDO = `uniform sampler2D gra;
vec4 n4(vec2 p){vec2 i=floor(p),f=p-i;f=f*f*(3.-2.*f);return texture2D(gra,(i+f+.5)/256.);}
float n(vec2 p){return n4(p).r;}`;
  const grano = (() => { const d = new Uint8Array(256 * 256 * 4); let s = 20261229; for (let i = 0; i < d.length; i++) { s = Math.imul(s ^ s >>> 15, 2246822519) + 1013904223 | 0; d[i] = (s ^ s >>> 13) >>> 11; } return d; })();

  // ---------- playa: la foto cobra vida ----------
  const VS_PLANO = 'attribute vec2 a;void main(){gl_Position=vec4(a*2.-1.,0.,1.);}';
  const FS_PLAYA = `precision highp float;
uniform sampler2D foto;uniform vec2 res,inc,vai,ras[4];uniform vec4 cub;uniform float t;
${RUIDO}
float red(vec2 p){vec4 k=n4(p*.62+3.1);return 1.-abs(n(p+1.8*k.gb)*2.-1.);}
vec3 F(vec2 q){return texture2D(foto,vec2(abs(mod(q.x+1.,2.)-1.),clamp(q.y,0.,1.))).rgb;}
void main(){
  vec2 q=cub.xy+vec2(gl_FragCoord.x/res.x,1.-gl_FragCoord.y/res.y)*cub.zw;
  float cerca=smoothstep(.30,1.,q.y);q+=inc*vec2(mix(.008,.036,cerca),mix(.002,.014,cerca));
  const float H=.4015,O=.592;float X=q.x*1.296;vec3 c;
  if(q.y<H){
    // nubes: dos capas que se relevan en momentos distintos en cada zona, para que no se note ningún reinicio
    float k=1.-q.y/H,A=.085*(.2+k)*smoothstep(0.,.16,k),f=fract(t/34.+n(vec2(X*2.2,q.y*3.)+31.)*.9),m=.5-.5*cos(6.28318*f),g=fract(f+.5);
    vec2 w=(n4(vec2(X*5.,q.y*11.+t*.05)).rg-.5)*.016*k;
    c=mix(F(q+w-vec2(A*(g-.5),0.)),F(q+w-vec2(A*(f-.5),0.)),m);
    c+=vec3(.10,.07,.06)*exp(-6.*length(vec2(X-.42+.05*sin(t*.11),q.y-.10)))*(.8+.2*sin(t*.4));
  }else{
    float ola=.5+.5*sin(vai.x+sin(X*2.6)*.8),orilla=O-.010+.040*vai.y*pow(ola,1.4)+(n(vec2(X*5.,t*.13))-.5)*.030+(n(vec2(X*19.,t*.25))-.5)*.008;
    float d=orilla-q.y;vec3 arena=vec3(0.),cielo=vec3(0.);
    if(q.y>O-.054){arena=F(vec2(q.x,.622+abs(q.y-.622)));cielo=F(vec2(q.x+(n(vec2(X*30.,q.y*170.+t*.9))-.5)*.030,H-.02-(q.y-H)*.75+(n(vec2(X*22.,q.y*120.-t))-.5)*.02));}
    if(d>0.){
      float s=clamp((q.y-H)/(O-H),0.,1.4),z=1./(s+.10),mar=sin(z*7.+t*1.7+sin(X*2.1)*1.3+X*3.);
      float A=.036*s*s+.008*s,f=fract(t/7.3+n(vec2(X*4.,q.y*3.)+57.)*1.3),m=.5-.5*cos(6.28318*f),g=fract(f+.5);
      vec2 w=vec2(.0035*sin(q.y*170.+t*1.4+X*9.)*s,mar*(.0012+.0060*min(s,1.)*(1.-.5*s)));
      vec2 a=q+w-vec2(0.,A*(f-.5)),b=q+w-vec2(0.,A*(g-.5));a.y=clamp(a.y,H+.002,.578);b.y=clamp(b.y,H+.002,.578);
      c=mix(F(b),F(a),m);c*=1.+.10*mar*min(1.,s*2.);
      // olas que ruedan hacia la orilla
      for(int i=0;i<4;i++){
        float f1=ras[i].x,semilla=ras[i].y,pos=pow(f1,1.45)*1.04,an=.026+.105*pos,env=smoothstep(0.,.16,f1)*smoothstep(1.,.84,f1);
        float e=s-pos-(n(vec2(X*2.4+semilla,t*.06))-.5)*.22*(.25+pos);
        if(env>.003&&e>-an*3.&&e<an*2.3){
          float roto=smoothstep(.26,.58,n(vec2(X*5.5+semilla,f1*2.5))),burb=n(vec2(X*85.+semilla,q.y*330.-t*2.4)),hilo=red(vec2(X*24.+semilla,q.y*150.-t*.35-f1*4.))*(.55+.6*n(vec2(X*120.,q.y*520.)));
          c=mix(c,c*vec3(.60,.70,.84),exp(-pow((e-an*.75)/(an*.60),2.))*env*.62);
          c+=vec3(.05,.10,.13)*exp(-pow((e-an*.22)/(an*.28),2.))*env;
          float blanco=exp(-pow(e/(an*.36),2.))*(.30+1.05*burb)*roto+smoothstep(-an*3.,0.,e)*step(e,0.)*smoothstep(.62,.98,hilo)*(.35+.65*roto)*.85;
          c=mix(c,vec3(1.,.972,.985),clamp(blanco,0.,1.)*env*.92);
        }
      }
      float br=n(vec2(X*360.+t*.5,q.y*820.+t*1.1))*n(vec2(X*210.-t*.7,q.y*520.-t*.9));c+=vec3(1.,.90,.94)*smoothstep(.62,.88,br)*smoothstep(1.,.25,s)*smoothstep(0.,.05,s)*.60;
      // lámina de agua sobre la arena
      float lam=smoothstep(O-.052,O-.004,q.y);
      if(lam>0.){
        vec3 ag=mix(arena*vec3(.80,.80,.90),cielo,.60);c=mix(c,ag,lam*.86);
        vec2 pe=vec2(X*30.+.4*sin(t*.3),(q.y-orilla)*105.);float enc=smoothstep(.74,.97,red(pe))*(.45+.75*n(vec2(X*150.,(q.y-orilla)*560.)))*smoothstep(.062,.004,d)*lam;c=mix(c,vec3(1.,.985,.99),clamp(enc,0.,1.)*.80);
      }
      float bor=smoothstep(.0,.0014,d)*smoothstep(.0135,.0015,d);if(bor>0.)c=mix(c,vec3(1.,.985,.99),bor*(.40+.60*smoothstep(.30,.58,n(vec2(X*110.,q.y*520.)))));
    }else{
      float tope=O+.034+(n(vec2(X*5.,3.))-.5)*.030,moj=smoothstep(tope+.020,tope-.012,q.y);c=mix(arena,mix(arena*vec3(.78,.76,.83),cielo,.20),moj*.85);c*=1.-.20*smoothstep(-.0055,0.,d);
      c*=1.+.05*(n(vec2(X*3.-t*.05,q.y*5.))-.5);
    }
  }
  gl_FragColor=vec4(c,1.);
}`;
  // El mar se pinta aparte, por trozos y a unos 30 por segundo. Aquí se funden los dos últimos, y por eso se ve continuo.
  const FS_UNE = `precision highp float;uniform sampler2D A,B,gra;uniform vec2 res,tex,ta,tb;uniform vec4 tinte;uniform float k;
void main(){vec2 u=gl_FragCoord.xy/res;vec3 c=mix(texture2D(A,clamp(u*ta,vec2(.5),ta-.5)/tex).rgb,texture2D(B,clamp(u*tb,vec2(.5),tb-.5)/tex).rgb,k);
c=mix(c,tinte.rgb,tinte.a);gl_FragColor=vec4(c+(texture2D(gra,gl_FragCoord.xy/256.).b-.5)/200.,1.);}`;

  // ---------- globos: esfera calculada en cada punto, con luz y reflejos ----------
  const VS_GLOBO = `attribute vec2 a;uniform vec2 res,cen;uniform float r,ang;varying vec2 p;
void main(){p=mix(vec2(-1.22,-3.5),vec2(1.22,1.28),a);float s=sin(ang),c=cos(ang);vec2 q=cen+r*vec2(p.x*c-p.y*s,-(p.x*s+p.y*c));gl_Position=vec4(q.x/res.x*2.-1.,1.-q.y/res.y*2.,0.,1.);}`;
  const FS_GLOBO = `precision highp float;varying vec2 p;uniform vec3 c1,c2;uniform vec2 inc;uniform float r,ang,t,giro,mitad,oro,alfa,hilo;
float R(float v){return sqrt(max(1.-v*v,0.))*(1.+.085*v);}
void main(){
  float px=1.4/r,v=p.y/1.14;vec4 o=vec4(0.);
  if(hilo>0.){float y=-p.y-1.20,x=.075*sin(y*2.6-t*2.1+c1.r*9.)*min(y,1.)+ang*-.35*y*y*.3;float g=max(.016,px*.55);float h=smoothstep(g+px,g-px*.3,abs(p.x-x))*step(0.,y)*step(y,2.1*hilo);o=vec4(vec3(1.,.97,.95),1.)*h*.85;}
  float k=-p.y-1.105;if(k>0.&&k<.16){float w=.030+.075*smoothstep(.02,.16,k),h=smoothstep(w+px,w-px,abs(p.x));vec3 q=mix(c1,c2,mitad*.5)*(.74+.35*smoothstep(w,-w,p.x));o=mix(o,vec4(q,1.),h);}
  if(abs(v)<1.){
    float w=R(v),h=smoothstep(w,w-px*1.3,abs(p.x));
    if(h>0.){
      float z=sqrt(max(w*w-p.x*p.x,0.)),dr=(R(min(v+.01,1.))-R(max(v-.01,-1.)))/.0228;vec3 N=normalize(vec3(p.x,-w*dr,z+.0001));
      float s=sin(ang),c=cos(ang);vec3 M=vec3(N.x*c-N.y*s,N.x*s+N.y*c,N.z);
      float lado=p.x*cos(giro)+z*sin(giro);vec3 col=c1;
      if(mitad>0.){vec3 cr=vec3(1.,.965,.975);col=mix(c1,cr,smoothstep(-.34,-.05,lado));col=mix(col,c2,smoothstep(.05,.34,lado));}
      vec3 L=normalize(vec3(-.58+inc.x*.9,.66+inc.y*.5,.62)),V=vec3(0.,0.,1.),B=reflect(-V,M);
      float dif=dot(M,L)*.5+.5,fr=pow(1.-M.z,3.5);
      vec3 cie=mix(vec3(.90,.76,.78),mix(vec3(1.,.87,.92),vec3(.70,.85,1.),smoothstep(.05,.75,B.y)),smoothstep(-.10,.05,B.y));
      vec3 amb=mix(vec3(.93,.80,.84),vec3(.86,.93,1.),M.y*.5+.5);
      vec3 q=col*(amb*.66+dif*vec3(.42,.40,.39));q+=col*(.05+.14*fr)*vec3(1.,.96,.98);q=mix(q,cie,.04+.30*fr);
      if(oro>0.){float e=smoothstep(-.12,.10,B.y+.05*sin(B.x*7.));q=col*mix(vec3(.55,.42,.30),vec3(1.12,1.04,.92),e)*(.62+.55*dif)+vec3(.18,.13,.05)*fr;}
      float e1=pow(max(dot(M,normalize(L+V)),0.),150.),e2=pow(max(dot(M,normalize(normalize(vec3(.62+inc.x*.6,.10,.72))+V)),0.),34.);
      q+=vec3(1.,.98,.96)*(e1*.95+e2*.20+oro*e2*.35);
      o=mix(o,vec4(q,1.),h);
    }
  }
  gl_FragColor=o*alfa;
}`;
  const VS_AVE = 'attribute vec2 a;uniform vec2 res,cen;uniform float r;varying vec2 p;void main(){p=a*2.-1.;vec2 q=cen+r*vec2(p.x,-p.y);gl_Position=vec4(q.x/res.x*2.-1.,1.-q.y/res.y*2.,0.,1.);}';
  const FS_AVE = `precision highp float;varying vec2 p;uniform float f,r;void main(){float x=abs(p.x),y=f*(.95*x-1.05*x*x)-.10*x,g=.085*(1.-x)+.018,e=1.5/r,a=smoothstep(g+e,g-e,abs(p.y-y))*step(x,.97);a=max(a,smoothstep(1.+e*4.,1.-e*4.,length(p/vec2(.10,.17))));gl_FragColor=vec4(.36,.33,.46,1.)*a*.62;}`;

  // ---------- guirnalda con relieve ----------
  const VS_GUIR = `attribute vec2 a;uniform sampler2D rel;uniform vec2 res,tile,inc,org;uniform float t;varying vec2 uv;varying vec2 mov;
void main(){uv=a;float z=texture2D(rel,a).b-.5;vec2 q=org+a*tile;float e=tile.y/150.;
float vi=sin(t*.85+q.x*.010/e)*.65+sin(t*1.9+q.x*.027/e)*.35,al=1.-a.y;
q.x+=(vi*7.*al*al+sin(t*1.5+q.x*.05/e+a.y*6.)*.9)*e+inc.x*(8.+z*20.)*e;
q.y+=(sin(t*1.05+q.x*.011/e)*3.2+sin(t*1.8+q.x*.055/e)*1.1*(.4+z))*e+inc.y*(3.+z*9.)*e;
mov=vec2(vi,sin(t*.7+q.x*.008));gl_Position=vec4(q.x/res.x*2.-1.,1.-q.y/res.y*2.,0.,1.);}`;
  const FS_GUIR = `precision highp float;varying vec2 uv,mov;uniform sampler2D img,rel;uniform vec2 inc;
void main(){vec4 c=texture2D(img,uv);vec2 n=texture2D(rel,uv).rg*2.-1.;vec3 N=vec3(n,sqrt(max(1.-dot(n,n),0.)));
vec3 L=normalize(vec3(mov.y*.75+inc.x*1.2,.35+inc.y,.75));float s=pow(max(dot(N,L),0.),60.);c.rgb*=1.+.10*dot(N.xy,vec2(mov.y*.8+inc.x*1.5,.2));c.rgb+=vec3(1.,.97,.95)*s*.17*c.a;gl_FragColor=c;}`;

  // ---------- osito con relieve ----------
  const VS_OSO = `attribute vec2 a;uniform sampler2D rel;uniform vec2 giro,cab,ori;uniform float t,late,lado,salto,apl,asp;varying vec2 uv;varying float vz;
vec3 gy(vec3 p,float a){float s=sin(a),c=cos(a);return vec3(p.x*c+p.z*s,p.y,p.z*c-p.x*s);}
vec3 gx(vec3 p,float a){float s=sin(a),c=cos(a);return vec3(p.x,p.y*c-p.z*s,p.z*c+p.y*s);}
vec3 gz(vec3 p,float a){float s=sin(a),c=cos(a);return vec3(p.x*c-p.y*s,p.x*s+p.y*c,p.z);}
void main(){uv=a;float d=texture2D(rel,a).b;vec3 p=vec3((a.x-.5)*.94,(.5-a.y)*1.04+.47,d*.60-.18);
float co=exp(-(p.x*p.x*70.+(p.y-.298)*(p.y-.298)*75.))*step(.10,p.z);p.xy+=vec2(p.x,p.y-.298)*co*late*.24;p.z+=co*late*.05;
float re=sin(t*1.7);float cu=smoothstep(.06,.24,p.y)*(1.-smoothstep(.40,.52,p.y));p.x*=1.+.018*re*cu;p.z*=1.+.030*re*cu;p.y+=.006*re*smoothstep(.12,.45,p.y);
float w=smoothstep(.44,.57,p.y);vec3 q=p-vec3(0.,.475,.02);q=gy(gx(gz(q,lado*w),cab.y*w),cab.x*w);p=q+vec3(0.,.475,.02);
float o=smoothstep(.80,.90,p.y)*smoothstep(.10,.17,abs(p.x));p.x+=o*(p.x>0.?ori.x:-ori.y)*.03;p.y+=o*(p.x>0.?ori.x:ori.y)*.012;
p.y*=1.-apl;p.x*=1.+apl*.6;p=gy(gx(p-vec3(0.,.25,0.),giro.y),giro.x)+vec3(0.,.25+salto,0.);vz=p.z;
float k=3.4/(3.4-p.z);vec2 s=vec2(p.x,p.y-.47)*k;gl_Position=vec4(s.x/(.94*.5*1.5),s.y/(1.04*.5*1.5),-p.z*.5,1.);}`;
  const FS_OSO = `precision highp float;varying vec2 uv;varying float vz;uniform sampler2D img,rel;uniform vec2 giro,luz;uniform float par;
void main(){vec2 u=uv;vec4 c=texture2D(img,u);
vec2 e=vec2((u.x-.5)*.94,(.5-u.y)*1.04+.47);
if(par>0.){vec2 q=vec2(abs(e.x)-.088,e.y-.6765);float r=length(q/vec2(.036,.035));if(r<1.){float ce=mix(.034,-.016,par);vec4 pel=texture2D(img,u+vec2(sign(e.x)*.050,-.052));float cub=smoothstep(ce-.004,ce+.004,q.y+q.x*q.x*5.)*smoothstep(1.,.86,r);c=mix(c,pel,cub);float li=smoothstep(.0050,.0022,abs(q.y+.012-q.x*q.x*13.))*smoothstep(.027,.020,abs(q.x))*smoothstep(.75,1.,par);c.rgb=mix(c.rgb,vec3(.18,.11,.08)*c.a,li);}}
if(c.a<.03)discard;vec2 n=texture2D(rel,uv).rg*2.-1.;vec3 N=vec3(n,sqrt(max(1.-dot(n,n),0.)));
c.rgb*=1.+.24*dot(N.xy,luz);c.rgb+=vec3(1.,.90,.88)*pow(1.-N.z,2.)*max(dot(N.xy,vec2(-.7,.7)+luz),0.)*.12*c.a;gl_FragColor=c;}`;

  // ---------- estado ----------
  let mar, guir, oso, fotos, vuelve, vivo = false, W = 0, H = 0, escala = .8, techo = 1, calma = false, cuadro = 0, antes = 0, turno = 0, t = 0, per = 16.7, limpio = 0; const tiempos = [];
  try { escala = Math.min(1, Math.max(.5, +localStorage.getItem('mar') || .8)); } catch { }
  const inc = [0, 0], meta = [0, 0]; let ultimoToque = -9;
  const osito = { salto: 0, v: 0, apl: 0, par: 0, sigPar: 3, ori: [0, 0], sigOri: 5, en: null };
  const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
  const PAL = ['#f79fbf', '#86c0f2', '#fbc6d8', '#a6d1fb', '#fff1f4'].map(hex);
  // globos que suben por el fondo: los lejanos, chicos y lentos; en cada vuelta cambian de lugar y de color
  const azar = n => { const x = Math.sin(n * 127.1 + 3.7) * 43758.5; return x - Math.floor(x); };
  const deco = Array.from({ length: 10 }, (_, i) => ({ i, y: Math.random(), z: .35 + .65 * (i / 9), v: .7 + Math.random() * .5, f: Math.random() * 6.3 }));
  const aves = [[.12, .350, .85, 0], [.19, .366, .6, 1.3], [.06, .372, .5, 2.6]];

  function mide() {
    // si solo se encoge la altura es el teclado o la barra del navegador: no se rehace nada
    const nw = innerWidth, nh = innerHeight; if (nw === W && nh <= H) return false; W = nw; H = nh; const r = devicePixelRatio || 1, m = Math.min(r, 2), { g } = mar;
    mar.c.style.height = H + 'px'; mar.c.width = Math.round(W * m); mar.c.height = Math.round(H * m);
    const q = Math.min(r, 1.5); mar.tw = Math.round(W * q); mar.th = Math.round(H * q);
    mar.capas.forEach((x, i) => { g.activeTexture(g.TEXTURE2 + i); g.bindTexture(g.TEXTURE_2D, x.tx); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, mar.tw, mar.th, 0, g.RGBA, g.UNSIGNED_BYTE, null); });
    mar.a = mar.b = 0; mar.s = 1; mar.j = 0; mar.n = 1; trozo(); mar.a = mar.b = 1; mar.s = 2;
    const caja = id('guirnalda').getBoundingClientRect(), k = Math.min(r, 2); guir.w = caja.width; guir.h = caja.height; guir.c.width = Math.round(caja.width * k); guir.c.height = Math.round((caja.height + 34) * k); return true;
  }
  // El lienzo del osito se muda a la pantalla que se está viendo
  E.acomoda = () => {
    if (!vivo) return; const im = [...document.querySelectorAll('img.oso')].find(i => i.offsetParent); osito.en = im || null; oso.c.hidden = !im; if (!im) return;
    if (oso.c.parentNode !== im.parentNode) im.after(oso.c); const w = im.offsetWidth, h = im.offsetHeight, x = im.offsetLeft - (getComputedStyle(im).position === 'absolute' ? w / 2 : 0), g = Math.min(devicePixelRatio || 1, 2);
    Object.assign(oso.c.style, { left: x - w * .25 + 'px', top: im.offsetTop - h * .25 + 'px', width: w * 1.5 + 'px', height: h * 1.5 + 'px' });
    const cw = Math.round(w * 1.5 * g), ch = Math.round(h * 1.5 * g); if (oso.c.width !== cw || oso.c.height !== ch) { oso.c.width = cw; oso.c.height = ch; }
  };
  E.salta = () => { if (osito.salto <= 0) { osito.v = 1.05; osito.apl = .09; } };

  // ---------- dibujo ----------
  // Un trozo del mar en su propia capa. Todos los trozos de una vuelta comparten el mismo instante.
  function trozo() {
    const { g, playa, capas, tw, th } = mar, x = capas[mar.s];
    if (!mar.j) { x.w = Math.max(2, Math.round(tw * escala)); x.h = Math.max(2, Math.round(th * escala)); mar.t = t; mar.inc = [...inc]; }
    const T = mar.t, A = 1700 / 1312, a = W / H, z = 1 / 1.07, cw = (a < A ? a / A : 1) * z, ch = (a < A ? 1 : A / a) * z, x0 = Math.round(x.w * mar.j / mar.n), x1 = Math.round(x.w * (mar.j + 1) / mar.n);
    g.bindFramebuffer(g.FRAMEBUFFER, x.fb); g.viewport(0, 0, x.w, x.h); g.enable(g.SCISSOR_TEST); g.scissor(x0, 0, x1 - x0, x.h); g.disable(g.BLEND); g.useProgram(playa.p);
    g.uniform1i(playa.u.foto, 0); g.uniform1i(playa.u.gra, 1); g.uniform2f(playa.u.res, x.w, x.h); g.uniform2fv(playa.u.inc, mar.inc); g.uniform1f(playa.u.t, T); g.uniform4f(playa.u.cub, (1 - cw) * .5, (1 - ch) * .4, cw, ch);
    // ninguna ola llega siempre al mismo ritmo: así el mar no se repite
    g.uniform2f(playa.u.vai, T * .62 + 1.1 * Math.sin(T * .173) + .7 * Math.sin(T * .097 + 1), .78 + .22 * Math.sin(T * .131 + 2));
    const o = []; for (let i = 0; i < 4; i++) { const r = T / 11 + i * .25 + .05 * Math.sin(T * .23 + i * 2.4) + .03 * Math.sin(T * .41 + i * 4.7) + 1, v = Math.floor(r); o.push(r - v, (v * 5.7 + i * 7.3) % 200); } g.uniform2fv(playa.u.ras, o);
    g.drawArrays(g.TRIANGLE_STRIP, 0, 4); g.disable(g.SCISSOR_TEST); g.bindFramebuffer(g.FRAMEBUFFER, null);
  }
  function pintaMar() {
    const { g, une, globo, ave, c, capas } = mar;
    trozo(); const k = (mar.j + 1) / mar.n, a = capas[mar.a], b = capas[mar.b];
    g.viewport(0, 0, c.width, c.height); g.disable(g.BLEND); g.useProgram(une.p); g.uniform1i(une.u.A, 2 + mar.a); g.uniform1i(une.u.B, 2 + mar.b); g.uniform1i(une.u.gra, 1); g.uniform2f(une.u.res, c.width, c.height); g.uniform2f(une.u.tex, mar.tw, mar.th); g.uniform2f(une.u.ta, a.w, a.h); g.uniform2f(une.u.tb, b.w, b.h); g.uniform1f(une.u.k, k); g.uniform4fv(une.u.tinte, E.tinte); g.drawArrays(g.TRIANGLE_STRIP, 0, 4);
    if (++mar.j >= mar.n) { mar.j = 0; mar.a = mar.b; mar.b = mar.s; mar.s = 3 - mar.a - mar.b; mar.n = Math.max(1, Math.min(4, Math.round(33 / per))); }
    g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA);
    if (E.tinte[3] < .1) { g.useProgram(ave.p); g.uniform2f(ave.u.res, W, H); for (const [x, y, s, f] of aves) { const q = ((x + t * .012 * (1 + s * .3)) % 1.5) - .2, plan = Math.max(0, Math.sin(t * .35 + f)); g.uniform2f(ave.u.cen, q * W + inc[0] * 10, (y + .012 * Math.sin(t * .6 + f)) * H); g.uniform1f(ave.u.r, 13 * s); g.uniform1f(ave.u.f, .25 + (.9 - .75 * plan) * Math.sin(t * (7 - s) + f)); g.drawArrays(g.TRIANGLE_STRIP, 0, 4); } }
    g.useProgram(globo.p); g.uniform2f(globo.u.res, W, H); g.uniform2f(globo.u.inc, inc[0], inc[1]); g.uniform1f(globo.u.t, t);
    const pinta = b => { g.uniform2f(globo.u.cen, b.x, b.y); g.uniform1f(globo.u.r, b.w / 2); g.uniform1f(globo.u.ang, b.ang || 0); g.uniform3fv(globo.u.c1, b.c1); g.uniform3fv(globo.u.c2, b.c2 || b.c1); g.uniform1f(globo.u.mitad, b.c2 ? 1 : 0); g.uniform1f(globo.u.giro, b.giro || 0); g.uniform1f(globo.u.oro, b.oro ? 1 : 0); g.uniform1f(globo.u.alfa, b.alfa ?? 1); g.uniform1f(globo.u.hilo, b.hilo ?? 1); g.drawArrays(g.TRIANGLE_STRIP, 0, 4); };
    if (E.decoran) for (const d of deco) { const s = 20 + 44 * d.z * d.z, alto = H + s * 5, v = d.y + t * (9 + 20 * d.z) * d.v / alto, n = Math.floor(v), y = H + s * 1.4 - (v - n) * alto, r = azar(n * 13 + d.i); pinta({ x: ((n + d.i) % 2 ? .93 + .09 * r : -.02 + .09 * r) * W + Math.sin(t * .6 * d.v + d.f) * 12 * d.z + inc[0] * 46 * d.z, y: y + inc[1] * 20 * d.z, w: s, ang: .10 * Math.sin(t * .8 * d.v + d.f + 1), c1: PAL[(n * 3 + d.i) % 5] }); }
    const lista = E.capa && E.capa(t); if (lista) for (const b of lista) pinta(b);
  }
  function pintaGuir() {
    const { g, pr, c, n, w, h } = guir, k = c.width / Math.max(w, 1), th = h * 1.22, tw = th * 1400 / 653; g.viewport(0, 0, c.width, c.height); g.clearColor(0, 0, 0, 0); g.clear(g.COLOR_BUFFER_BIT); g.useProgram(pr.p);
    g.uniform1i(pr.u.img, 0); g.uniform1i(pr.u.rel, 1); g.uniform2f(pr.u.res, w, c.height / k); g.uniform2f(pr.u.tile, tw, th); g.uniform2f(pr.u.inc, inc[0], inc[1]); g.uniform1f(pr.u.t, t);
    let x = (w - tw) / 2; while (x > -40) x -= tw; for (; x < w + 40; x += tw) { g.uniform2f(pr.u.org, x, h - th); g.drawElements(g.TRIANGLES, n, g.UNSIGNED_SHORT, 0); }
  }
  function pintaOso(dt) {
    const o = osito; if (!o.en) return; const { g, pr, c, n } = oso;
    if (o.v || o.salto > 0) { o.v -= 6.2 * dt; o.salto += o.v * dt; if (o.salto <= 0) { o.salto = 0; if (o.v < -.4) o.apl = .13; o.v = 0; } } o.apl *= Math.pow(.002, dt);
    if (t > o.sigPar) { const k = (t - o.sigPar) / .26; o.par = k < 1 ? Math.sin(k * Math.PI) : 0; if (k >= 1) o.sigPar = t + (Math.random() < .25 ? .12 : 2.2 + Math.random() * 3.4); }
    if (t > o.sigOri) { const k = (t - o.sigOri) / .7, v = k < 1 ? Math.sin(k * 25) * (1 - k) : 0; o.ori[o.cual ? 1 : 0] = v; if (k >= 1) { o.sigOri = t + 3 + Math.random() * 5; o.cual = !o.cual; } }
    const p = t % 1.15, late = Math.max(0, Math.sin(p * 9.5)) * Math.exp(-p * 4.2) + .55 * Math.max(0, Math.sin((p - .32) * 9.5)) * (p > .32 ? Math.exp(-(p - .32) * 5) : 0);
    g.viewport(0, 0, c.width, c.height); g.clearColor(0, 0, 0, 0); g.clear(g.COLOR_BUFFER_BIT | g.DEPTH_BUFFER_BIT); g.useProgram(pr.p); g.uniform1i(pr.u.img, 0); g.uniform1i(pr.u.rel, 1);
    g.uniform2f(pr.u.giro, .07 * Math.sin(t * .55) + inc[0] * .20, inc[1] * -.14 + .02 * Math.sin(t * .8)); g.uniform2f(pr.u.cab, .09 * Math.sin(t * .72 + 1) + inc[0] * .22, inc[1] * -.24 + .035 * Math.sin(t * 1.1)); g.uniform1f(pr.u.lado, .065 * Math.sin(t * .9) + .02 * Math.sin(t * 2.3));
    g.uniform2f(pr.u.ori, o.ori[0], o.ori[1]); g.uniform1f(pr.u.t, t); g.uniform1f(pr.u.late, late); g.uniform1f(pr.u.salto, o.salto); g.uniform1f(pr.u.apl, o.apl - .05 * Math.min(1, Math.abs(o.v))); g.uniform1f(pr.u.par, o.par); g.uniform2f(pr.u.luz, Math.sin(t * .5) * .35 + inc[0] * 1.1, .15 + inc[1] * .8);
    g.drawElements(g.TRIANGLES, n, g.UNSIGNED_SHORT, 0);
  }
  // Mira cómo van los cuadros y ajusta la nitidez del mar; el cambio cae entre dos capas y no se nota
  function ajusta() {
    const v = tiempos.splice(0).sort((a, b) => a - b), med = v[30]; per = v[12]; const tarde = v.filter(x => x > per * 1.6).length, lento = tarde > 8 || med > 24;
    if (!lento) { if (++limpio >= 3 && escala < techo) { escala = Math.min(techo, escala * 1.25); limpio = 0; } return; }
    limpio = 0; if (escala > .5) { techo = escala = Math.max(.5, escala * .8); try { localStorage.setItem('mar', escala); } catch { } } else if (med < 24) calma = true;
  }
  function corre(ahora) {
    turno = requestAnimationFrame(corre); const ms = antes ? Math.max(0, ahora - antes) : per; antes = ahora;
    // el paso se iguala al ritmo de la pantalla: un cuadro que llega un poco tarde no da un brinco
    const dt = Math.abs(ms - per) < per * .6 ? per / 1000 : Math.min(.05, ms / 1000); t += dt; if (++cuadro % 15 === 0) E.acomoda();
    const quietud = t - ultimoToque > 1.6 ? 1 : 0, ax = .55 * Math.sin(t * .31), ay = .45 * Math.sin(t * .23 + 1); inc[0] += (mezcla(meta[0], ax, quietud * (girando ? 0 : 1)) - inc[0]) * Math.min(1, dt * 3.2); inc[1] += (mezcla(meta[1], ay, quietud * (girando ? 0 : 1)) - inc[1]) * Math.min(1, dt * 3.2);
    if (cuadro > 30 && ms > 2 && ms < 250) { tiempos.push(ms); if (tiempos.length >= 60) ajusta(); }
    pintaMar(); if (!calma || cuadro % 2) pintaGuir(); if (!calma || cuadro % 2 === 0) pintaOso(calma ? dt * 2 : dt); if (E.cuadro) E.cuadro(inc, t);
  }
  // Siempre un solo ciclo: al salir a otra app se apaga y al volver se enciende uno nuevo
  const arranca = () => { cancelAnimationFrame(turno); if (vivo && !document.hidden) { antes = 0; tiempos.length = 0; turno = requestAnimationFrame(corre); } };
  function apaga() { vivo = false; E.ok = false; cancelAnimationFrame(turno); raiz.classList.remove('d3'); }

  // ---------- movimiento: dedo, ratón o giroscopio ----------
  let girando = false, base = null; const lim = v => Math.max(-1, Math.min(1, v));
  addEventListener('pointermove', e => { if (girando && e.pointerType === 'touch') return; meta[0] = lim((e.clientX / innerWidth - .5) * 2); meta[1] = lim((.5 - e.clientY / innerHeight) * 2); ultimoToque = t; }, { passive: true });
  addEventListener('deviceorientation', e => {
    if (e.gamma == null || e.beta == null) return; base ||= [e.gamma, e.beta]; if (!girando && Math.abs(e.gamma - base[0]) + Math.abs(e.beta - base[1]) < 2) return; girando = true;
    base[0] += (e.gamma - base[0]) * .006; base[1] += (e.beta - base[1]) * .006; meta[0] = lim((e.gamma - base[0]) / 22); meta[1] = lim((base[1] - e.beta) / 26);
  }, { passive: true });
  document.addEventListener('visibilitychange', arranca); let tm; addEventListener('resize', () => { clearTimeout(tm); tm = setTimeout(() => { if (vivo && mide()) { E.acomoda(); pintaMar(); pintaGuir(); pintaOso(0); } }, 120); });

  // Prepara todo poco a poco con la imagen fija a la vista, y enciende la escena cuando ya está lista
  async function arma() {
    try {
      const [playa, gi, gr, oi, or] = fotos ||= await Promise.all([['playa.jpg?v=3', 0], ['guirnalda.webp?v=3', 1], ['guirnalda-relieve.webp?v=5', 0], ['oso0.webp?v=3', 1], ['oso-relieve.webp?v=5', 0]].map(([f, a]) => foto('img/' + f, a)));
      if (!mar) {
        const c1 = id('mar'), g1 = abre(c1, { alpha: false }), c2 = id('guir3d'), g2 = abre(c2, { alpha: true }), c3 = Object.assign(document.createElement('canvas'), { className: 'oso3d' }), g3 = abre(c3, { alpha: true, depth: true }); if (!g1 || !g2 || !g3 || !g2.getParameter(g2.MAX_VERTEX_TEXTURE_IMAGE_UNITS)) return;
        c3.setAttribute('aria-hidden', 'true'); mar = { c: c1, g: g1 }; guir = { c: c2, g: g2 }; oso = { c: c3, g: g3 };
      }
      const g1 = mar.g, g2 = guir.g, g3 = oso.g; if (g1.isContextLost() || g2.isContextLost() || g3.isContextLost()) return;
      Object.assign(mar, { playa: programa(g1, VS_PLANO, FS_PLAYA), une: programa(g1, VS_PLANO, FS_UNE), globo: programa(g1, VS_GLOBO, FS_GLOBO), ave: programa(g1, VS_AVE, FS_AVE) }); guir.pr = programa(g2, VS_GUIR, FS_GUIR); oso.pr = programa(g3, VS_OSO, FS_OSO); await respira();
      g1.bindBuffer(g1.ARRAY_BUFFER, g1.createBuffer()); g1.bufferData(g1.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), g1.STATIC_DRAW); g1.enableVertexAttribArray(0); g1.vertexAttribPointer(0, 2, g1.FLOAT, false, 0, 0); textura(g1, 0, playa, false); await respira();
      g1.activeTexture(g1.TEXTURE1); g1.bindTexture(g1.TEXTURE_2D, g1.createTexture()); g1.pixelStorei(g1.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); g1.texImage2D(g1.TEXTURE_2D, 0, g1.RGBA, 256, 256, 0, g1.RGBA, g1.UNSIGNED_BYTE, grano); for (const [k, v] of [[g1.TEXTURE_WRAP_S, g1.REPEAT], [g1.TEXTURE_WRAP_T, g1.REPEAT], [g1.TEXTURE_MIN_FILTER, g1.LINEAR], [g1.TEXTURE_MAG_FILTER, g1.LINEAR]]) g1.texParameteri(g1.TEXTURE_2D, k, v);
      mar.capas = [0, 1, 2].map(i => { const tx = g1.createTexture(), fb = g1.createFramebuffer(); g1.activeTexture(g1.TEXTURE2 + i); g1.bindTexture(g1.TEXTURE_2D, tx); g1.texImage2D(g1.TEXTURE_2D, 0, g1.RGBA, 4, 4, 0, g1.RGBA, g1.UNSIGNED_BYTE, null); for (const [k, v] of [[g1.TEXTURE_WRAP_S, g1.CLAMP_TO_EDGE], [g1.TEXTURE_WRAP_T, g1.CLAMP_TO_EDGE], [g1.TEXTURE_MIN_FILTER, g1.LINEAR], [g1.TEXTURE_MAG_FILTER, g1.LINEAR]]) g1.texParameteri(g1.TEXTURE_2D, k, v); g1.bindFramebuffer(g1.FRAMEBUFFER, fb); g1.framebufferTexture2D(g1.FRAMEBUFFER, g1.COLOR_ATTACHMENT0, g1.TEXTURE_2D, tx, 0); g1.bindFramebuffer(g1.FRAMEBUFFER, null); return { tx, fb, w: 4, h: 4 }; });
      guir.n = malla(g2, 96, 44); textura(g2, 0, gi, true); await respira(); textura(g2, 1, gr, false); g2.enable(g2.BLEND); g2.blendFunc(g2.ONE, g2.ONE_MINUS_SRC_ALPHA); await respira();
      oso.n = malla(g3, 84, 92); textura(g3, 0, oi, true); await respira(); textura(g3, 1, or, false); g3.enable(g3.BLEND); g3.blendFunc(g3.ONE, g3.ONE_MINUS_SRC_ALPHA); g3.enable(g3.DEPTH_TEST); g3.depthFunc(g3.LEQUAL);
      await terminados([mar.playa, mar.une, mar.globo, mar.ave, guir.pr, oso.pr]);
      W = H = 0; mide(); await respira(); pintaMar(); await respira(); pintaGuir(); vivo = true; E.acomoda(); pintaOso(0); await respira(); if (!vivo) return;
      E.ok = true; raiz.classList.add('d3'); arranca();
    } catch (e) { console.warn('Sin escena 3D:', e.message); apaga(); }
  }
  E.listo = arma();
  return E;
})();
