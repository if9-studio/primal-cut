// Two cubic curves meet with matching first and second derivatives at each corner.
export function squirclePath(ctx: CanvasRenderingContext2D, x: number, y: number, width: number, height: number, radius: number) {
  const r = Math.max(0, Math.min(Number.isFinite(radius) ? radius : 0, width / 2, height / 2))
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  const corner = (ox: number, oy: number, ax: number, ay: number, bx: number, by: number) => {
    const point = (u: number, v: number): [number, number] => [ox + r * (ax * u + bx * v), oy + r * (ay * u + by * v)]
    ctx.lineTo(...point(1, 0))
    ctx.bezierCurveTo(...point(0.6, 0), ...point(0.3, 0), ...point(0.15, 0.15))
    ctx.bezierCurveTo(...point(0, 0.3), ...point(0, 0.6), ...point(0, 1))
  }
  corner(x + width, y, -1, 0, 0, 1)
  corner(x + width, y + height, 0, -1, -1, 0)
  corner(x, y + height, 1, 0, 0, -1)
  corner(x, y, 0, 1, 1, 0)
  ctx.closePath()
}
