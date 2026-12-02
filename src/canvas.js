export function setupCanvas(canvas, onInk) {
  const ctx = canvas.getContext('2d');
  ctx.strokeStyle = '#203327';
  ctx.fillStyle = ctx.strokeStyle;
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  let pointer = null;
  let previous;

  function position(event) {
    const bounds = canvas.getBoundingClientRect();
    return [
      (event.clientX - bounds.left) * canvas.width / bounds.width,
      (event.clientY - bounds.top) * canvas.height / bounds.height,
    ];
  }

  canvas.addEventListener('pointerdown', event => {
    if (pointer !== null || event.button !== 0) return;
    pointer = event.pointerId;
    canvas.setPointerCapture(pointer);
    previous = position(event);
    ctx.beginPath();
    ctx.arc(...previous, ctx.lineWidth / 2, 0, 2 * Math.PI);
    ctx.fill();
    onInk(true);
  });
  canvas.addEventListener('pointermove', event => {
    if (event.pointerId !== pointer) return;
    const current = position(event);
    ctx.beginPath();
    ctx.moveTo(...previous);
    ctx.lineTo(...current);
    ctx.stroke();
    previous = current;
  });
  for (const name of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    canvas.addEventListener(name, event => {
      if (event.pointerId === pointer) pointer = null;
    });
  }
  return () => {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    onInk(false);
  };
}