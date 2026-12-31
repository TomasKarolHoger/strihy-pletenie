var X=(r,t,i)=>Math.min(i,Math.max(t,r));var Te={};function Q(r){if(Te[r])return Te[r];let t=/^(rib|lat|mock)(\d{1,2})x(\d{1,2})$/.exec({rib11:"rib1x1",rib22:"rib2x2",mock:"mock2x1"}[r]||r),i;if(t){let k=t[1],f=X(+t[2],1,20),g=X(+t[3],1,20),b=2*Math.min(f,g)/(f+g),a=f+"\xD7"+g;i=k==="rib"?{l:"Patent "+a,n:"patent "+a,v:"patente "+a,ac:"patent "+a,beds:2,ks:f===1&&g===1?1.2:1+.25*b,kr:1,pos:1}:k==="lat"?{l:"Ru\u010Dne prehoden\xFD patent "+a,n:"ru\u010Dne prehoden\xFD patent "+a,v:"ru\u010Dne prehodenom patente "+a,ac:"ru\u010Dne prehoden\xFD patent "+a,beds:1,ks:1+.2*b,kr:1,pos:1}:{l:"Falo\u0161n\xFD patent "+a,n:"falo\u0161n\xFD patent "+a,v:"falo\u0161nom patente "+a,ac:"falo\u0161n\xFD patent "+a,beds:1,ks:(f+g)/(f+.3*g),kr:1,pos:f/(f+g)},Object.assign(i,{kind:k,a:f,b:g})}else i={half:{kind:"half",l:"Poloanglick\xFD patent",n:"poloanglick\xFD patent",v:"poloanglickom patente",ac:"poloanglick\xFD patent",beds:2,ks:1,kr:1.35,pos:1,a:1,b:1},full:{kind:"full",l:"Anglick\xFD patent",n:"anglick\xFD patent",v:"anglickom patente",ac:"anglick\xFD patent",beds:2,ks:.9,kr:1.75,pos:1,a:1,b:1},all:{kind:"all",l:"Pln\xFD patent",n:"pln\xFD patent",v:"plnom patente",ac:"pln\xFD patent",beds:2,ks:.9,kr:1,pos:2,a:1,b:1}}[r]||{kind:"st",l:"Hladk\xE1 pletenina",n:"hladk\xE1 pletenina",v:"hladkej pletenine",ac:"hladk\xFA pleteninu",beds:1,ks:1,kr:1,pos:1,a:1,b:0};return i.id=i.kind==="st"?"st":r,Te[r]=i}var Ae={dec:-1,bo:-1,hold:-1,wy:-1,red:-1,inc:1,co:1,ret:1,add:1,mark:0,note:0,pat:0};function ye(r){let t=[];for(let i of r)i.side==="RL"?t.push({...i,side:"R"},{...i,side:"L",r:i.r+1,late:!0}):i.side==="LR"?t.push({...i,side:"L"},{...i,side:"R",r:i.r+1,late:!0}):t.push(i);return t.map((i,k)=>[i,k]).sort((i,k)=>i[0].r-k[0].r||i[1]-k[1]).map(i=>i[0])}function oe(r){let t=r.x0,i=r.x1,k=new Map,f=[];for(let g of ye(r.ev))k.has(g.r)||k.set(g.r,[]),k.get(g.r).push(g);for(let[g,b]of k){let a=t,e=i;for(let d of b){if(d.how==="pat"){d.n0=i-t,t+=d.dl,i+=d.dr,d.n1=i-t;continue}if(d.how==="red"){t+=Math.floor(d.n/2),i-=Math.ceil(d.n/2);continue}if(d.how==="add"){t-=Math.floor(d.n/2),i+=Math.ceil(d.n/2);continue}let M=Ae[d.how]*(d.n||0);d.side!=="L"&&(i+=M),d.side!=="R"&&(t-=M)}f.push({rc:g,it:b,l:t,r:i,l0:a,r0:e,n:i-t})}return{rows:f,l:t,r:i,n:i-t}}var we=(r,t)=>{let i=r.x1-r.x0,k=r.x0,f=r.x1;for(let g of oe(r).rows)g.rc<=t&&(i=g.n,k=g.l,f=g.r);return{n:i,l:k,r:f}};var J={plies:4,twist:.62,fibres:84,coarse:1,loose:.1,crimp:.12,mix:.1,slub:.03,uneven:.35,shine:.12,gloss:14,core:1,halo:7,reach:.35,curl:1,veil:.34},Gt={Merino:J,Vlna:{...J,plies:2,twist:.42,fibres:74,coarse:1.5,loose:.42,crimp:.5,mix:.3,slub:.16,uneven:.6,shine:.05,gloss:8,halo:26,reach:.5,curl:1.6,veil:.5},Alpaka:{...J,plies:2,twist:.3,fibres:84,coarse:.9,loose:.24,crimp:.05,mix:.16,slub:.05,uneven:.5,shine:.3,gloss:9,halo:20,reach:1.05,curl:.45,veil:.5},Moh\u00E9r:{...J,plies:2,twist:.5,fibres:46,coarse:1,loose:.5,crimp:.2,mix:.2,slub:.12,uneven:.9,shine:.4,gloss:10,core:.56,halo:153,reach:1.7,curl:.9,veil:.69},Bavlna:{...J,plies:5,twist:.85,fibres:80,coarse:.9,loose:.03,crimp:0,mix:.06,slub:0,uneven:.22,shine:.1,gloss:20,halo:.25,reach:.2,veil:.25},Bambus:{...J,plies:3,twist:.4,fibres:100,coarse:.75,loose:.02,crimp:0,mix:.05,slub:0,uneven:.2,shine:.95,gloss:22,halo:0,reach:0},\u013Dan:{...J,plies:1,twist:.3,fibres:58,coarse:1.9,loose:.16,crimp:0,mix:.36,slub:.28,uneven:.55,shine:.3,gloss:12,core:.92,halo:2.2,reach:.5,curl:.15,veil:.5},Akryl:{...J,plies:3,twist:.45,fibres:78,coarse:1.25,loose:.16,crimp:.3,mix:.04,slub:0,uneven:.15,shine:.26,gloss:11,halo:16,reach:.24,curl:2.2,veil:.4},"Zmes s vlnou":{...J,plies:3,twist:.5,coarse:1.25,loose:.24,crimp:.3,mix:.17,slub:.06,uneven:.5,halo:16,reach:.4,curl:1.4,veil:.42},"Zmes s bavlnou":{...J,plies:4,twist:.7,coarse:1,loose:.07,crimp:.08,mix:.18,slub:.02,uneven:.3,halo:4,reach:.28}},He=r=>{let t=Gt[r.kind]??J;return r.ply>1?{...t,plies:Math.min(6,t.plies+r.ply-1),twist:t.twist*.55}:t},rt=(r,t)=>{if(!(r.m100>0))return .235;let i=Math.sqrt(4e5/r.m100*(r.ply||1)/(Math.PI*300));return Math.max(.14,Math.min(.27,.235*Math.pow(i*t/2.8,.75)))},Wt=(r,t,i=0)=>{let k=Math.imul(r,374761393)^Math.imul(t,668265263)^Math.imul(i+1,1274126177);return k=Math.imul(k^k>>>13,1274126177),((k^k>>>16)>>>0)/4294967296},re=Wt,at=(r,t)=>r.map(i=>t<1?t*Math.pow(i,1+.4*(1-t)):i+(1-i)*Math.min(1,(t-1)*.6)),it=r=>[1,3,5].map(t=>parseInt(r.slice(t,t+2),16)/255);var st=8,lt=4,ut=`
uint mixed(uint n) { n = (n ^ (n >> 13)) * 1274126177u; return n ^ (n >> 16); }
float rnd(ivec3 p) {
  uint n = uint(p.x) * 374761393u ^ uint(p.y) * 668265263u ^ uint(p.z) * 2147483647u;
  return float(mixed(mixed(n + 7u)) >> 8) / 16777216.0;
}
float soft(float x, int s) {
  float f = fract(x);
  int i = int(floor(x));
  return mix(rnd(ivec3(i, s, 5)), rnd(ivec3(i + 1, s, 5)), f * f * (3.0 - 2.0 * f));
}`,Kt=`#version 300 es
precision highp float;
layout(location=0) in vec2 corner;
layout(location=1) in vec4 p0;
layout(location=2) in vec4 p1;
layout(location=3) in vec4 p2;
layout(location=4) in vec4 p3;
layout(location=5) in vec4 more;
uniform vec4 view; /* left, top, pixels in one, - */
uniform vec2 size;
uniform float steps;
out vec4 at; /* across, along, height, shade */
out vec3 way;
out float fat;
out vec3 face;
flat out float ghost;
void main() {
  float t = corner.x / steps, t2 = t * t, t3 = t2 * t;
  vec3 a = p0.xyz, b = p1.xyz, c = p2.xyz, d = p3.xyz;
  vec3 m = 0.5 * (2.0 * b + (c - a) * t + (2.0 * a - 5.0 * b + 4.0 * c - d) * t2 + (3.0 * b - a - 3.0 * c + d) * t3);
  vec3 q = 0.5 * ((c - a) + 2.0 * (2.0 * a - 5.0 * b + 4.0 * c - d) * t + 3.0 * (3.0 * b - a - 3.0 * c + d) * t2);
  way = normalize(q + vec3(0.0, 1e-5, 0.0));
  /* the side of the thread to the eye, and the one across it */
  face = normalize(vec3(-way.z * way.xy, 1.0 - way.z * way.z) + vec3(0.0, 0.0, 1e-4));
  vec3 across = vec3(normalize(vec2(-way.y, way.x) + vec2(1e-5, 0.0)), 0.0);
  fat = more.z;
  float turn = corner.y * 1.5708;
  at = vec4(turn, p1.w + more.w * t, m.z, more.x);
  ghost = more.y;
  vec2 xy = m.xy + (across.xy * sin(turn) * 1.06 + face.xy * cos(turn)) * fat;
  vec2 px = (xy - view.xy) * view.z / size * 2.0 - 1.0;
  gl_Position = more.y == 1.0 ? vec4(9.0, 9.0, 9.0, 1.0) : vec4(px.x, -px.y, 0.0, 1.0);
}`,Xt=`#version 300 es
precision highp float;
precision highp int;
in vec4 at;
in vec3 way;
in float fat;
in vec3 face;
flat in float ghost;
uniform float plies, twist, fibres, loose, crimp, mixed_, slub, shine, gloss, deep, px;
out vec4 color;
${ut}
const float TAU = 6.2831853;
const vec3 L = vec3(-0.4, -0.56, 0.725);
const vec3 H = vec3(-0.215, -0.301, 0.929);
void main() {
  float s = at.y;
  float thick = 1.0 + slub * (sin(s * 1.7 + 1.0) * 0.5 + sin(s * 0.63 + 2.0) * 0.6 + sin(s * 4.1) * 0.25);
  float v = sin(at.x) * 1.06 / thick;
  float rp = plies < 1.5 ? 1.0 : 1.0 / (1.0 + 1.0 / sin(3.14159265 / max(2.0, plies))) + 0.05;
  float off = plies < 1.5 ? 0.0 : 1.0 - rp;
  float turn = s * twist * TAU;
  /* from far away single fibres are not seen */
  bool near = fat * px > 5.0;
  float best = -9.0, side = 0.0, up = 0.0;
  int ply = 0;
  for (int p = 0; p < 6; p++) {
    if (float(p) >= plies) break;
    float th = turn + float(p) * TAU / plies;
    /* the surface is not smooth, fibres wander in and out */
    float r = near ? rp * (1.0 + (0.05 + 0.32 * loose) * (soft(s * 7.0, p + 11) + 0.6 * soft(s * 19.0, p + 31) - 0.8)) : rp;
    float d = v - off * sin(th), q = r * r - d * d;
    if (q <= 0.0) continue;
    float u = off * cos(th) + sqrt(q);
    if (u > best) { best = u; side = d; up = sqrt(q); ply = p; }
  }
  if (best < -8.0) discard;
  float phi = atan(side, up);
  float light1 = 1.0, ends = 0.5, lean = phi;
  if (near) {
    /* single fibres, wound round their ply */
    /* as many as can still be told apart */
    float many = max(7.0, floor(min(fibres * 2.6 / plies, rp * fat * px * TAU / 2.7)));
    float wander = (0.05 + loose) * 1.5 * (soft(s * 2.3 + phi * 0.7, ply + 51) + 0.5 * soft(s * 6.1 - phi, ply + 61) - 0.75)
      + crimp * 0.22 * sin(s * 17.0 + phi * 3.0 + float(ply));
    float psi = (phi + turn * 0.8 + wander) / TAU * many;
    /* they are not equally thick */
    psi += 0.45 * sin(psi * 1.9 + float(ply)) + 0.25 * sin(psi * 0.73 + 1.0);
    float seen = smoothstep(0.7, 2.4, rp * fat * px * TAU / many * max(0.25, cos(phi)));
    int id = int(floor(psi));
    float f = fract(psi) - 0.5;
    /* a fibre comes up, runs a while on the surface and dives again */
    ends = soft(s * 1.4 + 37.0 * rnd(ivec3(id, ply, 3)), id * 7 + ply);
    float tone = (rnd(ivec3(id, ply, 1)) - 0.5) * (0.42 + 1.9 * mixed_) + (ends - 0.5) * 0.5;
    /* a second, coarser set seen also from far away */
    float broad = (soft(psi * 0.23, ply + 71) - 0.5) * (0.22 + 1.1 * mixed_);
    float crack = seen * smoothstep(0.28, 0.5, abs(f)) * (0.2 + 0.6 * ends * ends);
    lean = phi + f * 1.1 * seen;
    light1 = (1.0 + tone * seen + broad) * (1.0 - crack);
  }
  float u = best, far = max(length(vec2(u, v)), 1e-4);
  vec2 n2 = normalize(0.42 * vec2(u, v) / far + 0.58 * vec2(cos(lean), sin(lean)));
  vec3 T = normalize(way);
  vec3 N = normalize(face), B = vec3(normalize(vec2(-T.y, T.x) + vec2(1e-5, 0.0)), 0.0);
  vec3 A = N * n2.x + B * n2.y;
  float tl = dot(T, L), th2 = dot(T, H);
  float along = sqrt(max(0.0, 1.0 - tl * tl));
  float glint = pow(max(0.0, 1.0 - th2 * th2), gloss * 0.5);
  float lit = max(0.0, (dot(A, L) + 0.28) / 1.28);
  float open = clamp((far - 0.4) * 2.0, 0.0, 1.0);
  float light = (0.36 + 0.78 * lit * (0.62 + 0.38 * along)) * (0.55 + 0.45 * open);
  light *= light1 * at.w;
  float g = shine * pow(max(0.0, dot(A, H)), gloss) * (0.35 + 0.65 * glint) * open * (0.6 + 0.8 * ends);
  color = vec4(light * 0.5, g, 0.0, ghost > 1.5 ? 0.5 : 1.0);
  gl_FragDepth = clamp(0.5 - (at.z + u * thick * N.z * fat) / deep, 0.0, 1.0);
}`,pt=`#version 300 es
void main() { gl_Position = vec4(vec2(gl_VertexID == 1 ? 3 : -1, gl_VertexID == 2 ? 3 : -1), 0.0, 1.0); }`,Yt=`#version 300 es
precision highp float;
uniform sampler2D tex, depth;
uniform float unit, radius, scale, deep, gain, floorY, hole, far;
uniform vec3 base, back;
out vec4 color;
ivec2 top;
float high(ivec2 p) {
  return (0.5 - texelFetch(depth, clamp(p, ivec2(0), top), 0).r) * deep;
}
void main() {
  top = textureSize(tex, 0) - 1;
  ivec2 p = ivec2(gl_FragCoord.xy);
  vec4 c = texelFetch(tex, p, 0);
  if (c.a < 0.1) {
    /* a hole in the fabric shows its back, beside the fabric there is nothing */
    float shut = 0.0;
    for (int k = 0; k < 12; k++) {
      float a = float(k) * 0.5236;
      for (float q = 0.1; q < far; q += far / 4.5)
        if (texelFetch(tex, clamp(p + ivec2(vec2(cos(a), sin(a)) * q * unit), ivec2(0), top), 0).a > 0.1) { shut += 1.0; break; }
    }
    float a = gl_FragCoord.y > floorY ? step(11.5, shut) * hole : 0.0;
    color = vec4(back * a, a);
    return;
  }
  bool ghost = c.a < 0.75;
  float h = high(p), hid = 0.0, shut = 0.0;
  for (int k = 0; k < 12; k++) {
    float q = k < 6 ? 0.11 : 0.27, a = float(k % 6) * 1.047 + q;
    ivec2 o = p + ivec2(vec2(cos(a), sin(a)) * q * unit);
    /* on the section below only this one throws a shadow, it has its own already */
    if (!ghost || texelFetch(tex, clamp(o, ivec2(0), top), 0).a > 0.75) hid += clamp((high(o) - h) / radius, 0.0, 1.6);
  }
  for (int k = 0; k < 5; k++) {
    float q = 0.05 + 0.055 * float(k);
    ivec2 o = p + ivec2(vec2(-0.4, 0.56) * q * unit);
    if (ghost && texelFetch(tex, clamp(o, ivec2(0), top), 0).a < 0.75) continue;
    float up = high(o) - h - 0.725 * q * unit / scale - 0.14 * radius;
    shut = max(shut, clamp(up / (radius * 0.5), 0.0, 1.0));
  }
  float dark = exp(-hid * 0.15) * (1.0 - 0.32 * shut);
  if (ghost) { color = vec4(0.0, 0.0, 0.0, 0.6 * (1.0 - dark)); return; }
  float l = c.r * 2.0 * dark * gain, g = min(0.9, c.g * dark * (1.0 - 0.7 * shut));
  vec3 m = l < 1.0 ? l * pow(base, vec3(1.0 + 0.4 * (1.0 - l))) : base + (1.0 - base) * min(1.0, (l - 1.0) * 0.36);
  color = vec4(m + (1.0 - m) * g, 1.0);
}`,qt=`#version 300 es
precision highp float;
precision highp int;
layout(location=0) in vec2 corner;
layout(location=1) in vec4 stitch;
uniform vec4 view;
uniform vec2 size;
uniform float unit, radius, reach, curl, coarse, each, veil, halo, shine;
uniform int hairs;
out float lift, seen, lie;
${ut}
void main() {
  int n = gl_InstanceID % hairs, k = int(stitch.w);
  #define q(s) rnd(ivec3(k * 64 + n, s, 61))
  float side = q(1) < 0.5 ? -1.0 : 1.0, up = q(2);
  vec2 o = vec2(side * (0.14 + 0.2 * up) + (q(3) - 0.5) * 0.2, -up * each);
  float far = reach * (0.25 + 0.95 * q(4) * q(4) + 0.25 * q(5));
  float a = side * (0.5 + q(6) * 0.9) - 1.57 + (q(7) - 0.5) * 3.4;
  float bend = (q(8) - 0.5) * 2.6, wave = curl * (0.4 + q(9)) * 1.3, often = 3.0 + q(10) * 5.0, from = q(11) * 6.28;
  const float parts = 9.0;
  int to = int(corner.x);
  for (int e = 1; e <= to; e++) {
    a += bend / parts + wave / parts * sin(float(e) / parts * often + from) * 2.0;
    o += vec2(cos(a), sin(a)) * far / parts;
  }
  float px = view.z * unit, thick = 0.021 * coarse * (0.7 + 0.6 * q(14)) * mix(1.0, 0.45, corner.x / parts);
  float wide = max(0.6, thick * px * 0.5);
  lie = abs(sin(a + 0.95)) ;
  seen = veil * (0.45 + 0.75 * q(13)) * min(1.0, pow(thick * px / (2.0 * wide), 0.8)) * mix(1.0, 0.55, corner.x / parts);
  lie = 0.66 + 0.95 * lie + shine * 1.3 * lie * q(12);
  lift = stitch.z + radius * (1.0 + 1.4 * corner.x / parts);
  vec2 xy = ((stitch.xy + o * unit - view.xy) * view.z + vec2(-sin(a), cos(a)) * corner.y * wide) / size * 2.0 - 1.0;
  gl_Position = float(n) >= halo + q(15) - 0.5 && n > 0 ? vec4(9.0, 9.0, 9.0, 1.0) : vec4(xy.x, -xy.y, 0.0, 1.0);
}`,Jt=`#version 300 es
precision highp float;
in float lift, seen, lie;
uniform sampler2D depth;
uniform float deep;
uniform vec3 base;
out vec4 color;
void main() {
  if ((0.5 - texelFetch(depth, ivec2(gl_FragCoord.xy), 0).r) * deep > lift) discard;
  vec3 m = lie < 1.0 ? lie * pow(base, vec3(1.0 + 0.4 * (1.0 - lie))) : base + (1.0 - base) * min(1.0, (lie - 1.0) * 0.6);
  color = vec4(m * seen, seen);
}`,$t=`#version 300 es
precision highp float;
uniform sampler2D tex;
uniform int over;
uniform ivec2 skip;
out vec4 color;
void main() {
  ivec2 p = ivec2(gl_FragCoord.xy) * over + skip;
  vec4 c = vec4(0.0);
  for (int y = 0; y < over; y++) for (int x = 0; x < over; x++) c += texelFetch(tex, p + ivec2(x, y), 0);
  color = c / float(over * over);
}`,ve=2048,ht=9,ct=(r,t,i,k)=>{let f=[],g=r.length/t-k;for(let b=0;b<g;b+=i){let a=Math.min(i,g-b),e={at:b,n:a,l:1/0,r:-1/0,t:1/0,b:-1/0};for(let d=b;d<b+a+k;d++){let M=r[d*t],p=r[d*t+1];e.l=Math.min(e.l,M),e.r=Math.max(e.r,M),e.t=Math.min(e.t,p),e.b=Math.max(e.b,p)}f.push(e)}return f},Qt=/swiftshader|llvmpipe|softpipe|basic render/i,ue=null;function mt(){if(ue&&!ue.gl.isContextLost())return ue;ue=null;let r=new OffscreenCanvas(ve,ve),t=r.getContext("webgl2",{antialias:!1,depth:!1,alpha:!0,failIfMajorPerformanceCaveat:!0});if(!t)return null;let i=t.getExtension("WEBGL_debug_renderer_info"),k=String(t.getParameter(i?i.UNMASKED_RENDERER_WEBGL:t.RENDERER));if(Qt.test(k))return null;let f=(M,p)=>{let T=t.createProgram();for(let[L,F]of[[t.VERTEX_SHADER,M],[t.FRAGMENT_SHADER,p]]){let B=t.createShader(L);t.shaderSource(B,F),t.compileShader(B),t.attachShader(T,B)}if(t.linkProgram(T),!t.getProgramParameter(T,t.LINK_STATUS))throw new Error((t.getAttachedShaders(T)??[]).map(L=>t.getShaderInfoLog(L)).join(`
`)+t.getProgramInfoLog(T));let N=new Map;return{p:T,u:L=>(N.has(L)||N.set(L,t.getUniformLocation(T,L)),N.get(L))}},g=M=>{let p=t.createTexture();return t.bindTexture(t.TEXTURE_2D,p),t.texStorage2D(t.TEXTURE_2D,1,M,ve,ve),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_MIN_FILTER,t.NEAREST),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_MAG_FILTER,t.NEAREST),p},b=(M,p)=>{let T=t.createFramebuffer();return t.bindFramebuffer(t.FRAMEBUFFER,T),t.framebufferTexture2D(t.FRAMEBUFFER,t.COLOR_ATTACHMENT0,t.TEXTURE_2D,M,0),p&&t.framebufferTexture2D(t.FRAMEBUFFER,t.DEPTH_ATTACHMENT,t.TEXTURE_2D,p,0),T},a=g(t.RGBA8),e=g(t.DEPTH_COMPONENT24),d=g(t.RGBA8);return ue={gl:t,canvas:r,tube:f(Kt,Xt),light:f(pt,Yt),hair:f(qt,Jt),smaller:f(pt,$t),first:b(a,e),second:b(d),lit:a,depth:e,whole:d,strips:new Map}}var De=()=>!!mt(),Fe=()=>!ue||ue.gl.isContextLost(),Ne=(r,t,i)=>Math.max(t,Math.min(i,r));function dt(r,t,{x:i,y:k,s:f,w:g,h:b}){let a=mt();if(!a)return;let{gl:e}=a,{unit:d,radius:M,spin:p}=t,T=d*f,N=Ne(Math.ceil(24/T),2,3),L=Math.ceil((d*f*Math.max(.65,t.gap)*N+2)/N)*N,F=Math.floor((ve-2*L)/N),B=1.46*(1+.42*Ne((26-T)/18,0,1)),D=it(t.color),G=at(D,.5),H=d*24,I=T<14?2:T<40?4:10,V=Ne(Math.round(T*N/9),3,16),P=c=>{let S=e.createBuffer();return e.bindBuffer(e.ARRAY_BUFFER,S),e.bufferData(e.ARRAY_BUFFER,c,e.STATIC_DRAW),S},R=P(t.points),A=P(t.tufts),C={yarn:ct(t.points,st,96,3),hair:ct(t.tufts,lt,8,0)},h=(c,S=1)=>{let n=c*100+S,s=a.strips.get(n);s||(s=e.createBuffer(),e.bindBuffer(e.ARRAY_BUFFER,s),e.bufferData(e.ARRAY_BUFFER,new Float32Array(Array.from({length:S},(o,u)=>{let m=w=>2*(u+w)/S-1,x=Array.from({length:c+1},(w,z)=>[z,m(0),z,m(1)]).flat();return[0,m(0),...x,c,m(1)]}).flat()),e.STATIC_DRAW),a.strips.set(n,s)),e.bindBuffer(e.ARRAY_BUFFER,s),e.enableVertexAttribArray(0),e.vertexAttribPointer(0,2,e.FLOAT,!1,0,0),e.vertexAttribDivisor(0,0)};for(let c=0;c<b;c+=F)for(let S=0;S<g;S+=F){let n=Math.min(F,Math.ceil(g-S)),s=Math.min(F,Math.ceil(b-c)),o=n*N+2*L,u=s*N+2*L,m=f*N,x=i+S/f-L/m,w=k+c/f-L/m,z=(v,E)=>{let O=[];for(let Z of v){if(Z.b+E<w||Z.t-E>w+u/m||Z.r+E<x||Z.l-E>x+o/m)continue;let $=O[O.length-1];$&&$.at+$.n===Z.at?$.n+=Z.n:O.push({at:Z.at,n:Z.n})}return O},l=z(C.yarn,d*.6),y=p.halo?z(C.hair,d*(1.2+p.reach*1.3)):[];if(!l.length&&!y.length)continue;let j=v=>{e.uniform4f(v.u("view"),x,w,m,0),e.uniform2f(v.u("size"),o,u)};e.viewport(0,0,o,u),e.disable(e.BLEND),e.bindFramebuffer(e.FRAMEBUFFER,a.first),e.enable(e.DEPTH_TEST),e.depthMask(!0),e.depthFunc(e.LESS),e.clearColor(0,0,0,0),e.clearDepth(1),e.clear(e.COLOR_BUFFER_BIT|e.DEPTH_BUFFER_BIT),e.useProgram(a.tube.p),j(a.tube);for(let[v,E]of[["plies",p.plies],["twist",p.twist],["fibres",p.fibres/Math.sqrt(p.coarse)],["loose",p.loose],["crimp",p.crimp],["mixed_",p.mix],["slub",p.slub],["shine",p.shine],["gloss",p.gloss],["deep",H],["px",m]])e.uniform1f(a.tube.u(v),E);h(V,I),e.uniform1f(a.tube.u("steps"),V),e.bindBuffer(e.ARRAY_BUFFER,R);for(let v=1;v<=5;v++)e.enableVertexAttribArray(v),e.vertexAttribDivisor(v,1);for(let{at:v,n:E}of l){let O=st*4;for(let Z=0;Z<4;Z++)e.vertexAttribPointer(Z+1,4,e.FLOAT,!1,O,(v+Z)*O);e.vertexAttribPointer(5,4,e.FLOAT,!1,O,(v+1)*O+16),e.drawArraysInstanced(e.TRIANGLE_STRIP,0,I*(2*V+4),E)}for(let v=1;v<=5;v++)e.disableVertexAttribArray(v);if(e.disable(e.DEPTH_TEST),e.bindFramebuffer(e.FRAMEBUFFER,a.second),e.clear(e.COLOR_BUFFER_BIT),e.useProgram(a.light.p),e.activeTexture(e.TEXTURE1),e.bindTexture(e.TEXTURE_2D,a.depth),e.activeTexture(e.TEXTURE0),e.bindTexture(e.TEXTURE_2D,a.lit),e.uniform1i(a.light.u("tex"),0),e.uniform1i(a.light.u("depth"),1),e.uniform1f(a.light.u("unit"),d*m),e.uniform1f(a.light.u("radius"),M),e.uniform1f(a.light.u("scale"),m),e.uniform1f(a.light.u("deep"),H),e.uniform1f(a.light.u("gain"),B),e.uniform1f(a.light.u("floorY"),u-(t.floor-w)*m),e.uniform1f(a.light.u("far"),t.gap),e.uniform1f(a.light.u("hole"),p.core<.7?.5:.85),e.uniform3fv(a.light.u("base"),D),e.uniform3fv(a.light.u("back"),G),e.disableVertexAttribArray(0),e.drawArrays(e.TRIANGLES,0,3),y.length){let v=Math.ceil(p.halo);e.useProgram(a.hair.p),j(a.hair),e.enable(e.BLEND),e.blendFunc(e.ONE,e.ONE_MINUS_SRC_ALPHA);for(let[E,O]of[["unit",d],["radius",M],["reach",p.reach],["curl",p.curl],["coarse",p.coarse],["each",.75],["veil",p.veil],["halo",p.halo],["shine",p.shine],["deep",H]])e.uniform1f(a.hair.u(E),O);e.uniform1i(a.hair.u("hairs"),v),e.uniform1i(a.hair.u("depth"),1),e.uniform3fv(a.hair.u("base"),D),h(ht),e.bindBuffer(e.ARRAY_BUFFER,A),e.enableVertexAttribArray(1),e.vertexAttribDivisor(1,v);for(let{at:E,n:O}of y)e.vertexAttribPointer(1,4,e.FLOAT,!1,0,E*lt*4),e.drawArraysInstanced(e.TRIANGLE_STRIP,0,2*ht+4,O*v);e.disableVertexAttribArray(1),e.disable(e.BLEND)}(a.canvas.width<n||a.canvas.height<s)&&(a.canvas.width=Math.max(a.canvas.width,n),a.canvas.height=Math.max(a.canvas.height,s)),e.bindFramebuffer(e.FRAMEBUFFER,null),e.viewport(0,0,n,s),e.clear(e.COLOR_BUFFER_BIT),e.useProgram(a.smaller.p),e.bindTexture(e.TEXTURE_2D,a.whole),e.uniform1i(a.smaller.u("tex"),0),e.uniform1i(a.smaller.u("over"),N),e.uniform2i(a.smaller.u("skip"),L,L),e.disableVertexAttribArray(0),e.drawArrays(e.TRIANGLES,0,3),r.drawImage(a.canvas,0,a.canvas.height-s,n,s,S,c,n,s)}e.deleteBuffer(R),e.deleteBuffer(A)}var vt=3,eo=2;function to(r,t,i){let k=r.s,f=[],g=[],b=[],a=0,e=(B,D)=>({id:a++,from:B,at:[],x:[],start:D,end:"on",bare:[]}),d=(B,D,G)=>Array.from({length:Math.max(0,B)},()=>e(D,G)),M=k.x0,p=d(k.x1-k.x0,0,"on"),T=(B,D,G)=>{for(let H of B)H.end=D,H.into=G,H.at.length&&g.push(H)},N=k.kind==="hem"?[]:ye(k.ev),L=0,F=0;return t.forEach((B,D)=>{let G=Math.max(1,Math.round((B.y1-B.y0)/B.h));for(let H=0;H<G;H++,F++){let I=B.y0+H*B.h,V=I+.5*B.h*i[D];for(;L<N.length;L++){let P=N[L];if(P.how==="pat"){if(r.Y(P.r)>I+1e-6)break;T(p,"on"),M+=P.dl,p=d(p.length-P.dl+P.dr,F,"on");continue}if(r.Y(P.r)>V)break;let R=P.n||0;if(P.how==="red"||P.how==="add"){let A=p.length,C=P.how==="add"?R:-R;T(p,"on"),p=d(A+C,F,"on"),M-=C>0?Math.floor(R/2):-Math.floor(R/2),b.push([F,Math.sqrt(p.length/A)]);continue}for(let A of["L","R"]){if(P.side===(A==="L"?"R":"L"))continue;let C=A==="L";if(P.how==="dec")for(let h=0;h<R&&p.length>1;h++){let c=Math.min(vt,Math.floor((p.length-1)/2)),[S]=p.splice(C?c:p.length-1-c,1);T([S],"taken",p[C?Math.max(0,c-1):p.length-c]??p[0])}else if(P.how==="inc")for(let h=0;h<R;h++){let c=Math.min(eo,p.length);p.splice(C?c:p.length-c,0,e(F,"new"))}else if(P.how==="bo"||P.how==="hold"||P.how==="wy"){T(C?p.splice(0,R):p.splice(Math.max(0,p.length-R),R),P.how==="bo"?"chain":"loop");for(let h of C?p.slice(0,7):p.slice(-7))h.bare.push([F,C])}else if(P.how==="co"||P.how==="ret"){let h=d(R,F,P.how==="co"?"cast":"on");p=C?[...h,...p]:[...p,...h]}else continue;C&&(M+=["inc","co","ret"].includes(P.how)?-R:R)}}p.forEach((P,R)=>P.at.push(M+R)),f.push({patch:D,y:I,wales:[...p]})}}),T(p,"on"),{rows:f,wales:g,gathers:b}}var ft=(r,t)=>{let i=Math.floor(r),k=r-i,f=k*k*(3-2*k);return(re(i,t,51)*(1-f)+re(i+1,t,51)*f-.5)*2},kt=(r,t,i,k)=>r.filter((f,g)=>g!==t).map(f=>{if(i&&f.s.kind!=="hem"){let{l:a,r:e}=we(f.s,f.s.rc0),d=1/k(f.patches[0].id).s;return[a*d,e*d,f.y0]}let g=f.patches[i?0:f.patches.length-1],b=a=>a[i?0:a.length-1][0];return[b(g.L),b(g.R),i?f.y0:f.y1]}),oo=r=>{for(let t=0;t<2;t++)r=[r[0],...r.slice(1).flatMap(([i,k],f)=>{let[g,b]=r[f];return[[g+(i-g)*.25,b+(k-b)*.25],[g+(i-g)*.75,b+(k-b)*.75]]}),r[r.length-1]];return r};function bt(r,t,{yarn:i,gauge:k,sc:f,sy:g}){let b=r[t],a=b.s,e=Math.max(1,Math.round(f/g)),d=[],M=b.patches.map(n=>{let s=Q(n.id),o=k(n.id),u=(s.kind==="full"||s.kind==="half"?2:1)*e,m=s.kind==="st",x=s.kind==="all",w=Math.max(1,Math.round((n.y1-n.y0)*o.r/u));return d.push(1/u),{id:n.id,x0:r[0].s.x0,w:n.hem?(n.R[0][0]-n.L[0][0])/(a.x1-a.x0):1/o.s,h:(n.y1-n.y0)/w,sub:x?2:1,a:m||x?1:s.a,b:m?0:x?1:s.b,r:Math.round(rt(i,o.s)*100)/100,y0:n.y0,y1:n.y1}}),{rows:p,wales:T,gathers:N}=to(b,M,d),L=9,F=(b.s.x0+b.s.x1)/2;for(let n of T){n.x=[...n.at];let s=[];for(let o=1;o<n.at.length;o++)n.at[o]!==n.at[o-1]&&s.push([o,n.at[o]-n.at[o-1]]);s.forEach(([o,u],m)=>{let x=u>0==n.at[o]<F,w=x?s[m-1]:s[m+1],z=n.bare.filter(([j,v])=>v===u>0&&j<=o+n.from),l=x&&z.length?o+n.from-z[z.length-1][0]+1:L,y=Math.min(L,l,w?Math.abs(w[0]-o):L);for(let j=1;j<y;j++){let v=x?o-j:o+j-1;v>=0&&v<n.x.length&&(n.x[v]+=(x?u:-u)*(1-j/y))}})}let B=(n,s)=>n.x[Math.max(0,Math.min(n.x.length-1,s-n.from))];p.forEach((n,s)=>{let{wales:o}=n,u=o.length,m=Math.min(vt,Math.floor(u/2));for(let x of[!0,!1]){let w=v=>o[x?v:u-1-v],z=w(m-1);if(!z)continue;let l=z.x[s-z.from]-z.at[s-z.from],y=x?-1:1,j=.16*ft(s/7,x?1:2)+.07*ft(s/2.3,x?3:4);for(let v=0;v<Math.min(u>>1,m+4);v++){let E=w(v),O=s-E.from;v>=m&&(E.x[O]+=l*[.62,.36,.17,.06][v-m]),E.x[O]+=y*j*Math.pow(.72,v),v===0&&(E.x[O]-=y*.12)}}});let D=7;for(let[n,s]of N)for(let o=-D;o<D;o++){let u=p[n+o];if(!u?.wales.length)continue;let m=1-(o<0?-o-1:o)/D,x=1+((o<0?s:1/s)-1)*m*m,w=u.wales.length,z=u.wales[0].at[n+o-u.wales[0].from]+(w-1)/2;for(let l of u.wales){let y=n+o-l.from;l.x[y]=z+(l.x[y]-z)*x}}let G=(n,s,o)=>n.some(([u,m,x])=>Math.abs(x-o)<.05&&s>u-.02&&s<m+.02),H=kt(r,t,!0,k),I=kt(r,t,!1,k),V=b.patches[0],P=!!V.hem&&a.type!=="roll"&&["st","mock"].includes(Q(V.id).kind),R=P&&!!a.top,A=P&&!a.top,C=a.split?!a.split.hold:!["ret","retall","wyall","graft","gather","wedge","hold"].includes(a.end?.how??""),h=[],c=[];p.forEach((n,s)=>{let o=M[n.patch],u=n.wales.length,m=[],x=s===p.length-1,w=l=>l*o.w,z=null;n.wales.forEach((l,y)=>{let j=B(l,s),v=s===l.from+l.at.length-1,E=w(j+.5),O=v&&l.end==="taken"&&l.into?l.into:l,Z=O===l?5:1.3,$=!x&&p[s+1].patch===n.patch,ae=$?O===l&&v?j:B(O,s+1):j,_=x&&!R&&!G(H,E,b.y1),U=v&&l.end==="chain"||_&&C,W={x:E,lean:Math.max(-Z,Math.min(Z,ae-j))*o.w,bed:n.patch,k:l.at[s-l.from]-o.x0,m:l.id,v:s,tall:1,tied:U,back:v&&l.end==="taken",bottom:s===l.from&&(l.start==="cast"||!s&&!A&&!G(I,E,b.y0))};m[y]=W,U?(z??={a:E-o.w/2,b:0,y:n.y+o.h,v:s,bed:n.patch,cells:[]},z.b=E+o.w/2,z.cells.push(W)):z&&(c.push(z),z=null)}),z&&c.push(z),h.push({y:n.y,bed:n.patch,l:u?m[0].x-o.w*.41:0,r:u?m[u-1].x+o.w*.41:0,cells:m})});let S=[];for(c.sort((n,s)=>n.a-s.a);c.length;){let n=[c.shift()];for(;;){let l=n[n.length-1],y=M[l.bed],j=c.findIndex(v=>Math.abs(v.a-l.b)<.8*y.w&&Math.abs(v.v-l.v)<=4&&v.v!==l.v);if(j<0||n.length>1&&(l.v-n[n.length-2].v)*(c[j].v-l.v)<0)break;n.push(c.splice(j,1)[0])}let s=M[n[0].bed],o=n.length-1,u=n[o],m=l=>l.v<=2?b.y0:l.y-.6*s.h,x=[[n[0].a,o&&n[1].v>n[0].v?m(n[0]):n[0].y],...(o?n:[]).map(l=>[(l.a+l.b)/2,l.y]),[u.b,o&&n[o-1].v>u.v?m(u):u.y]],w=oo(x).map(([l,y])=>[l,y+.3*Math.min(s.h,.75*s.w)]),z=l=>{for(let y=1;y<w.length;y++)if(l<=w[y][0]||y===w.length-1){let[j,v]=[w[y-1],w[y]];return j[1]+(v[1]-j[1])*(l-j[0])/(v[0]-j[0]||1)}return w[0][1]};for(let l of n)for(let y of l.cells)y.tall=Math.max(.5,Math.min(2.4,(z(y.x)-l.y+s.h)/(1.5*s.h)));S.push({path:w,links:n.reduce((l,y)=>l+y.cells.length,0),bed:n[0].bed})}if(A||R){let n=h[A?0:h.length-1],s=M[n.bed],o=[1,2].map(u=>({...n,y:n.y+u*(A?-s.h:s.h),cells:n.cells.map(m=>({...m,v:m.v+1e3*u,lean:0}))}));A?h.unshift(...o.reverse()):h.push(...o)}return{beds:M,lines:h,chains:S,foldTop:R,foldBottom:A}}var Me=[[.455,.14,-1.4],[.45,.07,.3],[.42,-.05,1.25],[.345,-.3,1.35],[.24,-.62,.65],[.175,-.88,-.2],[.165,-1.15,-.75],[.3,-1.44,-1.2],[.5,-1.53,-1.35],[.7,-1.44,-1.2],[.835,-1.15,-.75],[.825,-.88,-.2],[.76,-.62,.65],[.655,-.3,1.35],[.58,-.05,1.25],[.55,.07,.3],[.545,.14,-1.4]],Ve=r=>{let t=Q(r.id).kind,i=r.b?t==="mock"?.42:r.a===1&&r.b===1?.55:.42:0,k=Array.from({length:r.a+r.b},(g,b)=>b<r.a?1+i*r.b/r.a:1-i),f=k.reduce((g,b)=>[...g,g[g.length-1]+b],[0]);return{mock:t==="mock",tuck:t==="full"||t==="half",wide:k,from:f}};function no({beds:r,lines:t,chains:i,foldTop:k,foldBottom:f},g,b,{yarn:a,color:e,sc:d,sy:M}){let p=He(a),T=r[0],N=Math.min(...r.map(h=>h.w/h.sub))*d,L=[],F=[],B=.5*T.w*d,D=f?-g.y0*M:k?-g.y1*M:0,G=f?1:k?-1:0,H=[],I=()=>{if(H.length>1){let h=0;H.forEach((c,S)=>{let n=H[S+1],s=n?Math.hypot(n[0]-c[0],n[1]-c[1],n[2]-c[2])/N:0,o=u=>L.push(c[0],c[1],c[2],h,c[3],u,c[4],s);h>400&&(h-=Math.floor(h*p.twist)/p.twist),S||o(1),o(n?c[5]:1),n||o(1),h+=s})}H=[]},V=(h,c,S,n,s,o)=>{if(G){let u=G*(c-D)+B;if(u>0){let m=u/B;c=D+G*(-B+(B+S)*Math.sin(m)),S=S*Math.cos(m)-B*(1-Math.cos(m))}}H.push([h,c,S,n,s,o])},P=(h,c,S,n)=>{let{cells:s}=h;if(!s.length)return;let o=c[h.bed],{mock:u,tuck:m,wide:x,from:w}=Ve(o),z=o.a+o.b,l=o.w/o.sub,y=l*d,j=o.r*y*p.core*(m?1.08:1),v=o.h*M,E=[],O=s.flatMap((_,U)=>{let W=U&&U<s.length-1?Math.max(.55,Math.min(1.2,(s[U+1].x-s[U-1].x)/2/o.w)):1;return(o.sub>1?Array.from({length:o.sub},(K,te)=>te):[(_.k%z+z)%z]).map((K,te)=>({c:_,x:_.x+(w[K]+x[K]/2-(o.sub>1?o.sub/2:K+.5))*l,w:x[K]*l*W,knit:K<o.a||u&&(!(U+te)||U===s.length-1)}))});O.forEach(({c:_,x:U,w:W,knit:q},K)=>{let te=q?1:-1,_e=1-.12*Math.exp(-K/o.sub/1.1)-.24*Math.exp((K-O.length+1)/o.sub/1.1),Ue=_.m*389+_.v*7+(q?0:3),je=(ie,se)=>(re(Ue,ie,71)-.5)*p.uneven*se,gt=je(1,.07)*y,xt=je(2,.13)*v,yt=1+je(3,.1),Se=o.b?q?.5*j:-1.1*j:0,Re=U*d,Pe=-h.y*M,fe=O[K-1],ge=(ie,se,Ee)=>{let xe=Math.max(0,Math.min(1,-se));E.push([Re+gt+(ie-.5)*yt*W*d+_.lean*d*xe*xe*(3-2*xe),Pe+xt+se*v*(se<0?_.tall:1),Se+Ee*te*j-(_.back?.5*j*xe:0),_e,j,n])};if((ie=>E.push([fe?(fe.x+fe.w/2+U-W/2)/2*d:Re-W/2*d,Pe-.02*v,ie,_e,j,n]))(fe&&fe.knit===q?Se-1.05*te*j:-.6*j),u&&!q)ge(.1,.02,1),ge(.5,.1,1.1),ge(.9,.02,1);else for(let[ie,se,Ee]of Me)ge(ie,se,Ee);n!==2&&F.push(Re,Pe,Se,Ue*13%2e5)});let Z=O[O.length-1],$=(_,U)=>[U,-h.y*M-_*v,-.9*j,.76,j,n];E.push($(.02,(Z.x+Z.w/2)*d)),S%2&&E.reverse();let ae=H[H.length-1];if(ae)if(Math.abs(ae[0]-E[0][0])>1.6*y)I();else{let _=S%2?1:-1;V(E[0][0]+_*.06*y,(ae[1]+E[0][1])/2,-.7*j,.8,j,n)}for(let[_,U,W,q,K,te]of E)V(_,U,W,q,K,te)},R=t.find(h=>h.cells.length),A=b?.lines.filter(h=>h.cells.length).pop();if(b&&A){let h=b.beds[A.bed],c=A.cells.filter(S=>!S.tied&&S.x>R.l-h.w&&S.x<R.r+h.w);P({...A,cells:c},b.beds,0,2),I()}let C=6;for(let h=0;h<t.length;h+=C)t.slice(h,h+C).forEach((c,S)=>P(c,r,h+S,0)),I();if(!f){let h=r[R.bed],c=h.r*(h.w/h.sub)*d*p.core,S=-R.y*M,n=Math.min(h.h*M,.75*h.w*d),s=h.a+h.b,o=null;for(let u of R.cells.filter(m=>m.bottom)){o&&u.x-o.x>1.5*h.w&&I();let m=h.w*d,x=u.x*d,w=h.sub===1&&(u.k%s+s)%s>=h.a,z=S-(w?.22:.04)*n,l=w?-1.2*c:0;V(x-.42*m,z+.16*n,l+.9*c,.9,c,0),V(x-.12*m,z-.08*n,l+1.5*c,.9,c,0),V(x+.14*m,z-.1*n,l+.3*c,.9,c,0),V(x+.3*m,z+.2*n,l-.9*c,.9,c,0),o=u}I()}for(let h of t){let c=r[h.bed],S=c.w*d,n=c.h*M,s=c.r*(c.w/c.sub)*d*p.core,o=x=>!!x?.tied,u=h.cells.filter((x,w,z)=>o(x)||o(z[w-1])||o(z[w+1]));if(!u.length)continue;let m=-h.y*M;for(let x of u)for(let w of c.sub>1?[-.5,-.25,0,.25,.5]:[-.5,0,.5])if(!(w<0?x===h.cells[0]:w&&x===h.cells[h.cells.length-1])){for(let[z,l,y]of Me)V(x.x*d+(w+(z-.5)*.8/c.sub)*S,m+l*n*(l<0?x.tall*.95:1),(.4*y-2.6)*s,.7,s,0);I()}}for(let{path:h,links:c,bed:S}of i){let n=r[S],s=n.r*(n.w/n.sub)*d*p.core,o=h.map(([l,y])=>[l*d,-y*M]),u=[0];for(let l=1;l<o.length;l++)u.push(u[l-1]+Math.hypot(o[l][0]-o[l-1][0],o[l][1]-o[l-1][1]));let m=u[u.length-1],x=m/(c+.6),w=Math.min(.95*n.w*d,1.25*n.h*M),z=l=>{let y=1;for(;y<o.length-1&&u[y]<l;)y++;let j=u[y]-u[y-1]||1,v=(o[y][0]-o[y-1][0])/j,E=(o[y][1]-o[y-1][1])/j,O=l-u[y-1];return[o[y-1][0]+v*O,o[y-1][1]+E*O,v,E]};for(let l=0;l<c;l++){let y=5e3+l*11+Math.round(o[0][0]),j=(re(y,1,72)-.5)*p.uneven*.12;Me.forEach(([v,E,O],Z)=>{let $=Z===0||Z===Me.length-1,[ae,_,U,W]=z((l-E+j)*x),q=(v-.5)*w*(1+j);V(ae-W*q,_+U*q,(1.7+O-($&&!l?1.6:0))*s,.95,s,0)}),I()}}return{points:new Float32Array(L),tufts:new Float32Array(F),unit:N,radius:T.r*(T.w/T.sub)*d*p.core,spin:p,color:e,gap:r.some(h=>Ve(h).mock)?1:.52,floor:A?-g.y0*M+(Ve(T).mock?.8*T.h*M:0):1e6}}var ro=9e6;function Ze(r,t,i){let{sc:k,sy:f,yarn:g}=i,b=r[t],a=bt(r,t,i),{beds:e,lines:d,foldTop:M,foldBottom:p}=a,T=(b.patches[0].L[0][0]+b.patches[0].R[0][0])/2,N=r.findIndex((o,u)=>{let m=o.patches[o.patches.length-1],x=w=>w[w.length-1][0];return u!==t&&Math.abs(o.y1-b.y0)<.05&&x(m.L)<T&&x(m.R)>T}),L=no(a,b,N<0?null:bt(r,N,i),i),F=He(g),B=Math.max(...e.map(o=>o.w))*k,D=Math.ceil(B*(1.4+F.reach*(F.halo?1:0)))+1,G=d.filter(o=>o.cells.length),H=Math.min(...G.map(o=>o.l))*k-D,I=-b.y1*f-D,V=Math.max(...G.map(o=>o.r))*k+D-H,P=-b.y0*f+D-I,R=Math.min(i.res,Math.sqrt(ro/(V*P))),A=new OffscreenCanvas(Math.ceil(V*R),Math.ceil(P*R)),C=A.getContext("2d"),h=R<2?2:1,c=h>1?new OffscreenCanvas(A.width*h,A.height*h):A,S=c.getContext("2d");dt(S,L,{x:H,y:I,s:R*h,w:c.width,h:c.height}),h>1&&(C.imageSmoothingQuality="high",C.drawImage(c,0,0,A.width,A.height)),C.globalCompositeOperation="source-atop";let n=o=>(-o*f-I)*R;if(M||p){let[o,u]=p?[b.y0,b.y1]:[b.y1,b.y0],m=C.createLinearGradient(0,n(o),0,n(u));m.addColorStop(0,"rgba(20,12,30,.22)"),m.addColorStop(.07,"rgba(20,12,30,.08)"),m.addColorStop(.22,"rgba(255,255,255,.07)"),m.addColorStop(.5,"rgba(255,255,255,.05)"),m.addColorStop(.86,"rgba(20,12,30,0)"),m.addColorStop(1,"rgba(20,12,30,.2)"),C.fillStyle=m,C.fillRect(0,0,A.width,A.height)}let s=Math.min(60,Math.round(V*P/5e3));for(let o=0;o<s;o++){let u=(30+re(o,3,7)*60)*R,m=re(o,1,7)*V*R,x=re(o,2,7)*P*R,w=C.createRadialGradient(m,x,0,m,x,u),z=o%2?"255,255,255":"20,12,30";w.addColorStop(0,`rgba(${z},0.022)`),w.addColorStop(1,`rgba(${z},0)`),C.fillStyle=w,C.fillRect(m-u,x-u,2*u,2*u)}return{picture:A,x:H/k,top:-I/f,w:A.width/R/k,h:A.height/R/f,grid:e.map(o=>({x0:o.b?o.x0*o.w:0,w:o.w,h:o.h,y0:o.y0,y1:o.y1,ribbed:!!o.b}))}}var Ie=0,ao=()=>new Promise(r=>setTimeout(r));async function io(r){let{parts:t,gauges:i,yarn:k,color:f}=JSON.parse(r.fabric),g=t.map(e=>{let d=new Map(e.rows);return{...e,Y:M=>d.get(M)}}),b={yarn:k,color:f,gauge:e=>i[e],...r.size},a=[];for(let e=0;e<g.length;e++){if(await ao(),r.id!==Ie||!De())return null;let d=Ze(g,e,b);if(Fe()&&De()&&(d=Ze(g,e,b)),Fe())return null;let{picture:M,...p}=d,T=await M.convertToBlob({type:"image/webp",quality:.93});a.push({...p,url:new FileReaderSync().readAsDataURL(T)})}return a}addEventListener("message",async({data:r})=>{Ie=r.id;let t=await io(r).catch(()=>null);r.id===Ie&&postMessage({id:r.id,woven:t})});
