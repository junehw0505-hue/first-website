"use strict";

const viewer = document.querySelector("#viewer");
const mount = document.querySelector("#render");
const map = document.querySelector("#map");
const mapContext = map.getContext("2d");
const sceneName = document.querySelector("#scene-name");
const sceneIndex = document.querySelector("#scene-index");
const placeList = document.querySelector("#places");
const resetButton = document.querySelector("#reset");
const fullButton = document.querySelector("#fullscreen");
const error = document.querySelector("#error");
const position = { x: 0, z: 0 };
const rotation = { yaw: 0, pitch: 0 };
const startPlace = 2;
const eye = 1.68;
const moveKeys = new Set(["w", "a", "s", "d", "arrowup", "arrowdown", "arrowleft", "arrowright"]);
const held = new Set();
const buttons = [];
let activePlace = -1;
let renderer;
let camera;
let scene;
let world;
let previousTime = 0;
let onScreen = true;
let drag = null;

for (const [index, place] of site.places.entries()) {
  const button = document.createElement("button");
  button.className = "place";
  button.type = "button";
  button.setAttribute("aria-pressed", "false");
  const number = document.createElement("span");
  number.className = "place-number";
  number.textContent = String(index + 1).padStart(2, "0");
  const text = document.createElement("span");
  const title = document.createElement("span");
  title.className = "place-title";
  title.textContent = place.name;
  const subtitle = document.createElement("span");
  subtitle.className = "place-subtitle";
  subtitle.textContent = place.subtitle;
  const arrow = document.createElement("span");
  arrow.className = "place-arrow";
  arrow.setAttribute("aria-hidden", "true");
  arrow.textContent = "↗";
  text.append(title, subtitle);
  button.append(number, text, arrow);
  button.addEventListener("click", () => jumpTo(index));
  placeList.append(button);
  buttons.push(button);
}

resetButton.addEventListener("click", () => jumpTo(startPlace));
fullButton.hidden = !document.fullscreenEnabled;
fullButton.addEventListener("click", async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await viewer.requestFullscreen();
  } catch {
    error.textContent = "브라우저에서 전체 화면을 열 수 없습니다.";
    error.hidden = false;
  }
});
document.addEventListener("fullscreenchange", () => {
  const label = document.fullscreenElement ? "전체 화면 닫기" : "전체 화면";
  fullButton.setAttribute("aria-label", label);
  fullButton.title = label;
  if (renderer) resize();
});

function setPlace(index) {
  if (index === activePlace) return;
  activePlace = index;
  buttons.forEach((button, current) => button.setAttribute("aria-pressed", String(current === index)));
  sceneName.textContent = site.places[index].name;
  sceneIndex.textContent = `${String(index + 1).padStart(2, "0")} / ${String(site.places.length).padStart(2, "0")}`;
}

function jumpTo(index) {
  const spot = site.places[index];
  const [x, z] = spot.eye;
  const [lookX, lookZ, lookY] = spot.target;
  position.x = x;
  position.z = z;
  rotation.yaw = Math.atan2(x - lookX, z - lookZ);
  rotation.pitch = Math.atan2(lookY - eye, Math.hypot(lookX - x, lookZ - z));
  held.clear();
  setPlace(index);
  drawMap();
  if (renderer) render();
}

function drawMap() {
  const ctx = mapContext;
  const scale = 14.1;
  const px = (x) => 229 + x * scale;
  const py = (z) => 131 + z * scale;
  const rect = ([x1, x2, z1, z2], fill, stroke, thickness = 1.2) => {
    const bounds = [px(x1), py(z1), px(x2) - px(x1), py(z2) - py(z1)];
    ctx.fillStyle = fill;
    ctx.fillRect(...bounds);
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = thickness;
      ctx.strokeRect(...bounds);
    }
  };
  const line = (x1, z1, x2, z2, color, thickness = 2) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = thickness;
    ctx.beginPath();
    ctx.moveTo(px(x1), py(z1));
    ctx.lineTo(px(x2), py(z2));
    ctx.stroke();
  };
  ctx.fillStyle = "#eeeee6";
  ctx.fillRect(0, 0, map.width, map.height);
  ctx.fillStyle = "#d6e5e3";
  ctx.fillRect(0, 0, map.width, 58);
  ctx.fillStyle = "#57776d";
  ctx.font = "600 15px -apple-system, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("바다", 254, 27);
  ctx.strokeStyle = "#afc9c3";
  ctx.beginPath();
  for (let x = 24; x < 488; x += 21) {
    ctx.moveTo(x, 44);
    ctx.quadraticCurveTo(x + 4, 40, x + 9, 44);
  }
  ctx.stroke();

  rect(site.deck, "#e4dfd0", "#a9a796", 1.5);
  for (let x = -9; x < 13; x += 1) line(x, -7, x, 12, "#d7d2c2", 0.65);
  for (let z = -6; z < 12; z += 1) line(-10, z, 13, z, "#d7d2c2", 0.65);

  rect(site.pool, "#8fb8b1", "#749c95", 2);
  for (let z = -4.9; z < 2.8; z += 0.65) line(6.3, z, 11.4, z, "#a4c6bd", 0.9);
  rect(site.house, "#f3eddd");
  const [left, right, back, front] = site.house;
  line(left, back, left, front, "#596658", 4);
  line(right, back, right, front, "#88a398", 3);
  line(left, back, site.terraceDoor[0], back, "#88a398", 3);
  line(site.terraceDoor[1], back, right, back, "#88a398", 3);
  line(left, front, site.entry[0], front, "#596658", 4);
  line(site.entry[1], front, right, front, "#596658", 4);
  rect([-7.59,-3,7,7.8], "#c5af8e", "#9e8b6c");
  rect([-6.44,-3.65,4.85,5.9], "#d5c6a8", "#a89879");
  rect([-7.25,-2.15,0,3.55], "#eae1ce");
  rect([-7.02,-4.02,2.20,3.29], "#c4baa0", "#a79e86");
  rect([-6.55,-4.55,1.01,1.82], "#ded0b4", "#a89879");
  rect([2.14,3.38,3.95,5.97], "#d5c6a8", "#a89879");
  rect([6.55,7.45,3.58,5.53], "#f1ebd9", "#a79e86");
  rect([8.03,8.93,3.58,5.53], "#f1ebd9", "#a79e86");

  for (const [x,z] of [[-6.45,-4.24],[10.75,8.65],[-4.62,10.29]]) {
    ctx.fillStyle = "#a1ad8d";
    ctx.beginPath();
    ctx.arc(px(x), py(z), 11, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const [index, place] of site.places.entries()) {
    const [x,z] = place.eye;
    if (index === activePlace && Math.hypot(x - position.x, z - position.z) < 0.3) continue;
    ctx.fillStyle = "#fbfaf3";
    ctx.strokeStyle = "#9da99b";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(px(x), py(z), 9.1, 0, 2 * Math.PI);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#395948";
    ctx.font = "600 11px ui-monospace, monospace";
    ctx.textAlign = "center";
    ctx.fillText(index + 1, px(x), py(z) + 3.5);
  }

  ctx.save();
  ctx.translate(px(position.x), py(position.z));
  ctx.rotate(-rotation.yaw);
  ctx.fillStyle = "#356e5561";
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(-13, -23);
  ctx.arc(0, 0, 26.4, -2.08, -1.06);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#315f49";
  ctx.strokeStyle = "#fffdf4";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, 6.8, 0, 2 * Math.PI);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function resize() {
  renderer.setSize(mount.clientWidth, mount.clientHeight, false);
  camera.aspect = mount.clientWidth / Math.max(1, mount.clientHeight);
  camera.updateProjectionMatrix();
  render();
}

function render() {
  camera.position.set(position.x, eye, position.z);
  camera.rotation.set(rotation.pitch, rotation.yaw, 0, "YXZ");
  renderer.render(scene, camera);
}

function canStand(x, z) {
  const [left, right, back, front] = site.deck;
  const radius = 0.20;
  if (x < left + radius || x > right - radius || z < back + radius || z > front - radius) return false;
  return world.colliders.every(([x1, x2, z1, z2]) =>
    x <= x1 - radius || x >= x2 + radius || z <= z1 - radius || z >= z2 + radius);
}

function locationFor(x, z) {
  const [left, right, back, front] = site.house;
  if (z >= front && x >= -3.1 && x <= 1.8) return 0;
  if (x > left && x < right && z > back && z < front) return 1;
  if (x >= 5.25 && z < 3.55) return 3;
  return 2;
}

function updateMotion(delta) {
  const ahead = Number(held.has("w") || held.has("arrowup")) - Number(held.has("s") || held.has("arrowdown"));
  const side = Number(held.has("d")) - Number(held.has("a"));
  const turn = Number(held.has("arrowleft")) - Number(held.has("arrowright"));
  rotation.yaw += turn * delta * 1.75;
  if (ahead || side) {
    const speed = 3.1 * delta / Math.hypot(ahead, side);
    const dx = (side * Math.cos(rotation.yaw) - ahead * Math.sin(rotation.yaw)) * speed;
    const dz = (-side * Math.sin(rotation.yaw) - ahead * Math.cos(rotation.yaw)) * speed;
    if (canStand(position.x + dx, position.z)) position.x += dx;
    if (canStand(position.x, position.z + dz)) position.z += dz;
    setPlace(locationFor(position.x, position.z));
  }
  if (ahead || side || turn) drawMap();
}

function animate(time) {
  const delta = Math.min((time - previousTime) / 1000, 0.045);
  previousTime = time;
  if (onScreen && !document.hidden) {
    updateMotion(delta);
    for (const material of world.water) material.uniforms.time.value = time / 1000;
    render();
  }
  requestAnimationFrame(animate);
}

viewer.addEventListener("keydown", (event) => {
  const key = event.key.toLowerCase();
  if (event.target !== viewer || event.metaKey || event.ctrlKey || event.altKey || !moveKeys.has(key)) return;
  event.preventDefault();
  held.add(key);
});
window.addEventListener("keyup", (event) => held.delete(event.key.toLowerCase()));
window.addEventListener("blur", () => held.clear());
viewer.addEventListener("focusout", () => held.clear());
for (const button of viewer.querySelectorAll("[data-move]")) {
  const direction = button.dataset.move;
  button.addEventListener("pointerdown", (event) => {
    event.preventDefault();
    button.setPointerCapture(event.pointerId);
    held.add(direction);
  });
  button.addEventListener("lostpointercapture", () => held.delete(direction));
  button.addEventListener("keydown", (event) => {
    if (event.key !== " " && event.key !== "Enter") return;
    event.preventDefault();
    held.add(direction);
  });
  button.addEventListener("keyup", () => held.delete(direction));
}

jumpTo(startPlace);
try {
  renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.7));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.91;
  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(57, 1, 0.055, 920);
  world = makeWorld(scene, renderer);
  mount.append(renderer.domElement);
  new ResizeObserver(resize).observe(mount);
  new IntersectionObserver(([entry]) => { onScreen = entry.isIntersecting; }).observe(viewer);
  const view = renderer.domElement;
  view.addEventListener("pointerdown", (event) => {
    if (drag || event.button !== 0) return;
    viewer.focus({ preventScroll: true });
    drag = { pointer: event.pointerId, x: event.clientX, y: event.clientY };
    view.setPointerCapture(event.pointerId);
  });
  view.addEventListener("pointermove", (event) => {
    if (drag?.pointer !== event.pointerId) return;
    rotation.yaw -= (event.clientX - drag.x) * .005;
    rotation.pitch = Math.max(-1.37, Math.min(1.37, rotation.pitch - (event.clientY - drag.y) * .005));
    drag.x = event.clientX;
    drag.y = event.clientY;
    drawMap();
  });
  view.addEventListener("lostpointercapture", () => { drag = null; });
  view.addEventListener("webglcontextlost", () => {
    error.textContent = "3D 연결이 끊겼습니다. 브라우저에서 페이지를 새로 열어주세요.";
    error.hidden = false;
  });
  resize();
  requestAnimationFrame(animate);
} catch (problem) {
  renderer = undefined;
  error.textContent = "3D 화면을 시작할 수 없습니다. WebGL을 지원하는 브라우저에서 열어주세요.";
  error.hidden = false;
  console.error(problem);
}
