// Pure, framework-agnostic meme layout logic.
// Shared between the browser (window.MemeLogic) and the unit tests (CommonJS).
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MemeLogic = factory();
  }
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  function fontString(fontSize) {
    return `bold ${fontSize}px Impact, Haettenschweiler, "Arial Narrow Bold", sans-serif`;
  }

  function wrapText(ctx, text, maxWidth) {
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

  function getTextMetrics(ctx, state, canvasWidth) {
    const text = state.text.trim();
    if (!text) return null;

    const maxWidth = canvasWidth * 0.9;
    ctx.font = fontString(state.fontSize);
    const lines = wrapText(ctx, text, maxWidth);
    const lineHeight = state.fontSize * 1.15;
    const blockHeight = lines.length * lineHeight;
    const lineWidths = lines.map((line) => ctx.measureText(line).width);
    const blockWidth = Math.max(...lineWidths, 0);

    return { lines, lineHeight, blockWidth, blockHeight, lineWidths };
  }

  function getTextBounds(ctx, state, canvasWidth) {
    const metrics = getTextMetrics(ctx, state, canvasWidth);
    if (!metrics) return null;

    const padding = state.fontSize * 0.3;
    return {
      left: state.x - metrics.blockWidth / 2 - padding,
      right: state.x + metrics.blockWidth / 2 + padding,
      top: state.y - metrics.blockHeight / 2 - padding,
      bottom: state.y + metrics.blockHeight / 2 + padding,
    };
  }

  function isPointInBounds(x, y, bounds) {
    return x >= bounds.left && x <= bounds.right && y >= bounds.top && y <= bounds.bottom;
  }

  function computeCanvasSize(image, maxWidth) {
    const scale = Math.min(1, maxWidth / image.naturalWidth);
    return {
      width: Math.round(image.naturalWidth * scale),
      height: Math.round(image.naturalHeight * scale),
    };
  }

  function getInitialTextPosition(canvasWidth, canvasHeight) {
    return { x: canvasWidth / 2, y: canvasHeight * 0.08 };
  }

  function getCanvasPoint(clientX, clientY, rect, canvasWidth, canvasHeight) {
    const scaleX = canvasWidth / rect.width;
    const scaleY = canvasHeight / rect.height;
    return {
      x: (clientX - rect.left) * scaleX,
      y: (clientY - rect.top) * scaleY,
    };
  }

  function clampPosition(x, y, bounds, canvasWidth, canvasHeight, margin = 10) {
    const halfW = (bounds.right - bounds.left) / 2;
    const halfH = (bounds.bottom - bounds.top) / 2;
    return {
      x: Math.max(halfW + margin, Math.min(canvasWidth - halfW - margin, x)),
      y: Math.max(halfH + margin, Math.min(canvasHeight - halfH - margin, y)),
    };
  }

  return {
    fontString,
    wrapText,
    getTextMetrics,
    getTextBounds,
    isPointInBounds,
    computeCanvasSize,
    getInitialTextPosition,
    getCanvasPoint,
    clampPosition,
  };
});
