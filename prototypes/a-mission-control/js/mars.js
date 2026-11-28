/* Hero WebGL: starfield + procedural Mars (lazy-loaded, rich devices only) */
import * as THREE from '../../shared/vendor/three.module.min.js';

const NOISE = /* glsl */`
vec3 mod289(vec3 x){return x-floor(x*(1./289.))*289.;}
vec4 mod289(vec4 x){return x-floor(x*(1./289.))*289.;}
vec4 permute(vec4 x){return mod289(((x*34.)+1.)*x);}
vec4 taylorInvSqrt(vec4 r){return 1.79284291400159-.85373472095314*r;}
float snoise(vec3 v){
  const vec2 C=vec2(1./6.,1./3.);const vec4 D=vec4(0.,.5,1.,2.);
  vec3 i=floor(v+dot(v,C.yyy));vec3 x0=v-i+dot(i,C.xxx);
  vec3 g=step(x0.yzx,x0.xyz);vec3 l=1.-g;vec3 i1=min(g.xyz,l.zxy);vec3 i2=max(g.xyz,l.zxy);
  vec3 x1=x0-i1+C.xxx;vec3 x2=x0-i2+C.yyy;vec3 x3=x0-D.yyy;
  i=mod289(i);
  vec4 p=permute(permute(permute(i.z+vec4(0.,i1.z,i2.z,1.))+i.y+vec4(0.,i1.y,i2.y,1.))+i.x+vec4(0.,i1.x,i2.x,1.));
  float n_=.142857142857;vec3 ns=n_*D.wyz-D.xzx;
  vec4 j=p-49.*floor(p*ns.z*ns.z);vec4 x_=floor(j*ns.z);vec4 y_=floor(j-7.*x_);
  vec4 x=x_*ns.x+ns.yyyy;vec4 y=y_*ns.x+ns.yyyy;vec4 h=1.-abs(x)-abs(y);
  vec4 b0=vec4(x.xy,y.xy);vec4 b1=vec4(x.zw,y.zw);
  vec4 s0=floor(b0)*2.+1.;vec4 s1=floor(b1)*2.+1.;vec4 sh=-step(h,vec4(0.));
  vec4 a0=b0.xzyw+s0.xzyw*sh.xxyy;vec4 a1=b1.xzyw+s1.xzyw*sh.zzww;
  vec3 p0=vec3(a0.xy,h.x);vec3 p1=vec3(a0.zw,h.y);vec3 p2=vec3(a1.xy,h.z);vec3 p3=vec3(a1.zw,h.w);
  vec4 norm=taylorInvSqrt(vec4(dot(p0,p0),dot(p1,p1),dot(p2,p2),dot(p3,p3)));
  p0*=norm.x;p1*=norm.y;p2*=norm.z;p3*=norm.w;
  vec4 m=max(.6-vec4(dot(x0,x0),dot(x1,x1),dot(x2,x2),dot(x3,x3)),0.);m=m*m;
  return 42.*dot(m*m,vec4(dot(p0,x0),dot(p1,x1),dot(p2,x2),dot(p3,x3)));
}
float fbm(vec3 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*snoise(p);p*=2.03;a*=.5;}return s;}
`;

export function initMars(hero) {
  const canvas = hero.querySelector('.hero-canvas');
  const cssMars = hero.querySelector('.mars-css');
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'low-power' });
  } catch (e) { return; }
  renderer.setPixelRatio(window.MC.dprCap());
  renderer.setClearColor(0x000000, 0);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 200);
  camera.position.set(0, 0, 20);

  /* Stars */
  const N = 1400;
  const pos = new Float32Array(N * 3), seed = new Float32Array(N), size = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    pos[i * 3] = (Math.random() - 0.5) * 60;
    pos[i * 3 + 1] = (Math.random() - 0.5) * 36;
    pos[i * 3 + 2] = -10 - Math.random() * 30;
    seed[i] = Math.random() * 6.28;
    size[i] = Math.random() < 0.06 ? 2.6 : 0.8 + Math.random() * 1.2;
  }
  const sg = new THREE.BufferGeometry();
  sg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  sg.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1));
  sg.setAttribute('aSize', new THREE.BufferAttribute(size, 1));
  const starMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { uTime: { value: 0 }, uColor: { value: new THREE.Color(0xF6EBD9) }, uAlpha: { value: 1 }, uDpr: { value: renderer.getPixelRatio() } },
    vertexShader: `attribute float aSeed; attribute float aSize; uniform float uTime; uniform float uDpr; varying float vA;
      void main(){ vec4 mv=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*mv;
      gl_PointSize=aSize*uDpr*1.4; vA=.45+.55*sin(uTime*.8+aSeed*3.); }`,
    fragmentShader: `uniform vec3 uColor; uniform float uAlpha; varying float vA;
      void main(){ float d=length(gl_PointCoord-.5); float a=smoothstep(.5,.0,d); gl_FragColor=vec4(uColor,a*vA*uAlpha); }`
  });
  const stars = new THREE.Points(sg, starMat);
  scene.add(stars);

  /* Mars */
  const mars = new THREE.Group();
  scene.add(mars);
  const planetMat = new THREE.ShaderMaterial({
    uniforms: {
      uLight: { value: new THREE.Vector3(-0.75, 0.55, 0.55).normalize() },
      uTime: { value: 0 }
    },
    vertexShader: `varying vec3 vN; varying vec3 vP; varying vec3 vV;
      void main(){ vP=position; vN=normalize(normalMatrix*normal); vec4 mv=modelViewMatrix*vec4(position,1.); vV=normalize(-mv.xyz); gl_Position=projectionMatrix*mv; }`,
    fragmentShader: NOISE + `
      uniform vec3 uLight; varying vec3 vN; varying vec3 vP; varying vec3 vV;
      void main(){
        vec3 p=normalize(vP);
        float n=fbm(p*2.2);
        float d=fbm(p*6.+vec3(n*1.6));
        float ridge=1.-abs(snoise(p*3.5+vec3(4.)));
        ridge=pow(ridge,6.);
        vec3 deep=vec3(.23,.07,.03), rust=vec3(.59,.21,.10), orange=vec3(.82,.34,.16), dust=vec3(.91,.60,.44);
        float t=smoothstep(-.6,.7,n+d*.35);
        vec3 col=mix(deep,rust,smoothstep(0.,.45,t));
        col=mix(col,orange,smoothstep(.35,.75,t));
        col=mix(col,dust,smoothstep(.72,1.,t)*.7);
        col=mix(col,deep*.8,ridge*.55);
        float pole=smoothstep(.86,.97,abs(p.y));
        col=mix(col,vec3(.97,.90,.84),pole*.75);
        float diff=dot(normalize(vN),uLight);
        float lit=smoothstep(-.22,.55,diff);
        vec3 c=col*(.05+1.05*lit);
        float fres=pow(1.-max(dot(normalize(vN),vV),0.),2.6);
        c+=vec3(.95,.42,.2)*fres*.55*smoothstep(-.4,.4,diff);
        gl_FragColor=vec4(c,1.);
      }`
  });
  const planet = new THREE.Mesh(new THREE.SphereGeometry(1, 96, 96), planetMat);
  planet.rotation.z = 0.44;
  mars.add(planet);
  const atmo = new THREE.Mesh(new THREE.SphereGeometry(1.12, 64, 64), new THREE.ShaderMaterial({
    side: THREE.BackSide, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uLight: planetMat.uniforms.uLight },
    vertexShader: `varying vec3 vN; varying vec3 vV; void main(){ vN=normalize(normalMatrix*normal); vec4 mv=modelViewMatrix*vec4(position,1.); vV=normalize(-mv.xyz); gl_Position=projectionMatrix*mv; }`,
    fragmentShader: `uniform vec3 uLight; varying vec3 vN; varying vec3 vV;
      void main(){ float i=pow(smoothstep(0.,.45,-dot(vN,vV)),1.4);
        float l=smoothstep(-.4,.7,dot(normalize(vN.xy+1e-4),normalize(uLight.xy)));
        gl_FragColor=vec4(vec3(.95,.45,.22),i*(.12+.6*l)); }`
  }));
  mars.add(atmo);

  /* Place Mars exactly where the CSS fallback sits so the hand-off is seamless */
  function layout() {
    const w = hero.clientWidth, h = hero.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    const hr = hero.getBoundingClientRect();
    const mr = cssMars.getBoundingClientRect();
    const worldH = 2 * camera.position.z * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const k = worldH / h;
    const cx = mr.left - hr.left + mr.width / 2, cy = mr.top - hr.top + mr.height / 2;
    mars.position.set((cx - w / 2) * k, -(cy - h / 2) * k, 0);
    const r = (mr.width / 2) * k * 0.97;
    mars.scale.setScalar(r);
  }
  layout();
  let rt;
  window.addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(layout, 120); });

  function applyTheme() {
    const light = document.documentElement.dataset.theme === 'light';
    starMat.uniforms.uColor.value.set(light ? 0x23215A : 0xF6EBD9);
    starMat.uniforms.uAlpha.value = light ? 0.5 : 1;
  }
  applyTheme();
  window.addEventListener('mc:theme', applyTheme);

  /* Pointer parallax: tiny, guides the eye toward depth */
  const ptr = { x: 0, y: 0, tx: 0, ty: 0 };
  hero.addEventListener('pointermove', (e) => {
    const r = hero.getBoundingClientRect();
    ptr.tx = (e.clientX - r.left) / r.width - 0.5;
    ptr.ty = (e.clientY - r.top) / r.height - 0.5;
  });

  let running = false, raf = 0;
  const clock = new THREE.Clock();
  let t = 0;
  function frame() {
    if (!running) return;
    t += Math.min(clock.getDelta(), 0.05);
    planet.rotation.y = t * 0.035;
    starMat.uniforms.uTime.value = t;
    ptr.x += (ptr.tx - ptr.x) * 0.04; ptr.y += (ptr.ty - ptr.y) * 0.04;
    stars.position.x = -ptr.x * 0.8; stars.position.y = ptr.y * 0.5;
    renderer.render(scene, camera);
    raf = requestAnimationFrame(frame);
  }
  window.MC.visibilityGate(hero, (vis) => {
    if (vis && !running) { running = true; clock.getDelta(); frame(); }
    else if (!vis && running) { running = false; cancelAnimationFrame(raf); }
  });
  // first frame, then reveal over the CSS fallback
  renderer.render(scene, camera);
  requestAnimationFrame(() => hero.classList.add('gl-ready'));
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); running = false; hero.classList.remove('gl-ready'); });
}
