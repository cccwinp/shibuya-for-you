// The crossing and the tiled pavement are painted on the same y=0 plane.
// The 10 cm elevation used for the observer's eye is not a second floor.
export const hipReach=mood=>.89*Math.sin(.337+.06*mood);
export const footWidth=kind=>[1,3,4,8,10].includes(kind)?.090474:.102;

// Distance along the resolved heading, in metres. A sidestep, a change of
// camera or an obstacle stopping the crowd cannot spin the legs in place.
export function stepPose(a,continuous,dt){
 if(continuous){
  const dx=a.X-a.prevX,dz=a.Z-a.prevZ;
  if(a.gait>0&&dt>0){
   const yaw=(a.prevAngle+a.angle)*.5;
   const s=Math.sin(yaw),c=Math.cos(yaw);
   a.travel+=Math.max(0,dx*s+dz*c);
   // Let the ankles absorb small sideways corrections from the crowd
   // solver. Bound the lean, then recenter across the next weight transfer.
   const lateral=(dx*c-dz*s)/(a.h*a.build);
   const support=a.lift<0?1:-1;
   const turn=(a.angle-a.prevAngle)*(.04+support*a.plant);
   const release=dt*(1.55+4.7*Math.max(0,1-2.4*Math.abs(a.lift)));
   a.ankleX=Math.max(-.088,Math.min(.088,(a.ankleX-lateral-turn)/(1+release)))*a.gait
  }else if(!a.gait)a.ankleX=0
 }else {a.travel=a.dist;a.ankleX=0}
 const phase=a.phase=a.travel*a.pace+a.seed;
 const cycle=phase/(Math.PI*2)+.25;
 // Constant backward speed relative to the hip during contact. At each
 // extremum the returning foot starts its swing; only that foot comes up.
 a.plant=(1-4*Math.abs(cycle-Math.floor(cycle)-.5))*a.reach*a.gait;
 a.swing=Math.sin(phase)*a.gait;
 a.lift=Math.cos(phase)*a.gait
}
