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
  state.x = canvas.width / 2;
  state.y = canvas.height * 0.08;
}

function resizeCanvasToImage() {
  if (!state.image) return;
  const scale = Math.min(1, MAX_CANVAS_WIDTH / state.image.naturalWidth);
  canvas.width = Math.round(state.image.naturalWidth * scale);
  canvas.height = Math.round(state.image.naturalHeight * scale);
}

function wrapText(text, maxWidth) {
  const words = text.toUpperCase().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];

  const lines = [];
  let currentLine = words[0];

  for (let i = 1; i < words.length; i++) {
    const testLine = `${currentLine} ${words[i]}`;
    if (ctx.measureText(testLine).width <= maxWidth) {
      currentLine = testLine;
    } else {
      lines.push(currentLine);
      currentLine = words[i];
    }
  }
  lines.push(currentLine);
  return lines;
}

function getTextMetrics() {
  const text = state.text.trim();
  if (!text) return null;

  const maxWidth = canvas.width * 0.9;
  ctx.font = `bold ${state.fontSize}px Impact, Haettenschweiler, "Arial Narrow Bold", sans-serif`;
  const lines = wrapText(text, maxWidth);
  const lineHeight = state.fontSize * 1.15;
  const blockHeight = lines.length * lineHeight;
  const lineWidths = lines.map((line) => ctx.measureText(line).width);
  const blockWidth = Math.max(...lineWidths, 0);

  return { lines, lineHeight, blockWidth, blockHeight, lineWidths };
}

function getTextBounds() {
  const metrics = getTextMetrics();
  if (!metrics) return null;

  const padding = state.fontSize * 0.3;
  return {
    left: state.x - metrics.blockWidth / 2 - padding,
    right: state.x + metrics.blockWidth / 2 + padding,
    top: state.y - metrics.blockHeight / 2 - padding,
    bottom: state.y + metrics.blockHeight / 2 + padding,
  };
}

function drawCaption() {
  const metrics = getTextMetrics();
  if (!metrics) return;

  const { lines, lineHeight, blockHeight } = metrics;
  const strokeWidth = Math.max(2, state.fontSize / 8);

  ctx.font = `bold ${state.fontSize}px Impact, Haettenschweiler, "Arial Narrow Bold", sans-serif`;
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
      } catch (error) {
        console.error('Failed to load template image:', template.url, error);
        showStatus('Could not load template. Try uploading your own image.', true);
      }
    });

    templateGrid.appendChild(btn);
  });
}

function getCanvasPoint(event) {
  const rect = canvas.getBoundingClientRect();
  const scaleX = canvas.width / rect.width;
  const scaleY = canvas.height / rect.height;
  return {
    x: (event.clientX - rect.left) * scaleX,
    y: (event.clientY - rect.top) * scaleY,
  };
}

function isPointInBounds(x, y, bounds) {
  return x >= bounds.left && x <= bounds.right && y >= bounds.top && y <= bounds.bottom;
}

function clampTextPosition() {
  const bounds = getTextBounds();
  if (!bounds) return;

  const margin = 10;
  const halfW = (bounds.right - bounds.left) / 2;
  const halfH = (bounds.bottom - bounds.top) / 2;

  state.x = Math.max(halfW + margin, Math.min(canvas.width - halfW - margin, state.x));
  state.y = Math.max(halfH + margin, Math.min(canvas.height - halfH - margin, state.y));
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
    } catch (error) {
      console.error('Failed to load uploaded image:', error);
      showStatus('Could not load that image. Try a different file.', true);
    }
  };
  reader.onerror = () => {
    console.error('Failed to read file:', reader.error);
    showStatus('Could not read that file. Try a different image.', true);
  };

  try {
    reader.readAsDataURL(file);
  } catch (error) {
    console.error('Failed to start reading file:', error);
    showStatus('Could not read that file. Try a different image.', true);
  }
  fileUpload.value = '';
});

downloadBtn.addEventListener('click', () => {
  if (!state.image) return;

  try {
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
  } catch (error) {
    console.error('Failed to export meme:', error);
    showStatus('Download failed. If using a template, try uploading the image instead.', true);
  }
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
