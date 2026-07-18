// Shared utilities used across the meme generator.

// Font stack used for all caption text.
const CAPTION_FONT_STACK = 'Impact, Haettenschweiler, "Arial Narrow Bold", sans-serif';

// Build the canvas font string for a given caption size.
function captionFont(fontSize) {
  return `bold ${fontSize}px ${CAPTION_FONT_STACK}`;
}

// Constrain a value to the inclusive [min, max] range.
function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

// Create an element, assigning plain props directly and `dataset` entries
// onto the element's dataset. Returns the created element.
function createElement(tag, props = {}) {
  const el = document.createElement(tag);
  const { dataset, ...rest } = props;
  Object.assign(el, rest);
  if (dataset) Object.assign(el.dataset, dataset);
  return el;
}
