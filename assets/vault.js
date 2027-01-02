/* A relief of the chamber. Paint once per size; only the reflected light
   changes during playback. No new image request or WebGL context. */
(() => {
  const wall = document.querySelector(".vault");
  const floor = wall.closest(".floor");
  const ctx = wall.getContext("2d", {willReadFrequently:true});
  if (!ctx) return;

  // Layer coarse fractures, smaller chips and grain into one repeating field.
  let seed = 113;
  const rand = () => (seed = Math.imul(seed,1664525) + 1013904223 >>> 0) / 4294967296;
  const rock = new Float32Array(512*512);
  const ix = (x,y) => ((y & 511) << 9) | (x & 511);
  for(let span = 64; span; span >>= 1) {
    const strength = Math.pow(span,.28);
    for(let j=0;j<512;j+=span) for(let i=0;i<512;i+=span) {
      rock[ix(i,j)] += (rand()-.5)*strength;
    }
    if(span===1) break;
    const k = span >> 1;
    for(let j=0;j<512;j+=span) for(let i=0;i<512;i+=span) {
      const a=rock[ix(i,j)], b=rock[ix(i+span,j)], c=rock[ix(i,j+span)], d=rock[ix(i+span,j+span)];
      rock[ix(i+k,j)] = (a+b)/2;
      rock[ix(i,j+k)] = (a+c)/2;
      rock[ix(i+k,j+k)] = (a+b+c+d)/4;
    }
  }

  function paint() {
    const styles=getComputedStyle(floor);
    const num=name=>parseFloat(styles.getPropertyValue(name));
    const tilt=num("--tilt")*Math.PI/180, lens=num("--lens");
    const c=Math.cos(tilt), s=Math.sin(tilt);
    const box=getComputedStyle(wall);
    const width=parseFloat(box.width), height=parseFloat(box.height);
    if(!width || !height) return;
    const scale=Math.min(devicePixelRatio, 2, 1800/width);
    const W=wall.width=Math.round(width*scale), H=wall.height=Math.round(height*scale);
    const R=parseFloat(getComputedStyle(floor.querySelector(".circuit")).width)*.5*W/width;
    // Same eye as the disc. Angle zero is the far wall. Positive h
    // lifts the stone perpendicular to the floor, not up the screen.
    function point(a,r,h) {
      const b=r*Math.cos(a), k=R/(1+(b*s-h*c)/lens);
      return [W/2+r*Math.sin(a)*k,H-(b*c+h*s)*k];
    }
    function gray(x) { return "rgb("+x+" 0 0)" }
    function face(points,light,top=light) {
      const grad=ctx.createLinearGradient(...points[0],...points.at(-1));
      grad.addColorStop(0,gray(light));
      grad.addColorStop(1,gray(top));
      ctx.fillStyle=grad;
      ctx.beginPath();
      for(const p of points) ctx.lineTo(...p);
      ctx.closePath();
      ctx.fill();
    }
    // Each riser has a narrow broken bevel above a vertical cut. Grade
    // the face in world space so the light wraps around the curve.
    function arc(r,h) {
      const path=[];
      for(let i=-78;i<=78;i++) path.push(point(.02*i,r,h));
      return path;
    }
    ctx.fillStyle=gray(8);
    ctx.fillRect(0,0,W,H);
    function course(r,h,outer,high) {
      const field=arc(r,h);
      ctx.fillStyle=gray(16);
      ctx.beginPath();
      for(const p of field) ctx.lineTo(...p);
      ctx.lineTo(W,0);ctx.lineTo(0,0);ctx.fill();
      for(let i=-36;i<36;i++) {
        const a=i*.044, b=a+.046;
        const k=(.91+.26*Math.cos(3*a)+.135*Math.sin(i*12.37))*(r>1.6?.84:1);
        function band(near,base,far,rise,lo,hi) {
          face([point(a,near,base),point(b,near,base),point(b,far,rise),point(a,far,rise)],lo*k,hi*k);
        }
        band(r,h,r,high-.009,8,51);
        band(r,high-.009,r+.008,high,102,55);
        band(r+.008,high,outer,high,48,11);
      }
      for(let i=-9;i<=9;i++){
        const a=i*.195+h*2;
        face([point(a,r,h),point(a+.005,r,h),point(a+.005,r,high),point(a,r,high)],4);
        face([point(a,r,high),point(a+.005,r,high),point(a+.005,outer,high),point(a,outer,high)],5);
      }
    }
    course(1.46,0,1.74,.064);
    course(1.74,.064,2.55,.131);

    // Each pier faces the center. A narrower rib recedes into each bay.
    function pier(a,rad,span,exposure) {
      const profile=[[-1,.48],[-1,.095],[-.76,.015],[-.70,0],[.70,0],[.76,.015],[1,.095],[1,.48]];
      const row=(h,offset,spread)=>profile.map(([u,v])=>point(a+span*u*spread,rad+v+offset,h));
      const lights=[.20,.66,1.57,.92,1.57,.66,.20];
      let lower=row(.131,-.079,1.17);
      function block(h,offset,spread,lo,hi) {
        const up=row(h,offset,spread);
        for(let i=0;i<lights.length;i++){
          const gain=lights[i]*exposure*(1-.087*Math.sign(a)*(i-3));
          const p=[lower[i],lower[i+1],up[i+1],up[i]];
          if((p[1][0]-p[0][0])*(p[3][1]-p[0][1])>(p[1][1]-p[0][1])*(p[3][0]-p[0][0])) continue;
          face(p,lo*gain,hi*gain);
        }
        lower=up;
      }
      block(.152,-.079,1.17,8,20);
      block(.16,-.072,1.15,45,18);
      block(.223,-.062,1.13,33,55);
      block(.232,-.052,1.1,94,37);
      block(.244,-.009,1.02,23,8);
      block(.27,0,1,17,42);
      block(.278,.003,.996,61,30);
      block(.288,.003,.996,10,28);
      block(.42,.004,.99,46,78);
      block(1.72,.04,.92,78,8);
      // Two narrow chiselled channels in the face.
      for(const u of [-.55,.52]) {
        const edge=(p,h)=>point(a+span*p*(h>.4?.924:.99),rad+(h>.4?.04:.004),h);
        face([edge(u,.30),edge(u+.037,.30),edge(u+.037,1.70),edge(u,1.70)],13*exposure,3);
        face([edge(u-.021,.30),edge(u,.30),edge(u,1.70),edge(u-.021,1.70)],91*exposure,5);
      }
    }
    for(const side of [-1,1]) {
      for(let i=0;i<3;i++) pier(side*(i+.5)*.424,2.52,.065,.51);
      for(let i=1;i<4;i++) pier(side*i*.424,2.14,.107,1.14-i*.07);
    }
    // Cut away the foreground exactly at the foot of the first step.
    ctx.globalCompositeOperation="destination-in";
    ctx.beginPath();ctx.moveTo(-W,0);
    for(const p of arc(1.46,0)) ctx.lineTo(...p);
    ctx.lineTo(2*W,0);ctx.fill();
    ctx.globalCompositeOperation="source-over";

    const mask=ctx.getImageData(0,0,W,H).data;
    const out=ctx.createImageData(W,H), rgba=out.data;
    const bg=styles.getPropertyValue("--cellar"), fire=styles.getPropertyValue("--flame");
    const dim=styles.getPropertyValue("--dim");
    const pale=styles.getPropertyValue("--gold-pale");
    const ramp=ctx.createLinearGradient(0,0,256,0);
    ramp.addColorStop(0,"color-mix(in srgb,"+bg+" 28%,black)");
    ramp.addColorStop(.07,bg);
    ramp.addColorStop(.128,"color-mix(in srgb,"+dim+" 12%,"+bg+")");
    ramp.addColorStop(.30,"color-mix(in srgb,"+fire+" 28%,"+bg+")");
    ramp.addColorStop(.59,"color-mix(in srgb,"+pale+" 30%,"+fire+")");
    ramp.addColorStop(1,pale);
    ctx.fillStyle=ramp;ctx.fillRect(0,0,256,1);
    const palette=ctx.getImageData(0,0,256,1).data;
    for(let y=0;y<H;y++) {
      const falloff=Math.min(1,Math.max(0,(y/H-.038)*2.18));
      for(let x=0;x<W;x++) {
        const i=(y*W+x)*4;
        const q=rock[ix(x,y)], grain=rock[ix(x+1,y-1)]-q;
        const chip=rock[ix(x+97,y+13)];
        const j=4*(Math.max(0,Math.min(W-1,x+Math.round(chip*.71)))+W*Math.max(0,Math.min(H-1,y+Math.round(q*.43))));
        const patches=rock[ix(x>>1,(y>>2)+18)];
        const light=mask[j]*falloff;
        const vein=rock[ix(x+(y>>4),y>>2)];
        const seam=1-Math.max(0,1-Math.abs(.64*vein+.24*chip+.08*q-.64)*8)*.6;
        const sheen=Math.max(0,grain+.25*q-.24);
        const energy=light*seam*(.98+.14*q+.16*grain+.09*patches+.045*chip+.05*vein+sheen*sheen*.51);
        const k=4*Math.max(0,Math.min(255,Math.round(energy)));
        rgba[i]=palette[k];rgba[i+1]=palette[k+1];rgba[i+2]=palette[k+2];rgba[i+3]=mask[j+3]*Math.min(1,(H-y)/(.18*R));
      }
    }
    ctx.putImageData(out,0,0);
  }
  new ResizeObserver(paint).observe(wall);
})();
