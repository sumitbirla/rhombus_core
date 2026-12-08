// Replaces footable. Admin lists mark columns that can go on small screens
// with data-breakpoints on their <th> ("xs" = hide on phones). This hides
// those columns below that size and lets any wide table scroll sideways.

const HIDE_BELOW = {
  xs: "d-none d-sm-table-cell",
  sm: "d-none d-md-table-cell",
  md: "d-none d-lg-table-cell",
  lg: "d-none d-xl-table-cell"
}
const ORDER = ["xs", "sm", "md", "lg"]

function hideClasses(breakpoints) {
  const largest = breakpoints.split(/\s+/)
    .filter((b) => ORDER.includes(b))
    .sort((a, b) => ORDER.indexOf(b) - ORDER.indexOf(a))[0]
  return largest ? HIDE_BELOW[largest].split(" ") : []
}

function enhanceTable(table) {
  if (table.dataset.responsive === "done") return
  table.dataset.responsive = "done"

  const headerRow = table.tHead?.rows[0]
  if (headerRow) {
    // Column index -> classes, counting colspans.
    const columns = new Map()
    let index = 0
    for (const th of headerRow.cells) {
      const classes = th.dataset.breakpoints ? hideClasses(th.dataset.breakpoints) : []
      for (let i = 0; i < th.colSpan; i++) {
        if (classes.length) columns.set(index, classes)
        index++
      }
    }

    if (columns.size) {
      for (const row of table.rows) {
        let col = 0
        for (const cell of row.cells) {
          const classes = columns.get(col)
          if (classes && cell.colSpan === 1) cell.classList.add(...classes)
          col += cell.colSpan
        }
      }
    }
  }

  if (!table.parentElement.classList.contains("table-responsive")) {
    const wrapper = document.createElement("div")
    wrapper.className = "table-responsive"
    table.before(wrapper)
    wrapper.appendChild(table)
  }
}

export function enhance(root = document) {
  root.querySelectorAll("table.footable").forEach(enhanceTable)
}
