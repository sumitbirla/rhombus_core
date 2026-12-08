// Replaces jquery.sparkline. <span data-sparkline="3,5,2,8">: draws the
// comma-separated numbers as a small inline line chart (SVG).
const SVG = "http://www.w3.org/2000/svg"

function draw(element) {
  if (element.dataset.sparklineReady) return
  element.dataset.sparklineReady = "true"

  const values = element.dataset.sparkline.split(",").map(Number).filter((n) => !isNaN(n))
  if (values.length < 2) return

  const width = parseInt(element.dataset.sparklineWidth || "50", 10)
  const height = parseInt(element.dataset.sparklineHeight || "16", 10)
  const min = Math.min(...values)
  const max = Math.max(...values)
  const range = max - min || 1
  const step = (width - 2) / (values.length - 1)
  const points = values.map((v, i) => [1 + i * step, 1 + (height - 2) * (1 - (v - min) / range)])

  const svg = document.createElementNS(SVG, "svg")
  svg.setAttribute("width", width)
  svg.setAttribute("height", height)
  svg.setAttribute("viewBox", `0 0 ${width} ${height}`)
  svg.setAttribute("class", "sparkline")
  svg.setAttribute("role", "img")
  svg.setAttribute("aria-label", values.join(", "))

  const area = document.createElementNS(SVG, "polygon")
  area.setAttribute("points", [[1, height], ...points, [width - 1, height]].map((p) => p.join(",")).join(" "))
  area.setAttribute("class", "sparkline-area")

  const line = document.createElementNS(SVG, "polyline")
  line.setAttribute("points", points.map((p) => p.join(",")).join(" "))
  line.setAttribute("class", "sparkline-line")

  const last = points[points.length - 1]
  const dot = document.createElementNS(SVG, "circle")
  dot.setAttribute("cx", last[0])
  dot.setAttribute("cy", last[1])
  dot.setAttribute("r", 1.5)
  dot.setAttribute("class", "sparkline-dot")

  svg.append(area, line, dot)
  element.replaceChildren(svg)
}

export function enhance(root = document) {
  root.querySelectorAll("[data-sparkline]").forEach(draw)
}
