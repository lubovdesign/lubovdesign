// Волна из lyubov.site для инструкции. WebGL2, без библиотек.
// мягкая форма, которая движется волной. Под пальцем проступает мелкая сетка и гаснет следом.
{
const VS=`#version 300 es
in vec2 a; void main(){ gl_Position=vec4(a,0.,1.); }`;

const HEAD=`#version 300 es
precision highp float; out vec4 o;
uniform sampler2D S,K; uniform vec2 R; uniform float D,T,C; uniform vec3 H; uniform vec2 V; uniform float F;
const vec3 OR=vec3(1.,.314,.192), INK=vec3(.051);
float h1(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+1.),f.x),f.y); }
float heat(vec2 id){ ivec2 z=textureSize(K,0),i=ivec2(id); if(i.x<0||i.y<0||i.x>=z.x||i.y>=z.y) return 0.; return texelFetch(K,i,0).r; }
float sq(vec2 p,vec2 ce,float s){ vec2 q=abs(p-ce); float a=.6/D; return 1.-smoothstep(s-a,s+a,max(q.x,q.y)); }
`;

const FX={
wave:HEAD+`
// Полотна волны: гребень бежит, за ним мягкая тень. Резкость плавает вдоль гребня, как в расфокусе.
uniform float P,Q;                                             // высота плашки снизу, px
#define UU (V.x<760.?V.x/475.:V.x/1100.)
uniform vec2 A;                                              // волна чуть тянется за пальцем
const mat2 RT=mat2(.848,-.530,.530,.848);
vec2 crest(float x,float k){                                  // высота гребня и наклон
  float a=x*.0125-T*.46+k*2.1, b=x*.0071+T*.31+k*4.3, c=x*.0230-T*.62+k*1.3;
  return vec2(sin(a)*46.+sin(b)*40.+sin(c)*9., cos(a)*.575+cos(b)*.284+cos(c)*.207);
}
vec3 sheet(vec2 q,float k,float off){                         // свет, плотность, блик
  vec2 h=crest(q.x,k); float d=(q.y-off-h.x)/sqrt(1.+h.y*h.y);
  float foc=.5+.5*sin(q.x*.0105+k*1.9+T*.21), bl=mix(5.,58.,foc*foc);
  float al=smoothstep(-bl,bl*.8,d);
  float body=.10+.36*exp(-max(d,0.)/115.)+.07*sin(d*.020-T*.35+k);
  float slope=clamp(.5-h.y*.42,0.,1.);
  float rim=exp(-pow((d-bl*.55)/(7.+bl*.55),2.))*mix(.34,.07,foc)*slope;
  return vec3(body*(.55+.60*slope),al,rim);
}
float form(vec2 p){
  vec2 q=RT*((p-H.xy)/UU-A*vec2(26.,18.)); float f=0.;
  vec3 s=sheet(q,0.,-92.); f=mix(f,s.x*.80,s.y)+s.z*.8;
  s=sheet(q,1.,26.);  f=mix(f,s.x,s.y)+s.z;
  s=sheet(q,2.,168.); f=mix(f,s.x*.92,s.y)+s.z;
  float y=p.y/UU;                                     // под заголовком темно и спокойно
  return f*smoothstep(150.,430.,y+(p.x/V.x-.5)*300.);
}
void main(){
  vec2 p=vec2(gl_FragCoord.x,R.y-gl_FragCoord.y)/D; float gr=h1(gl_FragCoord.xy+fract(T));
  float u=UU, f=form(p); vec2 k=vec2(max(20.-min(p.x,V.x-p.x)+(V.x-Q)*.5,0.),max(V.y-P+20.-p.y,0.));
  float gl=step(V.y-P,p.y)*step(length(k),20.);        // под плашкой размытие и тень, со скруглением
  if(gl>.5){ float b=24.*u; f=(f+form(p+vec2(b,b*.4))+form(p-vec2(b,b*.4))+form(p+vec2(-b*.4,b))+form(p+vec2(b*.4,-b)))/5.*.72; }
  float col=.051+f*1.02;
  // мелкая сетка под пальцем: чуть светлее самой формы, видна только на ней
  vec2 id=floor(p/C), ce=(id+.5)*C; float ht=heat(id)*(1.-gl), r1=h1(id+3.1);
  float on=smoothstep(r1*.75,r1*.75+.25,ht)*smoothstep(.03,.16,f);
  float s=C*mix(.16,.36,ht*(.55+.45*h1(id+8.)));
  col+=sq(p,ce,s)*on*(.07+.30*f+.12*step(.94,r1));
  col+=(gr-.5)*.030*smoothstep(.0,.2,f)+(gr-.5)*.008;
  o=vec4(vec3(col),1.);
}`};

function prog(gl,fs){ const p=gl.createProgram();
  for(const [t,s] of [[gl.VERTEX_SHADER,VS],[gl.FRAGMENT_SHADER,fs]]){ const h=gl.createShader(t); gl.shaderSource(h,s); gl.compileShader(h); if(!gl.getShaderParameter(h,gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(h)); gl.attachShader(p,h); }
  gl.bindAttribLocation(p,0,'a'); gl.linkProgram(p); return p; }

const still=matchMedia('(prefers-reduced-motion: reduce)');

// place(w,h) -> [cx,cy,size]
window.stage=function(cv,fx,place){
  const gl=cv.getContext('webgl2',{alpha:false,antialias:false,powerPreference:'low-power'}); if(!gl) return null;
  const B=prog(gl,FX[fx]), U=(p,n)=>gl.getUniformLocation(p,n);
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
  gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);
  const tex=(unit,min,mag=min)=>{ const t=gl.createTexture(); gl.activeTexture(gl.TEXTURE0+unit); gl.bindTexture(gl.TEXTURE_2D,t); for(const [k,v] of [['MIN_FILTER',min],['MAG_FILTER',mag],['WRAP_S',gl.CLAMP_TO_EDGE],['WRAP_T',gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D,gl['TEXTURE_'+k],v); return t; };
  const st={x:0,y:0,tx:0,ty:0,vis:false,raf:0,last:0,t:2,ready:true,f:0,p:0};
  tex(2,gl.NEAREST);
  const ub={}; for(const k of ['S','K','R','D','T','C','H','V','A','F','P','Q']) ub[k]=U(B,k);
  let W=0,H=0,D=1,C=8,gw=1,gh=1,heat=new Float32Array(1),bytes=new Uint8Array(1);
  function size(){ W=cv.clientWidth; H=cv.clientHeight; D=Math.min(devicePixelRatio||1,2.5); const w=Math.round(W*D),h=Math.round(H*D); if(cv.width!==w||cv.height!==h){ cv.width=w; cv.height=h; }
    C=Math.round(Math.min(5,W/104)*D)/D; const a=Math.ceil(W/C),b=Math.ceil(H/C); if(a!==gw||b!==gh){ gw=a; gh=b; heat=new Float32Array(gw*gh); bytes=new Uint8Array(gw*gh); } }
  function draw(t,dt=0){
    if(!W||!H||!st.ready) return;
    st.x+=(st.tx-st.x)*.06; st.y+=(st.ty-st.y)*.06; st.f=still.matches?1:st.f+(st.p-st.f)*Math.min(1,dt*5);
    const f=Math.exp(-dt*.8); for(let i=0;i<heat.length;i++){ heat[i]*=f; bytes[i]=heat[i]*255; }
    gl.activeTexture(gl.TEXTURE2); gl.texImage2D(gl.TEXTURE_2D,0,gl.R8,gw,gh,0,gl.RED,gl.UNSIGNED_BYTE,bytes);
    const [cx,cy,s,P=0,Q=W]=place(W,H);
    gl.bindFramebuffer(gl.FRAMEBUFFER,null); gl.viewport(0,0,cv.width,cv.height); gl.useProgram(B);
    gl.uniform1i(ub.S,0); gl.uniform1i(ub.K,2); gl.uniform2f(ub.R,cv.width,cv.height); gl.uniform1f(ub.D,D); gl.uniform1f(ub.T,t%600); gl.uniform1f(ub.C,C); gl.uniform3f(ub.H,cx,cy,s); gl.uniform2f(ub.V,W,H); if(ub.F) gl.uniform1f(ub.F,st.f); if(ub.P) gl.uniform1f(ub.P,P); if(ub.Q) gl.uniform1f(ub.Q,Q); if(ub.A) gl.uniform2f(ub.A,st.x,st.y);
    gl.drawArrays(gl.TRIANGLES,0,3);
  }
  const loop=now=>{ st.raf=0; if(!st.vis) return; const dt=Math.min(.05,(now-(st.last||now))/1000); st.last=now; if(!still.matches) st.t+=dt; draw(st.t,dt||.016); if(!still.matches||heat.some(v=>v>.05)) st.raf=requestAnimationFrame(loop); };
  const kick=()=>{ if(!st.raf) st.raf=requestAnimationFrame(loop); };
  new ResizeObserver(()=>{ size(); kick(); }).observe(cv);
  new IntersectionObserver(e=>{ st.vis=e.at(-1).isIntersecting; st.last=0; if(st.vis) kick(); }).observe(cv);
  cv.addEventListener('webglcontextlost',e=>{ e.preventDefault(); st.vis=false; cv.style.visibility='hidden'; });
  return {st,at(t,f=st.f){ size(); st.f=st.p=f; draw(t); },
    form(p){ st.p=p; kick(); },
    tilt(x,y){ st.tx=x; st.ty=y; kick(); },
    touch(x,y,r=5){ const i0=x/C,j0=y/C; for(let j=Math.floor(j0-r);j<=j0+r;j++) for(let i=Math.floor(i0-r);i<=i0+r;i++){ if(i<0||j<0||i>=gw||j>=gh) continue; const v=1-Math.hypot(i+.5-i0,j+.5-j0)/r; if(v>0){ const k=j*gw+i; heat[k]=Math.min(1,Math.max(heat[k],v*1.5)); } } kick(); }};
};
}
