precision highp float;precision highp int;
uniform int L;uniform vec2 res;uniform float T,ratio;
uniform vec4 orb;       // x, y, radius (px), light inside
uniform ivec2 form;     // from, to: 0 at rest, 1 waiting, 2 three tries, 5 both at once
uniform float k,param,gap,haze,zoom;
uniform vec3 c0,c1,c2;
uniform mat4 M;         // the camera, from board to screen
uniform vec4 rect[10];  // the plain connections: drawn, strength
uniform vec4 daze;      // the stars it sees: how many show, where they are, popping, tilt
uniform float sun,many;  // which way the light comes from; how long it has been two hundred
uniform float roll,swell,shine,loose,count; // its skin
uniform vec4 touch;     // up close: the pointer x, y (px), how much of it is felt; how close the orb is
uniform vec4 wave;      // on the board: x, y, how far it has gone, strength
uniform vec2 cord[40];uniform vec4 power[10];uniform vec2 near[10];uniform vec4 burst,shade,beam;uniform vec2 squash;uniform vec4 hole;
out vec3 ink;out float soft;out vec2 across;out float fog;
#define TAU 6.2831853
float deep=0.,mist=0.;
float h1(float n){uint x=floatBitsToUint(n+1.7);x=x*747796405u+2891336453u;x=((x>>((x>>28u)+4u))^x)*277803737u;return float(((x>>22u)^x)>>8u)/16777216.;}
mat2 rot(float a){return mat2(cos(a),-sin(a),sin(a),cos(a));}
vec2 turn(){return vec2(cos(T*.8),.30*sin(T*.8));}
vec2 bezier(int c,float u){float v=1.-u;return cord[c]*v*v*v+cord[c+1]*3.*v*v*u+cord[c+2]*3.*v*u*u+cord[c+3]*u*u*u;}
vec4 clip(vec2 p){return vec4(p.x/res.x*2.-1.,1.-p.y/res.y*2.,0.,1.);}
// ---- the Core, as the app draws it: beads spread evenly over a sphere, breathing a little ----
vec3 lamp(){return vec3(rot(sun)*vec2(-.52,-.62),.59);}
vec3 posed(vec3 p){p.xz=rot(T*.26)*p.xz;p.yz=rot(.36)*p.yz;p.xy=rot(-roll)*p.xy;return p;}
float persp(float z){return 2.5/(2.5-z*.9);}
float light_(vec3 n,float dim){return mix(dim,1.7,pow(max(0.,dot(normalize(n),lamp())),1.3));}
vec3 bead(float i,float seed){
 float y=1.-2.*fract((i+.5)*.7548776662),a=TAU*fract((i+.5)*.5698402910),r=sqrt(max(0.,1.-y*y)),t=T;vec3 p=vec3(cos(a)*r,y,sin(a)*r);
 float wave=sin(p.x*2.+t*1.5)*cos(p.y*2.+t*1.2)*.15+sin(p.z*3.-t*2.)*.1+sin(length(p.xy)*4.+t)*.05;
 float s=(1.+wave*swell)*.95+step(.8,seed)*loose*(sin(t*1.3+seed*40.)*.5+.5)*.45;return posed(p*s);
}
vec3 spool(float i,float u){                  // a fine thread lying on it
 float g=u*TAU*.8+h1(i)*TAU+T*.09*(h1(i+.4)<.5?1.:-1.);vec3 p=normalize(vec3(cos(g),.10*sin(g*3.+i),sin(g)));
 p.yz=rot(h1(i+.6)*TAU)*p.yz;p.xz=rot(h1(i+.8)*TAU)*p.xz;p=posed(p*.965);deep=p.z;
 return vec3(p.xy*persp(p.z),smoothstep(-.05,.35,p.z)*light_(p,.25)*(1.-touch.w)*smoothstep(0.,.25,u)*smoothstep(1.,.75,u));
}
vec3 orbit(float g,float e,float tilt,float roll,float glow){ // round the ball: in front, then behind
 vec3 p=vec3(cos(g),0.,sin(g))*e;p.yz=rot(tilt)*p.yz;p.xy=rot(roll)*p.xy;deep=p.z/e;
 float hid=p.z<0.?smoothstep(.97,1.03,length(p.xy)):1.;return vec3(p.xy*orb.z,glow*hid*(.35+.65*smoothstep(-1.,1.,deep)));
}
vec3 ring(int s,float i,float u){
 float R=orb.z,ends=smoothstep(0.,.05,u)*smoothstep(1.,.95,u);
 if(s==1){float g=T*.7+u*TAU*(1.-gap);return orbit(g,1.44,.42,-.30,step(i,0.)*(.30+.9*exp(-pow((fract(u-T*.45)-.5)*6.,2.)))*ends);}
 if(s==2){float g=.5+(i+.07+u*.86)/3.*TAU,on=step(i/3.+u/3.,param+.001);return orbit(g,1.44,.42,-.30,step(i,2.)*mix(.10,1.1,on)*ends);}
 return vec3(0.);
}
vec3 twist(float i,float u){                 // a live connection is a cord of three threads
 int c=int(i/3.);float n=mod(i,3.);vec2 a=bezier(c*4,u),b=bezier(c*4,u+.01),d=normalize(b-a+1e-5);
 float size=mix(near[c].x,near[c].y,u),wav=sin(u*5.4+n*2.094-T*5.),ends=smoothstep(0.,.12,u)*smoothstep(1.,.88,u),pulse=0.;
 for(int j=0;j<2;j++)pulse+=exp(-pow((fract(u-T*.55+float(j)*.5)-.5)*13.,2.));mist=mix(power[c].z,power[c].w,u);
 return vec3(a+vec2(-d.y,d.x)*wav*3.*size*ends,step(u,power[c].x)*power[c].y*(.34+.14*wav+.7*pulse));
}
// ---- two hundred of it: out into a cloud, through the loop's step, and home. Each has its own way there. ----
float leg(float i,float k){float lag=fract(i*.618034),in_=i>191.5?1.62+.1*lag:.95+.5*lag;return k<.5?0.:k<1.5?.40+.12*lag:k<2.5?in_:k<3.5?in_+.42:in_+.64;} // 192 at a time: the last eight wait for room
vec3 stop_(float i,float k){
 float a=h1(i+.13)*TAU,b=h1(i+.37),c=h1(i+.59),e=h1(i+.83),d=i/199.;vec2 o=vec2(cos(a),sin(a))*sqrt(.12+.88*b);
 if(k<.5)return vec3(1134.,-24.,50.);if(k<1.5)return vec3(1140.+o.x*(300.-70.*d),-74.+o.y*118.,mix(-420.,470.,d*d*(1.6-.6*d)));
 if(k<2.5)return vec3(972.-34.*c,128.+(b-.5)*120.,mix(4.,130.,d));if(k<3.5)return vec3(1290.+38.*c,126.+(e-.5)*132.,mix(6.,150.,d));return vec3(1298.,30.,20.);
}
vec3 swarm(float i,float t){                  // a smooth line through its four stops
 float k=t<leg(i,1.)?0.:t<leg(i,2.)?1.:t<leg(i,3.)?2.:3.;float a=leg(i,k),b=leg(i,k+1.),u=clamp((t-a)/(b-a),0.,1.),D=b-a;vec3 p=stop_(i,k),q=stop_(i,k+1.);
 vec3 m=k<.5?(q-p)*2.6/D:k<1.5?vec3(-.3,1.,.2)*90.*(h1(i+.21)-.5):(q-stop_(i,k-1.))/(b-leg(i,k-1.)),n=k>2.5?(q-p)*1.6/D:k<.5?vec3(-.3,1.,.2)*90.*(h1(i+.21)-.5):(stop_(i,k+2.)-p)/(leg(i,k+2.)-a);
 float u2=u*u,u3=u2*u;vec3 r=p*(2.*u3-3.*u2+1.)+m*D*(u3-2.*u2+u)+q*(3.*u2-2.*u3)+n*D*(u3-u2);
 float w=smoothstep(.1,.5,t)*(1.-smoothstep(leg(i,3.),leg(i,4.),t));return r+w*vec3(sin(t*5.+i),cos(t*6.+i*1.7),sin(t*4.+i*2.3))*vec3(9.,8.,14.);
}
void quad(int id,vec2 c,float r,vec2 size){across=vec2(float(id&1)*2.-1.,float(id>>1)*2.-1.)*r;gl_Position=clip(c+across*size);}
void main(){
 float id=float(gl_VertexID);soft=0.;across=vec2(0.);fog=0.;ink=vec3(0.);
 if(L==3||L==4||L==8||L==10){
  float n=L==3?96.:L==10?60.:48.,i=float(gl_InstanceID),u=floor(id*.5)/n,sd=mod(id,2.)*2.-1.;vec3 p,q,col;float wide;
  if(L==10){float a=min(abs(param),1.),R=orb.z*mix(1.,.86,a);p=spool(i,u);float dz=deep;q=spool(i,u+.012);deep=dz;vec2 c=orb.xy+param*orb.z*turn(),sq=1.+squash;p.xy=c+p.xy*R*sq;q.xy=c+q.xy*R*sq;p.z*=mix(.06,1.,orb.w)*mix(.34,.20,smoothstep(40.,160.,R))*(param<0.?mix(1.,.45,a):1.);mist=haze;wide=mix(.9,1.3,smoothstep(20.,170.,R));col=mix(c0,c1,.35);}
  else if(L==3){p=ring(form.y,i,u)*vec3(1.,1.,k);if(form.x!=form.y&&k<.999){vec3 o=ring(form.x,i,u);if(k<.5){p=o*vec3(1.,1.,1.-2.*k);}else p.z*=2.*k-1.;}
   float dz=deep;q=ring(k<.5?form.x:form.y,i,u+.01);deep=dz;mist=haze;p.xy+=orb.xy;q.xy+=orb.xy;wide=mix(1.4,2.1,smoothstep(20.,170.,orb.z))*mix(.6,1.35,smoothstep(-.2,1.,deep));col=mix(c0,c1,.45);p.z*=orb.w;}
  else if(L==4){p=twist(i,u);q=twist(i,u+.01);wide=1.7*mix(near[int(i/3.)].x,near[int(i/3.)].y,u);col=mix(c0,c1,clamp(p.z-.35,0.,1.));}
  else{int c=int(i);p=vec3(bezier(c*4,u),step(u,rect[c].x)*rect[c].y);q=vec3(bezier(c*4,u+.01),0.);wide=.95*mix(near[c].x,near[c].y,u);mist=mix(power[c].z,power[c].w,u);col=vec3(.50,.56,.59);}
  vec2 d=q.xy-p.xy;d=normalize(d+vec2(1e-4,0.));fog=clamp(mist,0.,1.);vec2 at=p.xy+vec2(-d.y,d.x)*sd*(wide*1.9+fog*fog*13.*max(zoom,.7)),g=p.xy/res;
  across.x=sd;ink=col*p.z*1.25/(1.+fog*4.);soft=2.;gl_Position=clip(at);if(gl_Position.x!=gl_Position.x)gl_Position=vec4(2.);return;
 }
 if(L==5){quad(int(id),burst.xy,1.,vec2(abs(burst.z)));fog=burst.z;ink=mix(c0,c1,.55)*burst.w;soft=3.;return;} // something lands
 if(L==2){quad(int(id),orb.xy,1.,vec2(orb.z*2.9));ink=c0*param;soft=1.;return;}  // the light it gives off
 if(L==6){                                    // the dark inside of the ball
  float a=min(abs(param),1.),r=orb.z*mix(1.,.86,a);quad(int(id),orb.xy+param*orb.z*turn(),1.08,r*(1.+squash));ink=vec3(param<0.?mix(1.,.45,a):1.,daze.x*(1.-daze.z),r);fog=max(1.6/r,haze*.45);soft=4.;return;}
 if(L==14){                                   // stars round its head: half of them behind it, half in front
  float i=float(gl_InstanceID),g=daze.y+i*TAU/5.,z=sin(g),R=orb.z,s=clamp(daze.x*5.-i,0.,1.);if(z*param<0.||s<=0.){gl_Position=vec4(2.);return;}
  vec2 c=vec2(cos(g)*1.42,.40*z)*(1.+daze.z*.8);c=rot(daze.w)*c+vec2(0.,-1.02-daze.z*.35);s=s*s*(3.-2.*s);
  quad(int(id),orb.xy+c*R,2.,vec2(max(R*.33,7.)*mix(.74,1.12,z*.5+.5)*s*(1.+daze.z*.5)));ink=vec3((1.-daze.z)*mix(.72,1.,z*.5+.5),.35*sin(daze.y*1.3+i*2.),z);fog=1.5/max(R*.33,7.);soft=10.;return;}
 if(L==15){                                   // one of two hundred. The furthest is drawn first.
  float i=float(gl_InstanceID),a=h1(i+.13),b=h1(i+.71),d=i/199.;vec4 q=M*vec4(swarm(i,many),1.);if(q.w<.25){gl_Position=vec4(2.);return;}
  float born=smoothstep(0.,.16+.1*b,many),home=1.-smoothstep(.72,1.,(many-leg(i,3.))/(leg(i,4.)-leg(i,3.))),far=max(.55-d,(d-.82)*1.9),r=(3.4+5.2*b*b+1.6*d)*born*mix(.35,1.,home)*zoom/q.w;
  quad(int(id),q.xy/q.w,1.7,vec2(r));ink=vec3(a*TAU+many*(5.+4.*b),mix(.34,1.2,smoothstep(0.,.75,d))*born,b);fog=1.3/max(r,1.)+max(far,0.)*(1.-smoothstep(leg(i,1.)+.1,leg(i,2.),many))*1.25;soft=12.;return;}
 if(L==7){quad(int(id),shade.xy,1.,vec2(shade.z,shade.z*.8));ink=vec3(shade.w);soft=5.;return;}  // its shadow on the board
 if(L==9){                                    // dust in the air, so you feel the camera move
  float a=h1(id),b=h1(id+.31),c=h1(id+.77);vec3 p=vec3(mix(-700.,4300.,a)+20.*sin(T*.1+b*9.),mix(-620.,620.,b),mix(-420.,520.,c));vec4 q=M*vec4(p,1.);
  if(q.w<.22){gl_Position=vec4(2.);return;}
  float s=1./q.w,f=clamp(abs(p.z)/420.,0.,1.);f*=f;gl_Position=clip(q.xy/q.w);
  gl_PointSize=min(64.,(1.6+f*15.)*s*zoom*ratio*1.3);ink=mix(vec3(.45,.85,.95),vec3(.7,.6,1.),step(.7,h1(id+.5)))*mix(.34,.05,sqrt(f))*param;soft=6.;return;}
 if(L==0){                                    // its skin
  float seed=h1(id+.5),pick=h1(id+.21),a=min(abs(param),1.),R=orb.z*mix(1.,.86,a);vec3 p=bead(id,seed);float s=persp(p.z),tw=max(.06,.42+.48*sin(T*1.1+seed*10.));
  float ink_=tw*(.35+.65*(p.z*.5+.5))*mix(.5,1.,smoothstep(-.35,.15,p.z))*light_(p,.5)*shine*mix(2.1,1.,smoothstep(26.,120.,R))*clamp(count-id,0.,1.)*mix(.13,1.,orb.w)*(param<0.?mix(1.,.45,a):1.);
  vec2 at=orb.xy+param*orb.z*turn()+p.xy*s*R*(1.+squash),off=at-touch.xy;float felt=touch.z*exp(-dot(off,off)/(R*R*.075))*smoothstep(-.1,.4,p.z); // it gives way to the pointer, and lights up there
  at+=normalize(off+1e-3)*felt*R*.085;s*=1.+felt*.45;ink_*=1.+felt*1.5;
  float sweep=dot(normalize(p),vec3(.62,-.70,.35))-(fract(T/7.)*3.4-1.5);ink_*=1.+touch.w*.25+touch.w*1.5*(sweep<0.?exp(sweep*3.2):exp(-sweep*sweep*90.)); // a slow wave of light over all of it
  gl_Position=clip(at);float size=mix(clamp(R/34.,1.25,3.2)*(1.+seed*1.2),(1.25+1.1*seed+3.*pow(h1(id+.83),6.))*clamp(R/370.,.85,1.6),touch.w)*s; // up close, mostly fine points and a few large ones
  gl_PointSize=(size+haze*4.)*2.*ratio;ink=(pick<.68?c0:pick<.88?c1:c2)*min(ink_,1.35)/(1.+haze*7.);soft=11.;return;}
 if(L==13){across=vec2(float(int(id)&1),float(int(id)>>1))*res;gl_Position=clip(across);across=(across-hole.xy)/hole.z;ink=vec3(hole.w);soft=9.;return;} // the dark, but for where it is looking
 if(L==12){                                   // the torch: from the orb to what it is looking at
  vec2 d=beam.xy-orb.xy,t=normalize(d+1e-4),s=vec2(-t.y,t.x);float e=float(int(id)>>1),v=float(int(id)&1)*2.-1.;float far=length(d)+beam.z*1.3,wide=beam.z*2.;across=vec2(v*wide,e*far);gl_Position=clip(orb.xy+t*across.y+s*across.x);ink=vec3(beam.w,max(length(d),1.),beam.z);fog=orb.z;soft=8.;return;}
 // L==11: the board itself, as a wave of light goes over it
 vec2 g=vec2(float(int(id)&1)*2.-1.,float(int(id)>>1)*2.-1.),c=wave.xy+g*vec2(1500.,700.);c.y=g.y*640.;vec4 q=M*vec4(c,0.,1.);
 across=c;ink=wave.xyz;fog=wave.w;soft=7.;gl_Position=vec4(q.x/res.x*2.-q.w,q.w-q.y/res.y*2.,0.,q.w);
}
