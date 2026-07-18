const MemeLogic = require('../memeLogic');

// Deterministic fake 2D context. Character width scales with the font size
// parsed from `ctx.font`, mimicking a monospace-ish measurement so that
// wrapping/metrics logic can be exercised without a real canvas.
function makeCtx(perChar = 0.5) {
  const ctx = {
    font: 'bold 48px sans-serif',
    measureText(text) {
      const match = /(\d+(?:\.\d+)?)px/.exec(ctx.font);
      const fontSize = match ? Number(match[1]) : 10;
      return { width: text.length * fontSize * perChar };
    },
  };
  return ctx;
}

describe('fontString', () => {
  test('embeds the given font size and Impact stack', () => {
    expect(MemeLogic.fontString(48)).toBe(
      'bold 48px Impact, Haettenschweiler, "Arial Narrow Bold", sans-serif'
    );
    expect(MemeLogic.fontString(16)).toContain('16px');
  });
});

describe('wrapText', () => {
  test('returns empty array for whitespace-only text', () => {
    const ctx = makeCtx();
    expect(MemeLogic.wrapText(ctx, '   ', 1000)).toEqual([]);
    expect(MemeLogic.wrapText(ctx, '', 1000)).toEqual([]);
  });

  test('uppercases and keeps a single line when it fits', () => {
    const ctx = makeCtx();
    expect(MemeLogic.wrapText(ctx, 'hello world', 10000)).toEqual(['HELLO WORLD']);
  });

  test('wraps onto multiple lines when the width is exceeded', () => {
    const ctx = makeCtx(); // 48px * 0.5 = 24px per char
    // maxWidth small enough that "ONE TWO" (7 chars = 168px) does not fit.
    const lines = MemeLogic.wrapText(ctx, 'one two three', 100);
    expect(lines).toEqual(['ONE', 'TWO', 'THREE']);
  });

  test('collapses repeated whitespace between words', () => {
    const ctx = makeCtx();
    expect(MemeLogic.wrapText(ctx, 'a    b', 10000)).toEqual(['A B']);
  });
});

describe('getTextMetrics', () => {
  test('returns null when text is empty after trimming', () => {
    const ctx = makeCtx();
    expect(MemeLogic.getTextMetrics(ctx, { text: '   ', fontSize: 48 }, 700)).toBeNull();
  });

  test('sets the canvas font from the state font size', () => {
    const ctx = makeCtx();
    MemeLogic.getTextMetrics(ctx, { text: 'hi', fontSize: 32 }, 700);
    expect(ctx.font).toContain('32px');
  });

  test('computes line height, block width and block height', () => {
    const ctx = makeCtx(); // 24px per char at 48px
    const metrics = MemeLogic.getTextMetrics(ctx, { text: 'hi', fontSize: 48 }, 700);
    expect(metrics.lines).toEqual(['HI']);
    expect(metrics.lineHeight).toBeCloseTo(48 * 1.15);
    expect(metrics.blockHeight).toBeCloseTo(48 * 1.15); // one line
    expect(metrics.blockWidth).toBeCloseTo(2 * 24); // "HI" = 2 chars
    expect(metrics.lineWidths).toEqual([2 * 24]);
  });

  test('block height grows with the number of wrapped lines', () => {
    const ctx = makeCtx();
    const metrics = MemeLogic.getTextMetrics(ctx, { text: 'one two three', fontSize: 48 }, 100 / 0.9);
    expect(metrics.lines.length).toBe(3);
    expect(metrics.blockHeight).toBeCloseTo(3 * 48 * 1.15);
  });
});

describe('getTextBounds', () => {
  test('returns null when there is no text', () => {
    const ctx = makeCtx();
    expect(MemeLogic.getTextBounds(ctx, { text: '', fontSize: 48, x: 0, y: 0 }, 700)).toBeNull();
  });

  test('centers the bounds around state x/y with padding', () => {
    const ctx = makeCtx();
    const state = { text: 'hi', fontSize: 48, x: 350, y: 200 };
    const bounds = MemeLogic.getTextBounds(ctx, state, 700);
    const padding = 48 * 0.3;
    const halfW = (2 * 24) / 2;
    const halfH = (48 * 1.15) / 2;
    expect(bounds.left).toBeCloseTo(350 - halfW - padding);
    expect(bounds.right).toBeCloseTo(350 + halfW + padding);
    expect(bounds.top).toBeCloseTo(200 - halfH - padding);
    expect(bounds.bottom).toBeCloseTo(200 + halfH + padding);
  });
});

describe('isPointInBounds', () => {
  const bounds = { left: 10, right: 20, top: 30, bottom: 40 };

  test('true for a point inside', () => {
    expect(MemeLogic.isPointInBounds(15, 35, bounds)).toBe(true);
  });

  test('true on the edges (inclusive)', () => {
    expect(MemeLogic.isPointInBounds(10, 30, bounds)).toBe(true);
    expect(MemeLogic.isPointInBounds(20, 40, bounds)).toBe(true);
  });

  test('false outside on each axis', () => {
    expect(MemeLogic.isPointInBounds(9, 35, bounds)).toBe(false);
    expect(MemeLogic.isPointInBounds(21, 35, bounds)).toBe(false);
    expect(MemeLogic.isPointInBounds(15, 29, bounds)).toBe(false);
    expect(MemeLogic.isPointInBounds(15, 41, bounds)).toBe(false);
  });
});

describe('computeCanvasSize', () => {
  test('scales down large images to the max width and preserves aspect ratio', () => {
    const size = MemeLogic.computeCanvasSize({ naturalWidth: 1400, naturalHeight: 700 }, 700);
    expect(size).toEqual({ width: 700, height: 350 });
  });

  test('never upscales images smaller than the max width', () => {
    const size = MemeLogic.computeCanvasSize({ naturalWidth: 300, naturalHeight: 150 }, 700);
    expect(size).toEqual({ width: 300, height: 150 });
  });

  test('rounds fractional dimensions', () => {
    const size = MemeLogic.computeCanvasSize({ naturalWidth: 1000, naturalHeight: 333 }, 700);
    expect(size.width).toBe(700);
    expect(size.height).toBe(Math.round(333 * 0.7));
  });
});

describe('getInitialTextPosition', () => {
  test('centers horizontally and sits near the top', () => {
    expect(MemeLogic.getInitialTextPosition(700, 500)).toEqual({ x: 350, y: 40 });
  });
});

describe('getCanvasPoint', () => {
  test('maps client coords into canvas space accounting for CSS scaling', () => {
    const rect = { left: 100, top: 50, width: 350, height: 250 };
    // canvas is twice the displayed size, so a point moves twice as far.
    const point = MemeLogic.getCanvasPoint(200, 100, rect, 700, 500);
    expect(point.x).toBeCloseTo((200 - 100) * (700 / 350));
    expect(point.y).toBeCloseTo((100 - 50) * (500 / 250));
  });

  test('returns the origin when the click is at the rect top-left', () => {
    const rect = { left: 10, top: 20, width: 100, height: 100 };
    expect(MemeLogic.getCanvasPoint(10, 20, rect, 100, 100)).toEqual({ x: 0, y: 0 });
  });
});

describe('clampPosition', () => {
  const bounds = { left: 40, right: 60, top: 40, bottom: 60 }; // halfW = halfH = 10

  test('leaves a position that is already inside unchanged', () => {
    expect(MemeLogic.clampPosition(350, 250, bounds, 700, 500)).toEqual({ x: 350, y: 250 });
  });

  test('clamps to the minimum edge (halfSize + margin)', () => {
    expect(MemeLogic.clampPosition(0, 0, bounds, 700, 500)).toEqual({ x: 20, y: 20 });
  });

  test('clamps to the maximum edge', () => {
    expect(MemeLogic.clampPosition(9999, 9999, bounds, 700, 500)).toEqual({
      x: 700 - 20,
      y: 500 - 20,
    });
  });

  test('honors a custom margin', () => {
    expect(MemeLogic.clampPosition(0, 0, bounds, 700, 500, 5)).toEqual({ x: 15, y: 15 });
  });
});
