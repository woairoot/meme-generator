const MAX_CANVAS_WIDTH = 700;

const TEMPLATES = [
  { id: 'drake', name: 'Drake', url: 'https://i.imgflip.com/1bhk.jpg' },
  { id: 'distracted', name: 'Distracted Boyfriend', url: 'https://i.imgflip.com/1ur9b0.jpg' },
  { id: 'buttons', name: 'Two Buttons', url: 'https://i.imgflip.com/1g8my4.jpg' },
  { id: 'change-my-mind', name: 'Change My Mind', url: 'https://i.imgflip.com/24y43o.jpg' },
  { id: 'expanding-brain', name: 'Expanding Brain', url: 'https://i.imgflip.com/1jhljt.jpg' },
  { id: 'one-does-not', name: 'One Does Not Simply', url: 'https://i.imgflip.com/1bij.jpg' },
];

const state = {
  image: null,
  text: '',
  x: 0,
  y: 0,
  fontSize: 48,
  selectedTemplateId: null,
  isDragging: false,
  dragOffsetX: 0,
  dragOffsetY: 0,
};

const canvas = document.getElementById('meme-canvas');
const ctx = canvas.getContext('2d');
const templateGrid = document.getElementById('template-grid');
const fileUpload = document.getElementById('file-upload');
const captionInput = document.getElementById('caption-input');
const fontSizeInput = document.getElementById('font-size');
const fontSizeValue = document.getElementById('font-size-value');
const downloadBtn = document.getElementById('download-btn');
const emptyState = document.getElementById('empty-state');
const statusMessage = document.getElementById('status-message');

function showStatus(message, isError = false) {
  statusMessage.textContent = message;
  statusMessage.hidden = !message;
  statusMessage.classList.toggle('error', isError);
}

function clearStatus() {
  showStatus('');
}

function setEmptyState(visible) {
  emptyState.classList.toggle('hidden', !visible);
}

function resetTextPosition() {
  if (!state.image) return;
  const pos = MemeLogic.getInitialTextPosition(canvas.width, canvas.height);
  state.x = pos.x;
  state.y = pos.y;
}

function resizeCanvasToImage() {
  if (!state.image) return;
  const size = MemeLogic.computeCanvasSize(state.image, MAX_CANVAS_WIDTH);
  canvas.width = size.width;
  canvas.height = size.height;
}

function getTextBounds() {
  return MemeLogic.getTextBounds(ctx, state, canvas.width);
}

function drawCaption() {
  const metrics = MemeLogic.getTextMetrics(ctx, state, canvas.width);
  if (!metrics) return;

  const { lines, lineHeight, blockHeight } = metrics;
  const strokeWidth = Math.max(2, state.fontSize / 8);

  ctx.font = MemeLogic.fontString(state.fontSize);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.miterLimit = 2;
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#000000';
  ctx.lineWidth = strokeWidth;

  const startY = state.y - blockHeight / 2 + lineHeight / 2;

  lines.forEach((line, index) => {
    const y = startY + index * lineHeight;
    ctx.strokeText(line, state.x, y);
    ctx.fillText(line, state.x, y);
  });
}

function drawMeme() {
  if (!state.image) return;

  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(state.image, 0, 0, canvas.width, canvas.height);
  drawCaption();
  updateCanvasCursor();
}

function updateCanvasCursor() {
  const hasText = state.text.trim().length > 0;
  canvas.classList.toggle('can-drag', hasText && !state.isDragging);
  canvas.classList.toggle('dragging', state.isDragging);
}

function loadImage(src, { crossOrigin = false, templateId = null } = {}) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    if (crossOrigin) img.crossOrigin = 'anonymous';

    img.onload = () => {
      state.image = img;
      state.selectedTemplateId = templateId;
      resizeCanvasToImage();
      resetTextPosition();
      setEmptyState(false);
      downloadBtn.disabled = false;
      clearStatus();
      drawMeme();
      updateTemplateSelection();
      resolve();
    };

    img.onerror = () => {
      reject(new Error('Failed to load image'));
    };

    img.src = src;
  });
}

function updateTemplateSelection() {
  document.querySelectorAll('.template-btn').forEach((btn) => {
    btn.classList.toggle('selected', btn.dataset.id === state.selectedTemplateId);
  });
}

function initTemplateGrid() {
  TEMPLATES.forEach((template) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'template-btn';
    btn.dataset.id = template.id;
    btn.title = template.name;

    const img = document.createElement('img');
    img.src = template.url;
    img.alt = template.name;
    img.loading = 'lazy';

    btn.appendChild(img);
    btn.addEventListener('click', async () => {
      try {
        await loadImage(template.url, { crossOrigin: true, templateId: template.id });
      } catch {
        showStatus('Could not load template. Try uploading your own image.', true);
      }
    });

    templateGrid.appendChild(btn);
  });
}

function getCanvasPoint(event) {
  const rect = canvas.getBoundingClientRect();
  return MemeLogic.getCanvasPoint(event.clientX, event.clientY, rect, canvas.width, canvas.height);
}

function isPointInBounds(x, y, bounds) {
  return MemeLogic.isPointInBounds(x, y, bounds);
}

function clampTextPosition() {
  const bounds = getTextBounds();
  if (!bounds) return;

  const pos = MemeLogic.clampPosition(state.x, state.y, bounds, canvas.width, canvas.height);
  state.x = pos.x;
  state.y = pos.y;
}

canvas.addEventListener('pointerdown', (event) => {
  if (!state.image || !state.text.trim()) return;

  const bounds = getTextBounds();
  if (!bounds) return;

  const point = getCanvasPoint(event);
  if (!isPointInBounds(point.x, point.y, bounds)) return;

  state.isDragging = true;
  state.dragOffsetX = point.x - state.x;
  state.dragOffsetY = point.y - state.y;
  canvas.setPointerCapture(event.pointerId);
  canvas.classList.add('dragging');
  canvas.classList.remove('can-drag');
});

canvas.addEventListener('pointermove', (event) => {
  if (!state.isDragging) return;

  const point = getCanvasPoint(event);
  state.x = point.x - state.dragOffsetX;
  state.y = point.y - state.dragOffsetY;
  clampTextPosition();
  drawMeme();
});

function stopDragging(event) {
  if (!state.isDragging) return;
  state.isDragging = false;
  if (event.pointerId !== undefined) {
    try {
      canvas.releasePointerCapture(event.pointerId);
    } catch {
      /* already released */
    }
  }
  updateCanvasCursor();
}

canvas.addEventListener('pointerup', stopDragging);
canvas.addEventListener('pointercancel', stopDragging);
canvas.addEventListener('pointerleave', stopDragging);

captionInput.addEventListener('input', () => {
  state.text = captionInput.value;
  drawMeme();
});

fontSizeInput.addEventListener('input', () => {
  state.fontSize = Number(fontSizeInput.value);
  fontSizeValue.textContent = `${state.fontSize}px`;
  clampTextPosition();
  drawMeme();
});

fileUpload.addEventListener('change', () => {
  const file = fileUpload.files[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = async () => {
    try {
      state.selectedTemplateId = null;
      updateTemplateSelection();
      await loadImage(reader.result);
    } catch {
      showStatus('Could not load that image. Try a different file.', true);
    }
  };
  reader.readAsDataURL(file);
  fileUpload.value = '';
});

downloadBtn.addEventListener('click', () => {
  if (!state.image) return;

  canvas.toBlob(
    (blob) => {
      if (!blob) {
        showStatus('Download failed. If using a template, try uploading the image instead.', true);
        return;
      }
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.download = 'meme.png';
      a.href = url;
      a.click();
      URL.revokeObjectURL(url);
    },
    'image/png'
  );
});

window.addEventListener('resize', () => {
  if (!state.image) return;
  const prevCenterX = state.x / canvas.width;
  const prevCenterY = state.y / canvas.height;
  resizeCanvasToImage();
  state.x = prevCenterX * canvas.width;
  state.y = prevCenterY * canvas.height;
  clampTextPosition();
  drawMeme();
});

initTemplateGrid();
state.fontSize = Number(fontSizeInput.value);
