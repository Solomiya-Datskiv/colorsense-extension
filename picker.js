// shortcut for getElementById
const $ = id => document.getElementById(id);

// elements from picker.html
const fileInput = $('file'), drop = $('drop'), stage = $('stage'), canvas = $('canvas'),
      marker = $('marker'), swatch = $('swatch'), nameEl = $('name'), hexEl = $('hex'),
      rgbEl = $('rgb'), pinsEl = $('pins'), statusEl = $('status');

// ctx is what lets draw on the canvas and read pixels from it
// willReadFrequently because i read a pixel on every mouse move
const ctx = canvas.getContext('2d', { willReadFrequently: true });

const point = { x: 0, y: 0 };   // pixel being read, in image pixels
let current = null;              // rgb, hex and name of that pixel
const pinned = [];               // pinned colours

// shows a message in the status line (screen readers read it out)
const say = text => { statusEl.textContent = text; };

// loading an image
async function showImage(blob) {
  try {
    const bmp = await createImageBitmap(blob);   // decodes the file
    canvas.width = bmp.width;                    // canvas same size as the image
    canvas.height = bmp.height;
    ctx.drawImage(bmp, 0, 0);
    stage.hidden = false;
    // start in the middle so there is a colour showing straight away
    setPoint(Math.floor(bmp.width / 2), Math.floor(bmp.height / 2));
    say('Image loaded. Move the mouse or use the arrow keys to read a colour.');
  } catch {
    say('Sorry, that file could not be read as an image.');
  }
}

// reading the colour at a point
function setPoint(x, y) {
  // keep the point inside the image
  point.x = Math.min(canvas.width - 1, Math.max(0, x));
  point.y = Math.min(canvas.height - 1, Math.max(0, y));

  // move the ring, using % so it still lines up when the image is scaled down
  marker.hidden = false;
  marker.style.left = ((point.x + 0.5) / canvas.width * 100) + '%';
  marker.style.top = ((point.y + 0.5) / canvas.height * 100) + '%';

  // colour picking part, gets the 1x1 pixel at the point
  // data is [red, green, blue, alpha] so i only keep the first three
  const [r, g, b] = ctx.getImageData(point.x, point.y, 1, 1).data;
  const rgb = [r, g, b];
  current = { rgb, hex: toHex(rgb), name: nearestName(rgb) };   // functions from colours.js

  // update the side panel
  swatch.style.background = current.hex;
  nameEl.textContent = current.name;
  hexEl.textContent = current.hex;
  rgbEl.textContent = `rgb(${r}, ${g}, ${b})`;
}

// turns the mouse position on screen into a pixel position in the image
// needed because the canvas can be shown smaller than its real size
function pixelFromEvent(e) {
  const box = canvas.getBoundingClientRect();
  return [
    Math.floor((e.clientX - box.left) * canvas.width / box.width),
    Math.floor((e.clientY - box.top) * canvas.height / box.height)
  ];
}

// mouse and keyboard
canvas.addEventListener('pointermove', e => setPoint(...pixelFromEvent(e)));
canvas.addEventListener('click', e => { setPoint(...pixelFromEvent(e)); pin(); });

canvas.addEventListener('keydown', e => {
  const step = e.shiftKey ? 10 : 1;   // shift moves 10 pixels
  const moves = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] };
  if (moves[e.key]) {
    e.preventDefault();   // stops the page scrolling
    setPoint(point.x + moves[e.key][0], point.y + moves[e.key][1]);
    say(`${current.name}, ${current.hex}`);   // so screen readers say the colour
  } else if (e.key === 'Enter') {
    e.preventDefault();
    pin();
  }
});

// copy and pin
async function copyText(text) {
  try { await navigator.clipboard.writeText(text); say(`${text} copied.`); }
  catch { say('The browser blocked copying.'); }
}

// makes a button, aria label so screen readers say which colour it is for
function makeButton(label, aria, onClick) {
  const b = document.createElement('button');
  b.className = 'btn small';
  b.textContent = label;
  b.setAttribute('aria-label', aria);
  b.addEventListener('click', onClick);
  return b;
}

// redraws the pinned list from the pinned array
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

// adds the current colour to the list
function pin() {
  if (!current) return;
  if (pinned.some(p => p.hex === current.hex)) { say(`${current.hex} is already pinned.`); return; }
  if (pinned.length >= 8) { say('You can pin up to 8 colours. Remove one first.'); return; }
  pinned.push({ ...current });   // copy, so moving the mouse doesn't change it
  renderPins();
  say(`Pinned ${current.hex}.`);
}

$('copyHex').addEventListener('click', () => current && copyText(current.hex));
$('pin').addEventListener('click', pin);

// three ways to open an image: choose, drag and drop, paste
fileInput.addEventListener('change', () => fileInput.files[0] && showImage(fileInput.files[0]));

// preventDefault so the browser doesn't just open the dropped file
['dragenter', 'dragover'].forEach(type =>
  document.addEventListener(type, e => { e.preventDefault(); drop.classList.add('over'); }));
document.addEventListener('dragleave', e => { e.preventDefault(); drop.classList.remove('over'); });
document.addEventListener('drop', e => {
  e.preventDefault();
  drop.classList.remove('over');
  const file = [...e.dataTransfer.files].find(f => f.type.startsWith('image/'));
  file ? showImage(file) : say('Please drop an image file.');
});

// ctrl+v for pasting screenshots
document.addEventListener('paste', e => {
  const file = [...e.clipboardData.files].find(f => f.type.startsWith('image/'));
  if (file) showImage(file);
});