import * as THREE from 'three';

/** 3D solids, and how to split each into faces, edges and corners for counting. */
export interface Solid {
  id: string; name: string; color: string; curved: boolean;
  faces: number; edges: number; corners: number;
  faceNote?: string; like: string; emoji: string; basic: boolean;
  make: () => THREE.BufferGeometry;
}

export const SOLIDS: Solid[] = [
  { id: 'cube', name: 'cube', color: '#ff6b6b', curved: false, faces: 6, edges: 12, corners: 8, like: 'a dice', emoji: '🎲', basic: true,
    make: () => new THREE.BoxGeometry(2, 2, 2) },
  { id: 'cuboid', name: 'cuboid', color: '#ff9f1c', curved: false, faces: 6, edges: 12, corners: 8, like: 'a box', emoji: '📦', basic: false,
    make: () => new THREE.BoxGeometry(3, 1.4, 1.7) },
  { id: 'sphere', name: 'sphere', color: '#4d96ff', curved: true, faces: 1, edges: 0, corners: 0, faceNote: '1 curved face', like: 'a ball', emoji: '⚽', basic: true,
    make: () => new THREE.SphereGeometry(1.4, 48, 32) },
  { id: 'cylinder', name: 'cylinder', color: '#2bc48a', curved: true, faces: 3, edges: 2, corners: 0, faceNote: '2 flat faces and 1 curved face', like: 'a tin can', emoji: '🥫', basic: true,
    make: () => new THREE.CylinderGeometry(1.1, 1.1, 2.4, 48) },
  { id: 'cone', name: 'cone', color: '#9b6bff', curved: true, faces: 2, edges: 1, corners: 1, faceNote: '1 flat face and 1 curved face', like: 'an ice-cream cone', emoji: '🍦', basic: true,
    make: () => new THREE.ConeGeometry(1.3, 2.6, 48) },
  { id: 'pyramid', name: 'pyramid', color: '#ffc93c', curved: false, faces: 5, edges: 8, corners: 5, like: 'the pyramids in Egypt', emoji: '🏜️', basic: false,
    make: () => new THREE.ConeGeometry(1.6, 2.2, 4).rotateY(Math.PI / 4) },
  { id: 'prism', name: 'triangular prism', color: '#17bfa9', curved: false, faces: 5, edges: 9, corners: 6, like: 'a tent', emoji: '⛺', basic: false,
    make: () => new THREE.CylinderGeometry(1.4, 1.4, 2.6, 3).rotateZ(Math.PI / 2) },
];

export type Kind = 'faces' | 'edges' | 'corners';

export interface Built {
  root: THREE.Group;
  body: THREE.Mesh;
  faces: THREE.Mesh[];
  edges: THREE.Object3D[];
  corners: THREE.Mesh[];
}

/** Rounded, with -0 folded into 0 (otherwise "-0.00" and "0.00" count as different points). */
const r2 = (x: number) => (Math.round(x * 100) / 100 + 0).toFixed(2);
const key = (v: THREE.Vector3) => `${r2(v.x)},${r2(v.y)},${r2(v.z)}`;

/** Split a flat-sided geometry into faces by grouping coplanar triangles. */
function flatFaces(geo: THREE.BufferGeometry): THREE.BufferGeometry[] {
  const g = geo.index ? geo.toNonIndexed() : geo.clone();
  const pos = g.getAttribute('position');
  const groups = new Map<string, number[]>();
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), n = new THREE.Vector3();
  for (let i = 0; i < pos.count; i += 3) {
    a.fromBufferAttribute(pos, i); b.fromBufferAttribute(pos, i + 1); c.fromBufferAttribute(pos, i + 2);
    n.subVectors(c, b).cross(new THREE.Vector3().subVectors(a, b));
    if (n.lengthSq() < 1e-8) continue; // degenerate triangle (e.g. at a cone's tip)
    n.normalize();
    const plane = `${r2(n.x)},${r2(n.y)},${r2(n.z)},${r2(n.dot(a))}`;
    const list = groups.get(plane) ?? [];
    for (let k = 0; k < 9; k++) list.push(pos.array[i * 3 + k] as number);
    groups.set(plane, list);
  }
  g.dispose();
  return [...groups.values()].map(arr => {
    const f = new THREE.BufferGeometry();
    f.setAttribute('position', new THREE.Float32BufferAttribute(arr, 3));
    f.computeVertexNormals();
    return f;
  });
}

/** Curved shapes: three.js already splits them into side/top/bottom groups. */
function groupFaces(geo: THREE.BufferGeometry): THREE.BufferGeometry[] {
  const groups = geo.groups.length ? geo.groups : [{ start: 0, count: geo.index ? geo.index.count : geo.getAttribute('position').count }];
  return groups.map(gr => {
    const f = new THREE.BufferGeometry();
    f.setAttribute('position', geo.getAttribute('position'));
    f.setAttribute('normal', geo.getAttribute('normal'));
    if (geo.index) f.setIndex(Array.from(geo.index.array.slice(gr.start, gr.start + gr.count)));
    return f;
  });
}

function rod(a: THREE.Vector3, b: THREE.Vector3, mat: THREE.Material) {
  const len = a.distanceTo(b);
  const m = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, len, 8), mat);
  m.position.copy(a).add(b).multiplyScalar(0.5);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
  return m;
}

export function build(s: Solid): Built {
  const root = new THREE.Group();
  const geo = s.make();
  const body = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({
    color: s.color, flatShading: !s.curved, roughness: 0.55, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1,
  }));
  body.userData.solid = s;
  root.add(body);

  const faceMat = new THREE.MeshStandardMaterial({ color: '#fff27a', emissive: '#ffd43b', emissiveIntensity: 0.6, side: THREE.DoubleSide });
  const faces = (s.curved ? groupFaces(geo) : flatFaces(geo)).map(fg => {
    const m = new THREE.Mesh(fg, faceMat);
    m.scale.setScalar(1.004);
    m.visible = false;
    root.add(m);
    return m;
  });

  const edgeMat = new THREE.MeshStandardMaterial({ color: '#23264a', emissive: '#4d96ff', emissiveIntensity: 0.8 });
  const edges: THREE.Object3D[] = [];
  const corners: THREE.Mesh[] = [];
  const cornerMat = new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#ff5fa2', emissiveIntensity: 0.9 });
  const ball = (p: THREE.Vector3) => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.13, 16, 12), cornerMat); m.position.copy(p); m.visible = false; root.add(m); corners.push(m); };

  if (!s.curved) {
    const eg = new THREE.EdgesGeometry(geo, 15);
    const p = eg.getAttribute('position');
    const seen = new Set<string>();
    for (let i = 0; i < p.count; i += 2) {
      const a = new THREE.Vector3().fromBufferAttribute(p, i), b = new THREE.Vector3().fromBufferAttribute(p, i + 1);
      const r = rod(a, b, edgeMat); r.visible = false; root.add(r); edges.push(r);
      for (const v of [a, b]) if (!seen.has(key(v))) { seen.add(key(v)); ball(v); }
    }
    eg.dispose();
  } else if (s.id === 'cylinder') {
    for (const y of [1.2, -1.2]) {
      const t = new THREE.Mesh(new THREE.TorusGeometry(1.1, 0.05, 8, 64), edgeMat);
      t.rotation.x = Math.PI / 2; t.position.y = y; t.visible = false; root.add(t); edges.push(t);
    }
  } else if (s.id === 'cone') {
    const t = new THREE.Mesh(new THREE.TorusGeometry(1.3, 0.05, 8, 64), edgeMat);
    t.rotation.x = Math.PI / 2; t.position.y = -1.3; t.visible = false; root.add(t); edges.push(t);
    ball(new THREE.Vector3(0, 1.3, 0));
  }
  return { root, body, faces, edges, corners };
}

