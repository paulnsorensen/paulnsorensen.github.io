/* The wheel: the fire, the burning cheese, the five carved runes and the turn
   toward a hovered project. One 121-frame film of the flames is the only clock;
   it also lights the cheese, the runes and the walls. Two WebGL layers draw the
   cheese and the runes. Without WebGL, the page plays a rendered loop and shows
   the rune artwork. With reduced motion or data saving on, it stays a still. */
(() => {
  const canvas = document.querySelector(".fire");
  const control = document.querySelector(".motion");
  if (!canvas || !control || navigator.connection?.saveData) return;
  const still = canvas.previousElementSibling;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const light = canvas.nextElementSibling;
  const reflection = light.getContext("2d");
  if (reflection) reflection.globalCompositeOperation = "copy";

  // Play the same 121-frame crown at 20 fps. The melt shares that clock.
  const film = new Image();
  film.onerror = () => useBaked();
  let renderLight = null, renderModel = null, sculpt;
  film.fetchPriority = "low";
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  let inView = !("IntersectionObserver" in window);
  const {width, height} = canvas;
  let ready = false, paused = false, request, last, elapsed = 0, current = -1;
  let lightingStarted = false;
  // One turn in table coordinates. Positive yaw brings the right side closer.
  const floor=document.querySelector(".floor");
  const links=[...floor.querySelectorAll(".project")];
  const compact=matchMedia("(max-width:56rem)");
  let degrees=0, target=0, motionFrame=0, activeLink=null, highlight=-1;
  // Each seal keeps its own afterglow when the pointer crosses to another.
  const turnMs=1850, peakMs=280;
  const glows=links.map(a=>{
    const shot=a.querySelector(".rune");
    shot.style.setProperty("--pulse","0");
    return {shot,start:0,from:0,value:0,glint:0};
  });
  function smooth(x){
    const t=Math.min(1,Math.max(0,x));
    return t*t*(3-2*t);
  }
  function illuminate(now){
    glows.forEach((g,i)=>{
      const age=now-g.start;
      const held=i===highlight;
      let strength;
      if(paused||reduced.matches)strength=held?1:0;
      else if(!held)strength=g.from*(1-smooth(age/1050));
      else if(age<peakMs)strength=g.from+(1-g.from)*smooth(age/peakMs);
      else strength=1-.82*smooth((age-peakMs)/(turnMs-peakMs));
      if(g.value===strength)return;
      g.value=strength;
      g.shot.style.setProperty("--pulse",strength.toFixed(3));
    });
  }
  function setPose(value,now){
    degrees=value;
    floor.style.setProperty("--spin",degrees+"deg");
    illuminate(now);
    renderModel?.();
    renderLight?.();
  }
  function face(link){
    const index=links.indexOf(link),start=performance.now();
    const changed=index!==highlight;
    if(changed||paused||reduced.matches){
      for(const i of [highlight,index]){
        if(i<0)continue;
        const g=glows[i];
        g.from=g.value;
        g.start=start;
      }
      if(index>=0)glows[index].glint=0;
      highlight=index;
    }
    illuminate(start);
    const sign=link?.classList.contains("left")?-1:1;
    const amount=index<0?0:index===0?4:compact.matches?6:9.5;
    const end=paused||reduced.matches?0:sign*amount;
    if(!changed&&end===target&&!(degrees&&(paused||reduced.matches))){renderLight?.();return;}
    target=end;
    cancelAnimationFrame(motionFrame);
    motionFrame=0;
    const from=degrees;
    function ease(){
      const now=performance.now(), t=Math.min(1,(now-start)/turnMs);
      setPose(t===1?target:from+(target-from)*smooth(t),now);
      motionFrame=t<1?requestAnimationFrame(ease):0;
    }
    if(reduced.matches||paused)setPose(0,start);
    else motionFrame=requestAnimationFrame(ease);
  }
  const focused=()=>links.find(a=>a.matches(":focus-visible"));
  for(const link of links){
    link.addEventListener("pointerenter",e=>{
      if(e.pointerType!=="touch"){activeLink=link;face(link);}
    });
    link.addEventListener("pointermove",e=>{
      if(activeLink!==link)return;
      const b=link.querySelector(".rune").getBoundingClientRect();
      glows[links.indexOf(link)].glint=Math.max(-.92,Math.min(.92,2*(e.clientX-b.left)/b.width-1));
      if(paused)renderLight?.();
    });
    link.addEventListener("pointerleave",()=>{activeLink=null;face(focused())});
    link.addEventListener("focus",()=>{if(link.matches(":focus-visible"))face(link)});
    link.addEventListener("blur",()=>face(activeLink));
  }
  compact.addEventListener("change",()=>face(activeLink||focused()));
  reduced.addEventListener("change",()=>face(activeLink||focused()));

  const vault = floor.querySelector(".vault");
  let bounce;
  function play(now) {
    elapsed += now - last;
    last = now;
    const frame = Math.floor(elapsed * 20 / 1000) % 121;
    if (frame !== current) {
      ctx.clearRect(0, 0, width, height);
      ctx.drawImage(film, (frame % 11) * width, Math.floor(frame / 11) * height,
        width, height, 0, 0, width, height);
      // Spread the light from the lower face across the stone, not the entire frame.
      reflection?.drawImage(canvas, 0, height / 2, width, height / 2, 0, 0, light.width, light.height);
      current = frame;
      if (bounce) vault.style.opacity = bounce[frame];
      if (!motionFrame) { renderModel?.(); renderLight?.(); }
    }
    if (!paused) request = requestAnimationFrame(play);
  }
  function sync() {
    cancelAnimationFrame(request);
    const active = inView && !document.hidden && !reduced.matches;
    // The raw film is a texture for the model, never a substitute for it.
    if (active && !film.src) {
      const layer=document.createElement("canvas");
      sculpt=layer.getContext("webgl",{alpha:true,antialias:true,depth:true,premultipliedAlpha:true,powerPreference:"low-power"});
      film.src = sculpt ? canvas.dataset.frames : canvas.dataset.baked;
    }
    if (active && ready && (!paused || current < 0)) {
      last = performance.now();
      play(last);
    }
    still.hidden = current >= 0 && !reduced.matches;
    canvas.hidden = control.hidden = !still.hidden;
    const label = paused ? "Play flames" : "Pause flames";
    control.setAttribute("aria-label",label);
    control.title = label;
    if (active && ready && !lightingStarted) {
      lightingStarted = true;
      firelight(film).catch(error => {
        console.warn("Using rendered rune plates:", error);
        if (!renderModel) useBaked();
      });
    }
  }
  function useBaked() {
    if (!sculpt) return;
    sculpt = null;
    ready = false;
    current = -1;
    film.src = canvas.dataset.baked;
    sync(); // Show the matching still until we can paint the same moment in the loop.
  }
  film.onload = async () => {
    try { await film.decode(); } catch { return useBaked(); }
    ready = film.naturalWidth === width * 11 && film.naturalHeight === height * 11;
    if (!ready) return useBaked();
    sync();
  };
  if (!inView) {
    new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      sync();
    }).observe(canvas.parentElement);
  }
  control.addEventListener("click", () => { paused = !paused; face(activeLink||focused()); sync(); });
  document.addEventListener("visibilitychange",sync);
  reduced.addEventListener("change",sync);
  sync();

  // Read the green channel of the three flame regions once, not once per frame.
  function measureFire(film) {
    const sample = document.createElement("canvas");
    sample.width = sample.height = 264; // 24 pixels per cell, 11 cells across.
    const c = sample.getContext("2d", {willReadFrequently:true});
    c.imageSmoothingQuality = "high";
    c.drawImage(film, 0, 0, 264, 264);
    const pixels = c.getImageData(0,0,264,264).data;
    return Array.from({length:121}, (_, frame) => {
      const start = 24 * (frame % 11 + Math.floor(frame / 11) * 264);
      return [3,9,15].map((x, i) => {
        let sum = 0;
        for (let y=11; y<19; y++) for (let j=x; j<x+6; j++) {
          const k = (start + y*264 + j)*4;
          sum += pixels[k+1]*pixels[k+3];
        }
        const green = sum / (48*255*255);
        return .08 + Math.max(0, green - [.09,.07,.19][i]) * [2.7,2.1,3.5][i];
      });
    });
  }

  // One indexed mesh: a slice of a wheel, with a curved rind, two cut
  // faces, a top and actual depressions. Units are fractions of the pyre.
  function carve() {
    const vertices = [], indices = [];
    const radius=.766, start=-.76, sweep=1.30, height=.50;
    const clamp = x => Math.min(1,Math.max(0,x));
    let seed=137;
    const random = () => ((seed = Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
    const cuts = [
      [[.15,.26,.047],[.18,.76,.029],[.27,.54,.068],[.32,.89,.035],[.36,.16,.028],
       [.48,.28,.059],[.52,.70,.053],[.62,.47,.033],[.73,.21,.042],[.77,.62,.075],
       [.87,.87,.035],[.93,.32,.046],[.40,.57,.025],[.59,.89,.023]],
      [[.31,.25,.058],[.21,.61,.036],[.48,.83,.05],[.63,.47,.061],[.89,.31,.037]],
      [[.28,.30,.034],[.43,.70,.066],[.63,.19,.04],[.72,.63,.074],[.90,.38,.043],[.87,.84,.025]]
    ];
    function sheet(cols,rows,kind) {
      const first=vertices.length/11, pitch=cols+1;
      const top=kind===2, flame=kind===3;
      const point=(u,v)=>{
        const angle=start+sweep*(top?v:kind===1?1-u:1);
        const r=kind===1?radius:radius*u;
        return [-.383+r*Math.cos(angle),-.035+r*Math.sin(angle)];
      };
      // Place eyes in face space, not screen space. Keep a lip around each one.
      const center=(u,v)=>top?point(u,v):[u*(kind?radius*sweep:radius),v*height];
      const holes=(cuts[kind]||[]).map(([u,v,r])=>[...center(u,v),r]);
      for(let n=0; !flame && n<164; n++){
        const u=.05+random()*.91, v=.05+random()*.89, r=.005+random()**3*.018;
        const [x,y]=center(u,v);
        if(top && Math.min(v,1-v)*radius*u*sweep<r+.014) continue;
        if(holes.every(([a,b,s])=>(x-a)**2+(y-b)**2>(s+r+.012)**2)) holes.push([x,y,r]);
      }
      for(let j=0;j<=rows;j++) for(let i=0;i<=cols;i++){
        const u=i/cols,v=j/rows;
        let [x,z]=point(u,v), y=height*(top ? .5 : .5-v);
        let pit=0, lip=0, recess=0, edge=0, tx=u,ty=v;
        if(flame) {
          // The crown rises from the two back edges. Sample only the tongues
          // and sparks above the old silhouette, never its cheese face.
          const left=u<.59;
          const t=left?(u-.055)/.535:(u-.59)/.41;
          const a=left?start:start+.78*t;
          const r=left?radius*t:radius;
          x=-.383+r*Math.cos(a); z=-.035+r*Math.sin(a);
          y=height/2+.29*(1-v)-.026;
          tx=left ? .135+.425*t : .56+.29*t;
          ty=(left ? .333-.188*t : .145+.252*t)-(.29*(1-v)-.026)*.83;
        } else {
          const [a,b]=center(u,v);
          for(let h=0;h<holes.length;h++){
            const eye=holes[h],dx=a-eye[0],r=eye[2];
            if(Math.abs(dx)>r*1.21) continue;
            const d=(dx*dx+(b-eye[1])**2)/(r*r);
            if(d>1.45) continue;
            const k=Math.sqrt(d)*(1+.037*Math.sin(113*a+58*b)+.033*Math.sin(89*b));
            pit=Math.max(pit,clamp((1-k)*4.5)**.78*(1-.48*k));
            recess=Math.max(recess,Math.min(.04,r*.67)*Math.sqrt(Math.max(0,1-k*k)));
            lip=Math.max(lip,clamp(1-Math.abs(k-.99)*5));
          }
          const s=top?Math.min(1-u,u*sweep*Math.min(v,1-v))*radius:
            Math.min(u*radius,(1-u)*radius,v*height,(1-v)*height);
          edge=1-clamp(s/.019);
          pit*=clamp(s/.021);
          const relief=(.0024*lip-recess*clamp(s/.022))*(1-edge);
          if(top) y+=relief;
          else {
            const a=start+sweep*(1-u);
            x+=relief*(kind===1?Math.cos(a):-Math.sin(start+sweep));
            z+=relief*(kind===1?Math.sin(a):Math.cos(start+sweep));
          }
          // The same distortion on every face keeps the seams closed.
          const round=.021*edge*edge;
          const warp=.0025*Math.sin(x*52+z*34+y*17)+.0016*Math.cos(91*z-61*y);
          x*=1-round+warp; z*=1-round+warp;
          y=y*(1-round)+warp+.002*Math.sin(33*x+21*z);
          if(!top){
            const flow=1+clamp((v-.65)/.35)**3*(.054+.018*Math.sin(x*77+z*40));
            x*=flow; z*=flow;
          }
        }
        vertices.push(x,y,z, 0,0,0, tx,ty, pit,edge,kind);
        if(i&&j){
          const k=first+j*pitch+i;
          indices.push(k-pitch-1,k-1,k,k-pitch-1,k,k-pitch);
        }
      }
    }
    sheet(120,78,0);
    sheet(72,56,1);
    sheet(100,86,2);
    // A fillet follows the actual three edges of the wedge. Its inner lip
    // overlaps the foot. The outer edge splays onto the bed of the wheel.
    function puddle(cols,rows,outline,kind=4){
      const first=vertices.length/11;
      for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
        const u=i/cols, v=j/rows, [x,y,z]=outline(u,v);
        let source=0, glow=0;
        if(kind===4){
          for(const [site,span] of wicks){
            const d=(u-site)*2.6/span;
            if(1-d*d>glow){glow=1-d*d;source=site;}
          }
        }
        vertices.push(x,y,z,0,0,0,u,v,source,glow,kind);
        if(i&&j){
          const k=first+j*(cols+1)+i;
          indices.push(k-cols-2,k-1,k,k-cols-2,k,k-cols-1);
        }
      }
    }
    const border=t=>{
      t=(t+3)%3;
      const a=start+sweep*clamp(2-t), r=radius*Math.min(1,t,3-t);
      return [-.383+r*Math.cos(a),-.035+r*Math.sin(a)];
    };
    function shore(u,v){
      const t=3*u, phi=2*Math.PI*u, [x,z]=border(t);
      const [xl,zl]=border(t-.094),[xr,zr]=border(t+.094);
      const len=Math.hypot(xr-xl,zr-zl);
      const bead=(.5+.5*Math.sin(10*phi+1.6*Math.cos(phi*4)))**2;
      const lip=.065+.013*Math.cos(6*phi)+.009*Math.sin(17*phi)+.046*bead;
      const spread=lip*Math.sin(v*1.57);
      const y=-.258+.061*(1-v)**4+.021*Math.sin(Math.PI*v)**.56;
      const scale=.91+.105*v;
      return [x*scale-(zr-zl)*spread/len,y,z*scale+(xr-xl)*spread/len];
    }
    // Patchy pools of fat burn at the foot of the wedge. The last two
    // numbers give each cluster its own spread and maximum height.
    const wicks=[
      [.483,.061,.199],[.44,.037,.101],[.395,.054,.19],
      [.024,.038,.113],[.063,.074,.244],[.078,.04,.125],
      [.137,.046,.147],[.162,.085,.265],[.185,.051,.157],
      [.244,.06,.118],[.285,.077,.245],[.304,.042,.127],
      [.353,.044,.144]
    ];
    puddle(336,15,shore);
    for(const [x,z,r] of [[-.25,.203,.023],[-.193,.2,.012],[.115,.424,.027],[.092,.48,.012],[.49,.074,.016],[.465,.132,.009]]){
      puddle(28,5,(u,v)=>[x+r*1.26*v*Math.cos(u*2*Math.PI),-.256+.013*Math.sqrt(1-v*v),z+r*v*Math.sin(u*2*Math.PI)],3.75);
    }

    // Both translucent layers test against the solid cheese and pool.
    const solid=indices.length;
    sheet(100,1,3);
    for(const [site,span,rise] of wicks){
      const [x,y,z]=shore(site,.56);
      // Root the plume in the fillet, not a vertical sheet around its outline.
      puddle(4,8,(u,v)=>[x+span*(2*u-1),y-.008+rise*v,z+.008],5+site);
    }
    // Smooth the normals over adjoining triangles, but not across a cut.
    for(let i=0;i<indices.length;i+=3){
      const a=indices[i]*11,b=indices[i+1]*11,c=indices[i+2]*11;
      const dx=vertices[b]-vertices[a],dy=vertices[b+1]-vertices[a+1],dz=vertices[b+2]-vertices[a+2];
      const ex=vertices[c]-vertices[a],ey=vertices[c+1]-vertices[a+1],ez=vertices[c+2]-vertices[a+2];
      for(const k of [a,b,c]){
        vertices[k+3]+=dy*ez-dz*ey;
        vertices[k+4]+=dz*ex-dx*ez;
        vertices[k+5]+=dx*ey-dy*ex;
      }
    }
    return [new Float32Array(vertices),new Uint16Array(indices),solid];
  }
  function pipeline(gl, vertex, fragment) {
    const program=gl.createProgram();
    for(const [kind,source] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]) {
      const stage=gl.createShader(kind);
      gl.shaderSource(stage,source);
      gl.compileShader(stage);
      if(!gl.getShaderParameter(stage,gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(stage));
      gl.attachShader(program,stage);
      gl.deleteShader(stage);
    }
    gl.linkProgram(program);
    if(!gl.getProgramParameter(program,gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);
    return program;
  }

  function model(power,gl){
    const layer=gl.canvas;
    layer.className="forge";
    const program=pipeline(gl,`attribute vec3 position, normal, relief;
attribute vec2 mapping;
uniform vec2 turn;
uniform float phase;
varying vec3 p, n, cut;
varying vec2 uv;
vec3 rotateY(vec3 a) {
  return vec3(dot(a.xz,turn),a.y,dot(a.zx,vec2(turn.x,-turn.y)));
}
void main(){
  p=position; cut=relief; uv=mapping;
  n=rotateY(normalize(normal+vec3(.00000001)));
  if(cut.z>3.9){
    // Advect the molten edge and the flame roots together; fix the inner fillet.
    float theta=(cut.z>4.5?cut.z-5.:uv.x)*6.2831853;
    float spill=cut.z>4.5 ? .61 : smoothstep(.04,.92,uv.y);
    float surge=sin(theta*9.+phase*3.)+.57*cos(theta*16.-phase*5.);
    p.xz+=normalize(p.xz+vec2(.00001))*.015*spill*surge;
    if(cut.z>4.5)p.x+=.021*uv.y*sin(phase*3.-uv.y*4.+theta*5.);
    p.y+=.006*sin(phase*4.-theta*11.)*spill;
  }
  vec3 q=rotateY(p);
  float rise=.936*q.y-.352*q.z;
  float near=.352*q.y+.936*q.z;
  gl_Position=vec4(1.81*q.x,1.81*rise-.236,-near,1.);
}`,
      `precision highp float;
uniform sampler2D loop, grain;
uniform vec3 heat;
uniform float phase;
varying vec3 p, n, cut;
varying vec2 uv;
float noise(vec2 q){return texture2D(grain,q/128.).r;}
// Sample a rising column twice, a loop apart. Match position and velocity
// at the film seam without rushing through an entire noise texture.
float rising(vec2 q,float rate){
  float t=phase/6.2831853;
  q.y-=rate*t;
  return mix(noise(q),noise(q+vec2(0.,rate)),smoothstep(.16,.84,t));
}
vec4 burn(float u,float h,float fuel){
  float drift=sin(phase*2.-2.8*h)+.48*sin(phase*5.-5.1*h);
  float lean=rising(vec2(u*13.,h*3.2),15.)-.5;
  float bend=h*(.015*drift+.075*lean);
  float curl=rising(vec2((u+bend)*37.,h*5.),24.)-.5;
  float x=u+bend+curl*(.008+.044*h);
  float plume=rising(vec2(x*60.,h*3.),17.);
  float detail=rising(vec2(x*148.+3.*lean,h*6.),29.);
  float flame=fuel+.51*plume+.265*detail+.145*curl-h;
  float a=smoothstep(-.087,.144,flame)*smoothstep(0.,.055,h)*(1.-smoothstep(.76,.98,h));
  vec3 ember=mix(vec3(.98,.21,.012),vec3(1.,.58,.036),smoothstep(-.06,.23,flame));
  vec3 core=mix(ember,vec3(1.,.90,.42),smoothstep(.17,.60,flame));
  return vec4(core,a);
}
// A bright foot narrows to a translucent, wind-torn tip. The warm
// reflection in the pool follows the same fuel cycle as each plume.
float fuelAt(float site){
  float seed=site*181.;
  float breath=.55+.25*sin(phase*4.+seed)+.20*sin(phase*7.+seed*1.6);
  return smoothstep(.06,.94,breath);
}
vec4 kindle(float site){
  float h=uv.y, seed=site*127.;
  float fuel=fuelAt(site);
  float height=.275+.64*fuel+.08*sin(phase*11.+seed);
  float y=h/height;
  float x=2.*uv.x-1.;
  float gust=rising(vec2(seed,h*3.),17.)-.5;
  float bend=.19*sin(phase*4.+seed-6.*h)+.22*sin(phase*2.-h*3.)+.68*gust;
  x-=h*bend+.39*h*sin(phase*7.+seed-8.*h);
  float wave=rising(vec2(seed+x*1.85,h*4.),21.)-.5;
  float fine=rising(vec2(seed+x*4.9+wave,h*9.),32.)-.5;
  x+=wave*(.28+.52*h)+fine*(.14+.41*h);
  float width=(.44+.13*fuel)*(1.-y)+.08;
  float tongue=width-abs(x)+.4*wave+.31*fine;
  float foot=smoothstep(0.,.12,h);
  float flicker=(1.-smoothstep(.65,1.20,y-.74*wave-.41*fine));
  float veil=foot*flicker*(1.-smoothstep(.86,1.,h))*(1.-smoothstep(.78,1.,abs(uv.x*2.-1.)));
  float alpha=veil*smoothstep(-.125,.16,tongue)*(.94-.24*y)*smoothstep(.0,.48,fuel);
  float glow=exp(-4.*x*x-6.*h);
  vec3 gold=mix(vec3(1.,.28,.011),vec3(1.,.66,.052),smoothstep(-.03,.29,tongue));
  vec3 core=mix(gold,vec3(1.,.97,.66),smoothstep(.18,.56,tongue-.19*y));
  return vec4(core,min(1.,alpha+.25*glow*veil*fuel));
}
void main(){
  float pit=cut.x, bevel=cut.y;
  if(cut.z>4.5){
    vec4 fire=kindle(cut.z-5.);
    if(fire.a<.008)discard;
    gl_FragColor=fire;
    return;
  }
  if(cut.z>3.5){
    vec3 N=normalize(n);
    if(N.y<0.)N=-N;
    vec2 wave=vec2(sin(phase*4.+p.z*51.),cos(phase*3.+p.x*57.));
    float ripple=noise(p.xz*46.+wave*.84);
    N=normalize(N+vec3(wave.x,.0,wave.y)*.18*ripple);
    float glint=pow(max(0.,dot(N,normalize(vec3(-.44,.85,.57)))),15.);
    float light=dot(heat,vec3(.3,.4,.3));
    float edge=1.-smoothstep(.88,1.,uv.y);
    float glow=cut.y*(.28+.72*fuelAt(cut.x))*(1.-smoothstep(.1,.51,abs(uv.y-.54)));
    float hot=.37*light+.23*ripple+.16*noise(p.xz*13.+wave*.45);
    vec3 gold=mix(vec3(.66,.14,.006),vec3(1.,.73,.072),hot);
    gold+=vec3(1.,.81,.34)*(.72*glint+.09*noise(p.xz*128.)+.16*smoothstep(.54,.78,uv.y));
    gold+=vec3(.55,.47,.23)*glow;
    gl_FragColor=vec4(gold*(.35+.65*edge),1.);
    return;
  }
  if(cut.z>2.5){
    // Keep the embers and torn edges of the original film. A second,
    // slower current climbs from the back rim through the gaps.
    float h=clamp((p.y-.224)/.29,0.,1.);
    float u=uv.x;
    float foot=mix(.333,.145,clamp((u-.135)/.425,0.,1.))+.252*max(0.,(u-.56)/.29);
    vec2 sampleAt=vec2(u+.012*h*sin(phase*4.-6.*h),mix(foot,uv.y,.82));
    vec4 live=texture2D(loop,sampleAt);
    live.a*=smoothstep(.0,.012,sampleAt.y)*(1.-smoothstep(.83,.85,u));
    float source=noise(vec2(19.*u,15.)+vec2(sin(phase),cos(phase)));
    vec4 veil=burn(u+.345,h,.38*source-.26+.11*heat.y);
    float edge=smoothstep(.115,.159,u)*(1.-smoothstep(.817,.85,u));
    float a=mix(veil.a*edge,1.,live.a)*(1.-smoothstep(.77,.91,h));
    a*=smoothstep(.10,.137,u);
    if(a<.008)discard;
    vec3 color=mix(veil.rgb,live.rgb*vec3(1.19,1.03,.91),min(1.,live.a/a));
    gl_FragColor=vec4(color,a);
    return;
  }
  bool top=cut.z>1.5;
  bool rind=cut.z>.5 && !top;
  vec3 N=normalize(n);
  float light=max(0.,dot(N,normalize(vec3(-.52,.73,.55))));
  float view=max(0.,dot(N,vec3(0.,.352,.936)));
  vec2 st=top?p.xz:vec2(uv.x*(rind?1.:.766),uv.y*.473);
  float grain1=noise(st*310.);
  float fleck=noise(st*127.);
  float crust=noise(st*16.)*.52+noise(st*46.)*.29+fleck*.19;
  float marbling=crust+.32*(grain1-.5);
  float rim=pow(1.-min(view,1.),2.);
  float energy=mix(heat.x,heat.y,smoothstep(-.34,.0,p.x));
  energy=mix(energy,heat.z,smoothstep(.0,.36,p.x));
  float face=top?.0:uv.y;
  float distanceToTop=top?.0:face;
  // A hot streak runs down from the lip above the dark toasted middle.
  float melt=pow(noise(st*vec2(96.,3.)),7.)*.29+pow(noise(st*vec2(38.,3.)),4.)*.13;
  float drip=1.-smoothstep(.01,.145,distanceToTop-melt-.08*(crust-.5));
  float bottom=smoothstep(.58,.99,face+.19*(crust-.5));
  float amber=clamp(.30+.60*light+.18*(marbling-.5)+.08*energy,.0,1.);
  vec3 honey=mix(vec3(.72,.225,.008),vec3(1.12,.77,.16),amber);
  float toast=smoothstep(.38,.91,marbling+.08*light+.12*energy);
  vec3 body=mix(vec3(.042,.014,.006),vec3(.58,.19,.012),toast);
  if(rind)body*=vec3(.63,.51,.42);
  body+=vec3(.12,.057,.007)*energy;
  body=mix(body,honey,min(1.,.98*drip+bottom*.96));
  if(top)body=honey*vec3(1.09,1.02,.9);
  float fresnel=clamp(.46*rim+.40*bevel,0.,1.);
  body+=vec3(1.,.51,.085)*(bevel*.38+fresnel*.4+.035*energy);
  body*=1.+.13*(grain1-.5)+.10*(fleck-.5);
  // The interiors stay very dark; only the far lip catches the key light.
  float ao=smoothstep(.09,.87,pit);
  vec3 cavity=mix(vec3(.043,.012,.004),vec3(.88,.34,.018),(.23+light*.75)*(1.-ao*.92));
  body=mix(body,cavity,smoothstep(0.,.55,pit));
  body+=vec3(1.,.64,.17)*light*max(0.,1.-abs(pit-.225)*4.1)*.79;
  float pore=smoothstep(.77,.91,grain1)*smoothstep(.58,.94,fleck);
  body*=1.-.66*pore;
  // Project the moving flame sheet onto the solid. Only the hottest
  // tongues contribute emission. The texture coordinates turn with the mesh.
  float s=mix(.133,.855,uv.x);
  vec2 probe=vec2(s,.33+.11*uv.x+.53*face);
  vec3 f=texture2D(loop,probe).rgb;
  float fire=smoothstep(.51,.82,f.g)*smoothstep(.03,.25,face);
  fire*=1.-.75*smoothstep(.72,.94,face);
  fire*=smoothstep(.12,.55,energy+.19*bottom);
  if(rind)fire=0.;
  if(!top){
    body+=vec3(1.,.43,.045)*(.12+.5*crust)*fire;
    body=mix(body,vec3(1.15,.71,.115)*(.65+.45*f.g),fire*.73);
    body+=vec3(1.,.48,.03)*max(.0,energy-.33)*(.28+.36*crust)*(1.-ao);
  }else{
    body+=vec3(.07,.105,.05)*energy*(1.-ao);
  }
  float contact=top?1.:1.-smoothstep(.91,1.0,face)*.28;
  body*=contact;
  gl_FragColor=vec4(body,1.);
}`);
    const [mesh,triangles,solid]=carve();
    gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER,mesh,gl.STATIC_DRAW);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,triangles,gl.STATIC_DRAW);
    for(const [name,size,offset] of [["position",3,0],["normal",3,3],["mapping",2,6],["relief",3,8]]){
      const index=gl.getAttribLocation(program,name);
      gl.enableVertexAttribArray(index);
      gl.vertexAttribPointer(index,size,gl.FLOAT,false,44,offset*4);
    }
    const uniform=name=>gl.getUniformLocation(program,name);
    const heat=uniform("heat"),turn=uniform("turn");
    const phase=uniform("phase");
    gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
    gl.enable(gl.DEPTH_TEST);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
    const noise=new Uint8Array(128*128);
    let state=55;
    for(let i=0;i<noise.length;i++){
      state=Math.imul(state,1664525)+1013904223|0;
      noise[i]=state>>>24;
    }
    gl.texImage2D(gl.TEXTURE_2D,0,gl.LUMINANCE,128,128,0,gl.LUMINANCE,gl.UNSIGNED_BYTE,noise);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
    gl.uniform1i(uniform("grain"),1);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
    for(const axis of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,axis,gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,width,height,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
    const box=canvas.parentElement;
    let textureFrame=-1;
    function draw(){
      if(current<0||reduced.matches||gl.isContextLost())return;
      if(current!==textureFrame){
        gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,gl.RGBA,gl.UNSIGNED_BYTE,canvas);
        textureFrame=current;
      }
      const yaw=-degrees*Math.PI/180;
      gl.uniform2f(turn,Math.cos(yaw),Math.sin(yaw));
      gl.uniform3fv(heat,power[current]);
      gl.uniform1f(phase,current*2*Math.PI/121);
      gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
      gl.drawElements(gl.TRIANGLES,solid,gl.UNSIGNED_SHORT,0);
      gl.enable(gl.BLEND);
      gl.depthMask(false);
      gl.drawElements(gl.TRIANGLES,triangles.length-solid,gl.UNSIGNED_SHORT,solid*2);
      gl.depthMask(true);
      gl.disable(gl.BLEND);
    }

    function resize(){
      layer.width=Math.min(660,Math.ceil(box.clientWidth*Math.min(devicePixelRatio,2)));
      layer.height=Math.ceil(layer.width*height/width);
      gl.viewport(0,0,layer.width,layer.height);
      draw();
    }
    const observer=new ResizeObserver(resize);
    function fallback(){
      renderModel=null;
      observer.disconnect();
      box.classList.remove("modeled");
      layer.remove();
      useBaked();
    }
    layer.addEventListener("webglcontextlost",fallback,{once:true});
    resize();
    if(gl.getError()!==gl.NO_ERROR||gl.isContextLost())return fallback();
    box.append(layer);
    box.classList.add("modeled");
    observer.observe(box);

    renderModel=draw;
  }

  // Stroke centerlines in an unprojected 256-unit square. Every stroke
  // removes material from one surface, so junctions don't stack or flicker.
  const sigils = {
    "easy-cheese": [
      [59,117, 145,49, 199,92, 199,164, 59,183, 59,117, 199,92],
      [96,141, 101,147, 96,153, 91,147, 96,141],
      [157,125, 164,132, 157,139, 150,132, 157,125]
    ],
    hallouminate: [
      [128,201, 128,86], [128,171, 62,131, 62,67, 128,107, 194,67, 194,131, 128,171],
      [108,63, 128,49, 148,63]
    ],
    "skillz-that-grillz": [
      [93,132, 72,92, 108,107, 120,53, 179,98, 157,132],
      [127,131, 132,105], [55,156, 201,156], [85,156, 85,185], [128,156, 128,201], [171,156, 171,185]
    ],
    milknado: [[68,72, 189,72, 78,127, 163,127, 104,190], [104,190, 113,158]],
    dotfiles: [[72,68, 132,128, 72,188], [143,176, 192,176], [163,80, 171,88, 163,96, 155,88, 163,80]]
  };

  function engrave(name, far) {
    const steps=far ? 72 : 112, pitch=steps+1, count=pitch*pitch;
    const spacing=256/steps, width=far ? 13 : 10.8;
    const distance=new Float32Array(count).fill(100);
    const height=new Float32Array(count), widthAt=new Float32Array(count);
    const grit=new Float32Array(count);
    // Work only inside each tool stroke's bounding rectangle.
    function stroke(ax,ay,bx,by,r) {
      const dx=bx-ax, dy=by-ay, length2=dx*dx+dy*dy, pad=r+17;
      const left=Math.max(0,Math.floor((Math.min(ax,bx)-pad)/spacing));
      const top=Math.max(0,Math.floor((Math.min(ay,by)-pad)/spacing));
      const right=Math.min(steps,(Math.max(ax,bx)+pad)/spacing);
      const bottom=Math.min(steps,(Math.max(ay,by)+pad)/spacing);
      for(let j=top;j<=bottom;j++) for(let i=left;i<=right;i++){
        const x=i*spacing-ax, y=j*spacing-ay, k=j*pitch+i;
        const t=Math.max(0,Math.min(1,(x*dx+y*dy)/length2));
        const d=Math.sqrt((x-t*dx)**2+(y-t*dy)**2)-r;
        if(d<distance[k]) {distance[k]=d; widthAt[k]=r;}
      }
    }
    for(const line of sigils[name]){
      const diamond=line.length===10 && line[0]===line[8] && line[1]===line[9];
      const radius=diamond ? width*.76 : width;
      const grow=x=>128+(x-128)*1.052;
      for(let n=2;n<line.length;n+=2) stroke(grow(line[n-2]),grow(line[n-1]),grow(line[n]),grow(line[n+1]),radius);
    }
    // Interrupt the orbit at the four compass marks.
    for(let q=0;q<4;q++){
      const a=q*Math.PI/2, dx=Math.cos(a), dy=Math.sin(a);
      stroke(128+101*dx,128+101*dy,128+121*dx,128+121*dy,4.3);
    }
    let seed=name.length*7919;
    function random() {
      seed=(Math.imul(seed,1664525)+1013904223)>>>0;
      return seed/4294967296;
    }
    for(let j=0;j<pitch;j++) for(let i=0;i<pitch;i++){
      const k=j*pitch+i, x=Math.abs(i*spacing-128), y=Math.abs(j*spacing-128);
      const r=far ? 3.2 : 2.55;
      const arc=Math.abs(Math.sqrt(x*x+y*y)-110)-r;
      if(arc<distance[k] && Math.min(x,y)>16){
        distance[k]=arc;
        widthAt[k]=r;
      }
      if(distance[k]>14)continue;
      // Small fixed chips, not screen-space noise. The V bottoms below the
      // ground; the chipped shoulder stays at the level of the stone.
      const grain=random(), chip=random()**8;
      const wear=widthAt[k]<5 ? .15 : .52;
      grit[k]=.62*grain+.38*chip;
      distance[k]+=wear*(1.1*(grain-.5)-1.65*chip);
      const t=Math.min(1,Math.max(0,-distance[k]/widthAt[k]));
      height[k]=-.412*widthAt[k]*t*(.97+.10*grain)-(distance[k]<1.5 ? .46*wear*chip : 0);
    }
    const vertices=[], indices=[], seen=new Int32Array(count).fill(-1);
    function vertex(k) {
      if(seen[k]!==-1) return seen[k];
      const i=k%pitch,j=Math.floor(k/pitch),index=vertices.length/8;
      const nx=(height[i?k-1:k]-height[i<steps?k+1:k])/(2*spacing);
      const ny=(height[j?k-pitch:k]-height[j<steps?k+pitch:k])/(2*spacing);
      vertices.push(2*i/steps-1,2*j/steps-1,height[k]/128, nx,ny,
        Math.min(15,distance[k]),widthAt[k]||3,grit[k]);
      seen[k]=index;
      return index;
    }
    for(let j=0;j<steps;j++) for(let i=0;i<steps;i++){
      const k=j*pitch+i;
      if(Math.min(distance[k],distance[k+1],distance[k+pitch],distance[k+pitch+1])>10)continue;
      const a=vertex(k),b=vertex(k+1),c=vertex(k+pitch),d=vertex(k+pitch+1);
      indices.push(a,c,b,b,c,d);
    }
    return [new Float32Array(vertices),new Uint16Array(indices)];
  }

  async function firelight(film) {
    const layer = document.createElement("canvas");
    layer.setAttribute("aria-hidden", "true");
    layer.className = "firelight";
    // A browser without WebGL still gets the light. Keep it on the same clock.
    const power = measureFire(film);
    // Diffuse the same flame samples over the stone without redrawing it.
    const warmth = power.map(([a,b,c]) => a+b+c);
    const n = warmth.length, low = Math.min(...warmth);
    const span = Math.max(.02, Math.max(...warmth)-low);
    bounce = warmth.map((v,i) => {
      const average = (warmth[(i+n-1)%n] + 2*v + warmth[(i+1)%n])/4;
      return (.82 + .17*(average-low)/span).toFixed(3);
    });
    try { if (sculpt) model(power, sculpt); } catch (error) {
      console.warn("Using rendered cheese:", error);
      useBaked();
    }
    const inlays = links.map(link => ({
      shot:link.querySelector(".rune"),
      light:link.classList.contains("left") ? 0 : link.classList.contains("right") ? 2 : 1
    }));
    function cast() {
      if (current < 0 || reduced.matches) return;
      const energy = power[current];
      const ambient = .12 * (energy[0] + energy[1] + energy[2]);
      for (const {shot,light} of inlays) {
        shot.style.setProperty("--heat", (.64 * energy[light] + ambient).toFixed(3));
      }
    }
    floor.classList.add("cast");
    renderLight = cast;
    cast();
    const gl = layer.getContext("webgl", {alpha:true, antialias:false, depth:true, powerPreference:"low-power"});
    if (!gl || !gl.getExtension("OES_standard_derivatives")) return;
    const program=pipeline(gl,`attribute vec3 position, cut;
attribute vec2 slope;
uniform vec3 seal;
uniform vec2 spin;
uniform vec4 camera;
uniform vec2 origin;
varying vec3 point, tool, normal;
varying vec2 local;
void main(){
  local=position.xy;
  point=vec3(seal.xy,0.)+position*seal.z;
  tool=cut;
  normal=vec3(slope,1.);
  mat2 yaw=mat2(spin.x,spin.y,-spin.y,spin.x);
  point.xy=yaw*point.xy;
  normal.xy=yaw*normal.xy;
  // At z=0 this is exactly the SVG floor camera. Depth also changes the
  // perspective divide, so a near lip can hide a recessed face.
  float c=camera.z, s=sqrt(1.-c*c);
  float forward=s*point.y+c*point.z;
  float w=1.-forward*camera.w/s;
  gl_Position=vec4(origin*w+camera.xy*vec2(point.x,s*point.z-c*point.y),-.45*forward,w);
}`,
      `#extension GL_OES_standard_derivatives : enable
precision highp float;
varying vec3 point, tool, normal;
varying vec2 local;
uniform vec3 energy;
uniform float focus, sweep;

float lamp(vec3 source,vec3 n) {
  vec3 delta=source-point;
  float d=dot(delta,delta);
  vec3 l=delta*inversesqrt(d);
  float facing=max(0.,dot(n,l));
  vec3 h=normalize(l+normalize(vec3(-point.x,3.45-point.y,1.26)));
  float spark=pow(max(0.,dot(h,n)),26.);
  return (facing+spark*.54)/(.35+d);
}

void main(){
  // Integrate the cut over the projected pixel. At the back, an
  // entire engraved rim may be less than one screen pixel tall.
  float dist=tool.x, halfWidth=tool.y, grit=tool.z;
  float ring=1.-smoothstep(4.6,8.,halfWidth);
  vec2 cell=abs(local)*128.;
  float arc=abs(length(cell)-110.)-halfWidth;
  dist=mix(dist,arc,ring*smoothstep(17.,24.,min(cell.x,cell.y)));
  float pixel=clamp(1.12*fwidth(dist),1.15,6.);
  float tiny=smoothstep(1.7,5.,pixel);
  float t=clamp(-dist/halfWidth,0.,1.);
  float lip=1.-smoothstep(.15,1.85+pixel,abs(dist-.05));
  lip*=3.3/(2.+pixel);
  float seam=smoothstep(.40-.22*tiny,1.+.1*tiny,t)*(1.-.50*ring);
  vec3 n=normalize(vec3(normal.xy*(2.54-.92*tiny),normal.z));
  vec3 reflected=vec3(lamp(vec3(-.49,-.05,.31),n),
                      lamp(vec3(0.,.08,.48),n),
                      lamp(vec3(.49,-.05,.33),n));
  float intensity=dot(energy,vec3(.33,.34,.33));
  float light=dot(reflected,energy);
  float warm=1.-exp(-1.23*light);
  float wear=.89+.29*grit;
  // The moving glint catches both shoulders of the hot incision.
  float streak=focus*exp(-8.*pow(abs(local.x-sweep+.12*local.y),2.));
  float shine=warm*(1.+focus*.44)+focus*.19+.69*streak;
  float heat=.26+.82*intensity+.71*focus;
  vec3 coal=vec3(.026,.017,.013);
  vec3 bronze=vec3(.54,.22,.06);
  vec3 flame=vec3(1.,.38,.045);
  vec3 gold=vec3(1.,.76,.355);
  // The bottom stays dark, even when a reflection runs along the rim.
  vec3 wall=coal+bronze*(.27+.41*heat)+gold*shine*1.31;
  wall*=wear*(1.-.79*seam);
  wall+=flame*heat*(.10+.37*ring);
  wall+=(gold*(.34+1.28*shine)+vec3(1.,.89,.64)*streak)*lip*wear;
  wall+=vec3(1.,.75,.32)*(.29+.19*shine)*(1.-.94*seam);
  wall*=mix(1.,.41+.16*focus,ring);
  wall+=focus*flame*(.19+seam*.52);
  wall+=focus*focus*vec3(1.,.89,.48)*(.50+.70*seam)*(1.-.77*ring);
  float bevel=1.-smoothstep(-1.38*pixel,2.85+1.24*pixel,dist);
  float shadow=1.-smoothstep(1.,7.,dist);
  float spill=1.-smoothstep(2.,10.,dist);
  vec3 color=mix(coal,wall,bevel);
  color+=flame*(heat*.097+.12*streak+.51*focus)*spill*(1.-.48*ring);
  float alpha=max(bevel,.87*shadow+.11*spill);
  color/=1.+max(0.,color.r-1.0)*.78;
  gl_FragColor=vec4(color*alpha,alpha);
}`);
    const uniform = name => gl.getUniformLocation(program,name);
    const camera=uniform("camera"),origin=uniform("origin"),seal=uniform("seal");
    const spin=uniform("spin");
    const energy=uniform("energy"),focus=uniform("focus"),sweep=uniform("sweep");
    const attributes=[["position",3,0],["slope",2,12],["cut",3,20]].map(([name,size,offset])=>{
      const index=gl.getAttribLocation(program,name);
      gl.enableVertexAttribArray(index);
      return {index,size,offset};
    });
    gl.enable(gl.DEPTH_TEST);
    const meshes=links.map(link=>{
      const [vertices,indices]=engrave(link.querySelector(".name").textContent.trim(),link.classList.contains("far"));
      const buffer=gl.createBuffer(),elements=gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
      gl.bufferData(gl.ARRAY_BUFFER,vertices,gl.STATIC_DRAW);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,elements);
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,indices,gl.STATIC_DRAW);
      return {buffer,elements,count:indices.length};
    });
    function renderMesh(i){
      const mesh=meshes[i];
      gl.bindBuffer(gl.ARRAY_BUFFER,mesh.buffer);
      for(const {index,size,offset} of attributes){
        gl.vertexAttribPointer(index,size,gl.FLOAT,false,32,offset);
      }
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,mesh.elements);
      gl.drawElements(gl.TRIANGLES,mesh.count,gl.UNSIGNED_SHORT,0);
    }
    if (gl.getError() !== gl.NO_ERROR || gl.isContextLost()) return;
    // Supersample only the five inlays, not the empty space between them.
    // A 3 x 2 sheet keeps the color and depth buffers small on phones.
    const sheet=gl.createFramebuffer(), ink=gl.createTexture(), depth=gl.createRenderbuffer();
    gl.bindTexture(gl.TEXTURE_2D,ink);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
    for(const axis of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,axis,gl.CLAMP_TO_EDGE);
    const resolve=pipeline(gl,`attribute vec2 corner;
uniform vec2 slot;
varying vec2 uv;
void main(){
  gl_Position=vec4(corner*2.-1.,0.,1.);
  uv=(slot+corner)/vec2(3.,2.);
}`,`precision highp float;
uniform sampler2D sheet;
uniform vec2 stepUV;
varying vec2 uv;
void main(){
  vec2 d=stepUV;
  vec2 e=vec2(d.x,-d.y);
  gl_FragColor=.25*(texture2D(sheet,uv-d)+texture2D(sheet,uv+d)
                    +texture2D(sheet,uv-e)+texture2D(sheet,uv+e));
}`);
    const slot=gl.getUniformLocation(resolve,"slot"),stepUV=gl.getUniformLocation(resolve,"stepUV");
    const corner=gl.getAttribLocation(resolve,"corner"),quad=gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER,quad);
    gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([0,0,1,0,0,1,1,1]),gl.STATIC_DRAW);
    gl.enableVertexAttribArray(corner);
    gl.useProgram(program);
    const limit=Math.floor(Math.min(gl.getParameter(gl.MAX_TEXTURE_SIZE),gl.getParameter(gl.MAX_RENDERBUFFER_SIZE))/3);
    let points=[], reachX, reachY, horizon, k, box, samples;
    const number = (el,name) => parseFloat(getComputedStyle(el).getPropertyValue(name));
    const radians = degrees => degrees * Math.PI / 180;
    function resize() {
      const w = number(layer,"width"), h = number(layer,"height");
      const scale = Math.min(devicePixelRatio, 3, 2880/w);
      layer.width = Math.round(w*scale);
      layer.height = Math.round(h*scale);
      gl.viewport(0,0,layer.width,layer.height);
      const R = number(floor.querySelector(".circuit"),"width") / 2;
      const theta = radians(number(floor,"--tilt"));
      k = Math.sin(theta) / number(floor,"--lens");
      const anchor = number(floor,"height") * number(floor,"--seat") / 100;
      const center = anchor - R * Math.cos(theta)/(1-k);
      points = links.map(link => {
        const angle = radians(number(link,"--angle")) * number(link,"--side");
        const size = number(link.querySelector(".rune"),"width") / (2*R);
        return [Math.sin(angle), Math.cos(angle), size];
      });
      // Project the center onto whole device pixels. Preserve its fractional
      // offset in the mesh pass, so nothing snaps when the wheel turns.
      reachX=R*layer.width/w;
      reachY=R*Math.cos(theta)*layer.height/h;
      horizon=layer.height*(1-(center-number(layer,"top"))/h);
      const radius=Math.max(...points.map(p=>p[2]));
      box=2*Math.ceil(1.22*radius*reachX/(1-k*(1+radius))+3);
      samples=Math.min(2*box,768,limit);
      const W=samples*3,H=samples*2;
      gl.bindFramebuffer(gl.FRAMEBUFFER,sheet);
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,W,H,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
      gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,ink,0);
      gl.bindRenderbuffer(gl.RENDERBUFFER,depth);
      gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT16,W,H);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,depth);
      if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error("No inlay buffer");
      gl.bindFramebuffer(gl.FRAMEBUFFER,null);
      gl.uniform4f(camera,2*reachX/box,2*R*layer.height/(h*box),Math.cos(theta),k);
      gl.useProgram(resolve);
      gl.uniform2f(stepUV,.355*samples/(box*W),.355*samples/(box*H));
      gl.useProgram(program);
      draw();
    }

    function draw() {
      // No film frame means no light to paint with, so show the artwork instead.
      const painting = current >= 0 && !gl.isContextLost();
      floor.classList.toggle("lit", painting);
      floor.classList.toggle("cast", !painting);
      if (!painting || reduced.matches) return;
      gl.bindFramebuffer(gl.FRAMEBUFFER,sheet);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.uniform3fv(energy,power[current]);
      const yaw=radians(degrees),c=Math.cos(yaw),s=Math.sin(yaw);
      gl.uniform2f(spin,c,s);
      points.forEach((point,i) => {
        const x=c*point[0]-s*point[1],y=s*point[0]+c*point[1];
        const left=Math.round(layer.width/2+reachX*x/(1-k*y))-box/2;
        const bottom=Math.round(horizon-reachY*y/(1-k*y))-box/2;
        const mesh=meshes[i];
        mesh.left=left; mesh.bottom=bottom;
        gl.viewport(i%3*samples,Math.floor(i/3)*samples,samples,samples);
        gl.uniform2f(origin,(layer.width-2*left)/box-1,2*(horizon-bottom)/box-1);
        gl.uniform3fv(seal, point);
        gl.uniform1f(sweep,glows[i].glint);
        gl.uniform1f(focus,glows[i].value);
        renderMesh(i);
      });
      gl.bindFramebuffer(gl.FRAMEBUFFER,null);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.disable(gl.DEPTH_TEST);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
      gl.useProgram(resolve);
      gl.bindBuffer(gl.ARRAY_BUFFER,quad);
      gl.vertexAttribPointer(corner,2,gl.FLOAT,false,0,0);
      meshes.forEach(({left,bottom},i)=>{
        gl.viewport(left,bottom,box,box);
        gl.uniform2f(slot,i%3,Math.floor(i/3));
        gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
      });
      gl.useProgram(program);
      gl.disable(gl.BLEND);
      gl.enable(gl.DEPTH_TEST);
    }

    function onResize() {
      try { resize(); } catch { fallback(); }
    }
    const observer = new ResizeObserver(onResize);
    function fallback() {
      renderLight = cast;
      observer.disconnect();
      window.removeEventListener("resize",onResize);

      floor.classList.remove("lit");
      layer.remove();
      floor.classList.add("cast");
      cast();
    }
    layer.addEventListener("webglcontextlost",fallback,{once:true});
    floor.append(layer);
    try {
      resize();
      if (!Number.isFinite(number(floor,"--tilt")) || points.some(p => !p.every(Number.isFinite)) || gl.getError() !== gl.NO_ERROR) return fallback();
      observer.observe(floor);
      window.addEventListener("resize",onResize);

      renderLight = draw;
      draw();
    } catch { fallback(); }
  }
})();
