// Replaces the jQuery tablesorter plugin. <table data-sortable>: clicking a
// header sorts the body rows by that column; clicking again reverses it.
// Numbers (with $ , % stripped) sort as numbers, everything else as text.
// A cell can give its own sort key in data-sort-value, or hold a
// <time datetime>; a header marked data-sortable="false" is left alone.

function cellValue(row, index) {
  const cell = row.cells[index]
  if (!cell) return ""
  // A <time datetime> (the systime_short helper) sorts by its real time.
  return cell.dataset.sortValue ?? cell.querySelector("time[datetime]")?.getAttribute("datetime") ?? cell.textContent.trim()
}

function asNumber(text) {
  const cleaned = text.replace(/[$,%\s]/g, "")
  return cleaned !== "" && !isNaN(cleaned) ? parseFloat(cleaned) : null
}

function compare(a, b) {
  const x = asNumber(a)
  const y = asNumber(b)
  if (x !== null && y !== null) return x - y
  if (x !== null) return -1
  if (y !== null) return 1
  return a.localeCompare(b, undefined, { numeric: true, sensitivity: "base" })
}

function sortBy(table, th) {
  const index = th.cellIndex
  const ascending = th.getAttribute("aria-sort") !== "ascending"
  table.tHead.querySelectorAll("th[aria-sort]").forEach((other) => other.removeAttribute("aria-sort"))
  th.setAttribute("aria-sort", ascending ? "ascending" : "descending")

  for (const body of table.tBodies) {
    const rows = [...body.rows]
    rows.sort((r1, r2) => compare(cellValue(r1, index), cellValue(r2, index)) * (ascending ? 1 : -1))
    body.append(...rows)
  }
}

function enhanceTable(table) {
  if (table.dataset.sortableReady || !table.tHead) return
  table.dataset.sortableReady = "true"

  const headerRow = table.tHead.rows[table.tHead.rows.length - 1]
  for (const th of headerRow.cells) {
    if (th.dataset.sortable === "false" || th.colSpan > 1) continue
    th.classList.add("sortable-header")
    th.tabIndex = 0
    th.addEventListener("click", () => sortBy(table, th))
    th.addEventListener("keydown", (event) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault()
        sortBy(table, th)
      }
    })
  }
}

export function enhance(root = document) {
  root.querySelectorAll("table[data-sortable]").forEach(enhanceTable)
}
