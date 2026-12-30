precision highp float;precision highp int;
in vec3 ink;in float soft,fog;in vec2 across;uniform float T;uniform vec4 orb,touch;uniform float sun;uniform vec3 c0,c1,c2;out vec4 pixel;
mat2 rot(float a){return mat2(cos(a),-sin(a),sin(a),cos(a));}
// under the beads: nearly black, one side turned to the light, so it reads as a solid ball
void body(){
 float r=length(across);if(r>1.08)discard;float edge=1.-smoothstep(1.-fog*1.2,1.+fog*.8,r),z=sqrt(max(0.,1.-min(r*r,1.)));vec3 n=vec3(across,z);
 float d=max(0.,dot(n,vec3(rot(sun)*vec2(-.52,-.62),.59))),rim=pow(1.-z,2.4),low=.5+.5*dot(normalize(across+1e-4),vec2(.50,.86)),on=mix(.35,1.,orb.w)*ink.x;
 vec3 c=vec3(.016,.021,.025)+(c0*(.015+mix(.34,.13,smoothstep(26.,120.,ink.z))*d*d*d*(1.-.45*touch.w))+mix(c0,c2,low)*rim*(.05+.13*low*low+.10*d+touch.w*.42*d*d)*mix(2.2,1.,smoothstep(26.,120.,ink.z)))*on;c+=vec3(1.,.72,.30)*ink.y*.16*pow(max(0.,-across.y),1.6)*(.4+.6*z);
 float a=edge*mix(.45,1.,ink.x);pixel=vec4(c*a,a*.95);
}
// one of two hundred: the same ball, cheaply. A lit side, a rim, and a few points going round.
void mote(){
 float r=length(across),e=clamp(fog,.02,.9),in_=1.-smoothstep(1.-e*.6,1.+e*.6,r),z=sqrt(max(0.,1.-min(r*r,1.)));vec3 n=vec3(across,z);float d=max(0.,dot(n,vec3(-.52,-.62,.59)));
 vec2 g=vec2(atan(n.x,n.z+.001)+ink.x,n.y*1.9+ink.z*6.)*vec2(1.9099,1.7);g.x+=.5*mod(floor(g.y),2.);float spot=smoothstep(.40,.12,length(fract(g)-.5))*(.35+.65*z)*(1.-smoothstep(.3,.8,e));
 vec3 own=ink.z>.86?c2:ink.z>.70?mix(c0,c1,.7):c0;vec3 c=vec3(.012,.018,.022)+own*(.04+.50*d*d)+mix(own,c1,.6)*spot*(.40+1.*d)+mix(c0,c2,ink.z)*pow(1.-z,2.2)*.40;
 float glow=exp(-max(r-.9,0.)*6.)*.20*(1.-smoothstep(1.2,1.68,r));pixel=vec4((c*in_+own*glow*(1.-in_))*ink.y,in_*.94*min(1.,ink.y));
}
// a five-pointed star, cut like a gem
void star(){
 vec2 p=rot(ink.y)*across;vec2 q=vec2(abs(p.x),-p.y);const vec2 k1=vec2(.809016994,-.587785252),k2=vec2(-.809016994,-.587785252);
 q-=2.*max(dot(k1,q),0.)*k1;q-=2.*max(dot(k2,q),0.)*k2;q.x=abs(q.x);q.y-=.92;vec2 b=.50*vec2(-k1.y,k1.x)-vec2(0.,1.);float h=clamp(dot(q,b)/dot(b,b),0.,.92),d=length(q-b*h)*sign(q.y*b.x-q.x*b.y)-.07;
 float in_=1.-smoothstep(-fog*.5,fog*.5,d),A=atan(p.x,-p.y),cut=step(.5,fract(A/1.25663706+1.)),lift=.5+.5*dot(normalize(p+1e-4),vec2(-.5,-.86));
 vec3 c=mix(vec3(1.,.66,.20),vec3(1.,.90,.56),clamp(.15+.45*cut+.45*lift,0.,1.));c=mix(c,vec3(1.,.97,.84),smoothstep(-.09,-.0,d)*.55);
 float glow=exp(-max(d,0.)*4.2)*.42*(1.-smoothstep(1.2,1.95,length(across)));pixel=vec4((c*in_+vec3(1.,.66,.24)*glow*(1.-in_))*ink.x,in_*ink.x);
}
// a wave of light going over the board, catching its weave
void cloth(){
 vec2 p=across;float d=length(p-ink.xy),back=ink.z-d,front=exp(-back*back/9000.)*(back>0.?1.:smoothstep(-90.,0.,back)),wake=back>0.?exp(-back/420.)*.22:0.;
 vec2 g=abs(fract(p/vec2(22.,44.)-.5)-.5)*vec2(22.,44.),w=fwidth(p)*.8;float weave=max(1.-smoothstep(0.,w.x*1.4,g.x),.7*(1.-smoothstep(0.,w.y*1.4,g.y)));
 float far=smoothstep(1.,.45,abs(p.y)/640.);vec3 c=mix(c0,c1,front*.5)*((front*.11+wake*.05)+weave*(front*.34+wake*.45))*fog*far;pixel=vec4(c,max(c.g,c.b)*.8);
}
// the torch
void torch(){
 float u=across.y/ink.y,v=across.x/mix(fog*.5,ink.z,clamp(u,0.,1.2)),side=exp(-v*v*2.6),len=smoothstep(fog*.7,fog*1.3,across.y)*(1.-smoothstep(.45,1.15,u));vec2 e=vec2(across.x,across.y-ink.y)/ink.z;vec3 c=mix(c1,c0,.35)*(side*len*.34/(.45+u*1.5)+.10*exp(-dot(e,e)*1.8))*ink.x;pixel=vec4(c,0.);
}
void main(){
 vec3 c;
 if(soft>4.5&&soft<5.5){pixel=vec4(0.,0.,0.,ink.r*pow(max(0.,1.-length(across)),1.6));return;}
 if(soft>3.5&&soft<4.5){body();return;}
 if(soft>11.5){mote();return;}
 if(soft>10.5){float d=length(gl_PointCoord-.5)*2.,a=d<.22?mix(1.,.85,d/.22):d<.44?mix(.85,.14,(d-.22)/.22):d<.75?mix(.14,.025,(d-.44)/.31):d<1.?mix(.025,0.,(d-.75)/.25):0.;c=min(ink*a,vec3(1.));pixel=vec4(c,max(c.r,max(c.g,c.b))*.6);return;} // a bead, with the app's own falloff
 if(soft>9.5){star();return;}
 if(soft>8.5){float d=length(across);pixel=vec4(0.,0.,0.,ink.r*(.33*smoothstep(20.,50.,d)+.61*smoothstep(42.,92.,d)));return;}
 if(soft>7.5){torch();return;}
 if(soft>6.5){cloth();return;}
 if(soft>1.5&&soft<2.5){float v=across.x*across.x;c=ink*mix(exp(-v*26.)+.20*exp(-v*4.)*(1.-v),exp(-v*4.5)*(1.-v),smoothstep(0.,.35,fog));}
 else if(soft>2.5&&soft<3.5){vec2 e=fog<0.?across.yx:across;float d=length(e),out_=1.-smoothstep(.6,1.,d);c=ink*(.42*exp(-d*d*14.)+exp(-e.x*e.x*900.-e.y*e.y*7.)+.10*exp(-d*d*4.))*out_;}
 else if(soft>.5&&soft<1.5){float r=length(across),g=max(0.,1.-r),lit=max(0.,.35+.65*dot(across/max(r,1e-3),normalize(vec2(-.52,-.62))));
  float air=exp(-max(r*2.9-1.,0.)*7.)*lit*lit*g*touch.w; // the air round it, up close
  pixel=vec4(ink*(g*g*g+air*1.35),0.);return;}
 else{float d=length(gl_PointCoord-.5)*2.;c=soft>5.5?ink*exp(-4.*d*d)*(1.-smoothstep(.8,1.,d)):ink*(1.-smoothstep(.45,.9,d));}
 c=min(c,vec3(1.));pixel=vec4(c,max(c.r,max(c.g,c.b))*.85);
}
