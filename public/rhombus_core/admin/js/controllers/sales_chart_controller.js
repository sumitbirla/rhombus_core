// Orders and revenue over time (replaces the flot charts in the sales reports).
//
//   <div class="sales-chart" data-controller="sales-chart"
//        data-sales-chart-labels-value='["Jan 2026", ...]'
//        data-sales-chart-orders-value='[12, ...]'
//        data-sales-chart-revenue-value='[340.5, ...]'
//        data-sales-chart-style-value="bars">      <!-- "bars" or "lines" -->
//     <canvas></canvas>
//   </div>
//
// "bars": orders as bars, revenue as a line. "lines": both as filled lines.
// Revenue uses the left axis (dollars), orders the right one.
import { Controller } from "@hotwired/stimulus"
import { loadScript } from "admin/lazy"

const CHART_JS = "https://cdn.jsdelivr.net/npm/chart.js@4.5.1/dist/chart.umd.min.js"

export default class extends Controller {
  static values = { labels: Array, orders: Array, revenue: Array, style: { type: String, default: "lines" } }

  async connect() {
    await loadScript(CHART_JS)
    if (!this.element.isConnected) return

    const css = getComputedStyle(document.documentElement)
    const color = (name) => css.getPropertyValue(name).trim()
    const primary = color("--bs-primary")
    const success = color("--bs-success")
    const text = color("--bs-secondary-color")
    const grid = color("--bs-border-color-translucent")
    // "#rrggbb" plus an alpha byte; other colour forms are used as they are.
    const alpha = (c, a) => /^#[0-9a-f]{6}$/i.test(c) ? c + a : c
    const bars = this.styleValue === "bars"
    const money = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 })

    let canvas = this.element.querySelector("canvas")
    if (!canvas) {
      canvas = document.createElement("canvas")
      this.element.appendChild(canvas)
    }

    this.chart = new window.Chart(canvas, {
      data: {
        labels: this.labelsValue,
        datasets: [
          {
            type: "line",
            label: "Revenue",
            data: this.revenueValue,
            yAxisID: "revenue",
            borderColor: primary,
            backgroundColor: alpha(primary, "33"),
            fill: !bars,
            tension: 0.2,
            pointRadius: this.labelsValue.length > 60 ? 0 : 2,
            order: 1
          },
          {
            type: bars ? "bar" : "line",
            label: "Orders",
            data: this.ordersValue,
            yAxisID: "orders",
            borderColor: success,
            backgroundColor: alpha(success, bars ? "99" : "33"),
            fill: !bars,
            tension: 0.2,
            pointRadius: this.labelsValue.length > 60 ? 0 : 2,
            order: 2
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        interaction: { mode: "index", intersect: false },
        plugins: {
          legend: { position: "top", align: "start", labels: { color: text } },
          tooltip: {
            callbacks: {
              label: (item) => item.dataset.yAxisID === "revenue"
                ? `Revenue: ${money.format(item.parsed.y)}`
                : `Orders: ${item.parsed.y}`
            }
          }
        },
        scales: {
          x: { ticks: { color: text, autoSkip: true, maxRotation: 0 }, grid: { color: grid } },
          revenue: {
            position: "left",
            beginAtZero: true,
            ticks: { color: text, callback: (v) => money.format(v) },
            grid: { color: grid }
          },
          orders: {
            position: "right",
            beginAtZero: true,
            ticks: { color: text, precision: 0 },
            grid: { drawOnChartArea: false }
          }
        }
      }
    })
  }

  disconnect() {
    this.chart?.destroy()
    this.chart = null
  }
}
