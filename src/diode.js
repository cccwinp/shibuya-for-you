// The texture is a signal. Resolve the light from the display in wall space,
// before the camera's exposure, diffusion, depth of field and motion blur.
export const diode=`
 varying vec3 wallPoint;
 uniform samplerCube facadeMap;
 uniform vec2 metres;
 uniform vec3 azimuth; // normal.x, normal.z, subtended arc in radians
 uniform float boardClock,pitchPx;
 uniform vec3 flare;
 float lot(vec2 k){
  vec3 v=fract(k.xyx*vec3(.1031,.1030,.0973));
  v+=dot(v,v.yzx+33.33);return fract((v.x+v.y)*v.z);
 }
 vec2 footprint(vec2 p){
  vec2 x=dFdx(p),y=dFdy(p);
  return sqrt(x*x+y*y)*pitchPx;
 }
 // At close range the light is emitted from the centre of each package.
 // This smooth reconstruction never snaps a whole face to a small bitmap.
 vec2 reconstruct(vec2 st){
  vec2 count=panels*vec2(8.,7.),pixel=st*count;
  vec2 visible=1.-smoothstep(vec2(.156),vec2(.428),footprint(pixel));
  return st-.071*sin(6.2831853*(pixel-.5))*visible/count;
 }
 vec3 vision(vec3 signal,vec3 bounce,vec2 st){
  vec3 sight=normalize(cameraPosition-wallPoint);
  float phi=(st.x-.5)*azimuth.z;
  vec2 n=mat2(cos(phi),-sin(phi),sin(phi),cos(phi))*azimuth.xy;
  vec3 normal=vec3(n.x,0.,n.y);
  float incidence=clamp(abs(dot(normal,sight)),.0,1.);
  float away=1.-incidence;
  float grazing=away*away;
  // The vertical beam is narrower than the horizontal one. Shallow metal
  // shades on each row cut the output on the upper and receding panels.
  float slope=abs(sight.y);
  float falloff=(1.-.448*grazing-.10*away)*(1.-.177*smoothstep(.22,.78,slope));
  vec3 white=vec3(1.,1.035,1.139)+vec3(-.062,-.031,.12)*away;
  // Printed blacks are replaced by the dark, slightly reflective LED mask.
  vec3 direction=reflect(-sight,normal);
  vec3 across=direction*53.+(wallPoint-vec3(0.,11.78,0.))*vec3(.232,1.,.232);
  vec3 street=textureCube(facadeMap,across,1.33).rgb;
  vec3 black=vec3(.0035,.0055,.0121)*(.787+grazing*1.38+.29*st.y);
  black+=street*vec3(.83,.958,1.19)*(.028+.145*grazing);
  black+=flare*(.039+.16*grazing);
  vec2 cabinet=st*panels;
  vec2 dx=max(vec2(.0001),footprint(cabinet));
  vec2 d=abs(fract(cabinet+.5)-.5);
  // 4 mm joints, with their integrated opacity when too small to resolve.
  vec2 strip=(1.-smoothstep(vec2(.0),dx*.79+vec2(.013,.017),d))*min(vec2(.67),vec2(.007,.011)/dx);
  float joints=max(strip.x,strip.y)*(1.-smoothstep(.13,.39,max(dx.x,dx.y)));
  float bin=lot(floor(cabinet))-.5;
  float driver=(1.-smoothstep(.088,.247,max(dx.x,dx.y)));
  vec3 balance=1.+(vec3(.058,.053,.046)*bin+vec3(-.017,.003,.017)*(lot(floor(cabinet*.5)+7.)-.5))*driver;
  // Band-limit the two axes separately, so the curved wings do not shimmer
  // as they pass the pixel limit of a handset, the road mirror or a lens.
  vec2 dots=cabinet*vec2(8.,7.);
  vec2 k=footprint(dots);
  vec2 sharp=(1.-smoothstep(vec2(.221),vec2(.494),k))*exp(-2.14*k*k);
  vec2 wave=cos(dots*6.2831853);
  float rows=1.-(.203+.071*slope)*wave.y*sharp.y;
  float columns=1.-.14*wave.x*sharp.x;
  float roll=fract(st.y*.794+boardClock*.249+azimuth.x*.31)-.5;
  float scan=1.-.026*exp(-roll*roll*175.);
  // A very weak RGB triad at reading distance. Its luma sums to neutral.
  vec3 phase=vec3(.035,.0,-.035)*sin(dots.x*6.2831853)*sharp.x*sharp.x;
  vec2 physical=min(st,1.-st)*metres;
  float edge=min(physical.x,physical.y);
  float fw=clamp(fwidth(edge)*pitchPx,.003,.102);
  float iris=smoothstep(.048-fw*.63,.06+fw*.63,edge);
  float lip=1.-smoothstep(.004,.013+fw*.61,abs(edge-.018));
  float lamp=1.-.136*exp(-max(.0,edge-.049)*11.);
  vec3 rim=black*.55+vec3(.04,.053,.081)*lip+street*(.023+.197*lip);
  rim+=bounce*drive*(.031+.289*lip);
  float whitePoint=max(signal.r,max(signal.g,signal.b));
  signal*=1.-.103*smoothstep(.36,1.,whitePoint);
  vec3 leds=signal*white*balance*falloff*scan*lamp*(1.-joints*.684)*rows*(columns+phase);
  vec3 glass=black+drive*((leds*1.175+.027*bounce)+.0014);
  return mix(rim,glass,iris);
 }
`;