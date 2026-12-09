const $ = id => document.getElementById(id);
const fileInput = $('file'), drop = $('drop'), stage = $('stage'), canvas = $('canvas'),
      marker = $('marker'), swatch = $('swatch'), nameEl = $('name'), hexEl = $('hex'),
      rgbEl = $('rgb'), pinsEl = $('pins'), statusEl = $('status');
const ctx = canvas.getContext('2d', { willReadFrequently: true });

const point = { x: 0, y: 0 };   // sampling point in image pixels
let current = null;              //rgb, hex, name
const pinned = [];

const say = text => { statusEl.textContent = text; };

//loading an image
async function showImage(blob) {
  try {
    const bmp = await createImageBitmap(blob);
    canvas.width = bmp.width;
    canvas.height = bmp.height;
    ctx.drawImage(bmp, 0, 0);
    stage.hidden = false;
    setPoint(Math.floor(bmp.width / 2), Math.floor(bmp.height / 2));
    say('Image loaded. Move the mouse or use the arrow keys to read a colour.');
  } catch {
    say('Sorry, that file could not be read as an image.');
  }
}


//reading the colour at a point
function setPoint(x, y) {
  point.x = Math.min(canvas.width - 1, Math.max(0, x));
  point.y = Math.min(canvas.height - 1, Math.max(0, y));
  marker.hidden = false;
  marker.style.left = ((point.x + 0.5) / canvas.width * 100) + '%';
  marker.style.top = ((point.y + 0.5) / canvas.height * 100) + '%';

  const [r, g, b] = ctx.getImageData(point.x, point.y, 1, 1).data;
  const rgb = [r, g, b];
  current = { rgb, hex: toHex(rgb), name: nearestName(rgb) };
  swatch.style.background = current.hex;
  nameEl.textContent = current.name;
  hexEl.textContent = current.hex;
  rgbEl.textContent = `rgb(${r}, ${g}, ${b})`;
}

function pixelFromEvent(e) {
  const box = canvas.getBoundingClientRect();
  return [
    Math.floor((e.clientX - box.left) * canvas.width / box.width),
    Math.floor((e.clientY - box.top) * canvas.height / box.height)
  ];
}

canvas.addEventListener('pointermove', e => setPoint(...pixelFromEvent(e)));
canvas.addEventListener('click', e => { setPoint(...pixelFromEvent(e)); pin(); });
canvas.addEventListener('keydown', e => {
  const step = e.shiftKey ? 10 : 1;
  const moves = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] };
  if (moves[e.key]) {
    e.preventDefault();
    setPoint(point.x + moves[e.key][0], point.y + moves[e.key][1]);
    say(`${current.name}, ${current.hex}`);     //announce for screen readers
  } else if (e.key === 'Enter') {
    e.preventDefault();
    pin();
  }
});

//copy and pin
async function copyText(text) {
  try { await navigator.clipboard.writeText(text); say(`${text} copied.`); }
  catch { say('The browser blocked copying.'); }
}

function makeButton(label, aria, onClick) {
  const b = document.createElement('button');
  b.className = 'btn small';
  b.textContent = label;
  b.setAttribute('aria-label', aria);
  b.addEventListener('click', onClick);
  return b;
}

function renderPins() {
  pinsEl.replaceChildren(...pinned.map((p, i) => {
    const li = document.createElement('li');
    li.className = 'pin';
    li.innerHTML = `<span class="chip" style="background:${p.hex}"></span>
      <span class="pintext"><strong>${p.name}</strong><br>${p.hex}</span>`;
    li.append(
      makeButton('Copy', `Copy ${p.hex}`, () => copyText(p.hex)),
      makeButton('Remove', `Remove ${p.hex}`, () => { pinned.splice(i, 1); renderPins(); say(`Removed ${p.hex}.`); })
    );
    return li;
  }));
}

function pin() {
  if (!current) return;
  if (pinned.some(p => p.hex === current.hex)) { say(`${current.hex} is already pinned.`); return; }
  if (pinned.length >= 8) { say('You can pin up to 8 colours. Remove one first.'); return; }
  pinned.push({ ...current });
  renderPins();
  say(`Pinned ${current.hex}.`);
}

$('copyHex').addEventListener('click', () => current && copyText(current.hex));
$('pin').addEventListener('click', pin);

//choosing, dragging and pasting images
fileInput.addEventListener('change', () => fileInput.files[0] && showImage(fileInput.files[0]));

['dragenter', 'dragover'].forEach(type =>
  document.addEventListener(type, e => { e.preventDefault(); drop.classList.add('over'); }));
document.addEventListener('dragleave', e => { e.preventDefault(); drop.classList.remove('over'); });
document.addEventListener('drop', e => {
  e.preventDefault();
  drop.classList.remove('over');
  const file = [...e.dataTransfer.files].find(f => f.type.startsWith('image/'));
  file ? showImage(file) : say('Please drop an image file.');
});
document.addEventListener('paste', e => {
  const file = [...e.clipboardData.files].find(f => f.type.startsWith('image/'));
  if (file) showImage(file);
});