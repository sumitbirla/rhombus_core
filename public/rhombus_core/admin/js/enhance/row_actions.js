// Turns the plain "edit" and "delete" text links in table rows into small
// icons (pencil, trash can), keeping the word as the tooltip and the
// accessible name. The links themselves (href, data-method, data-confirm)
// are untouched. Buttons (.btn) and other link texts stay as they are.
// A cell holding only such links is styled like td.actions (right-aligned,
// one line), and the &nbsp; spacers between the links are dropped.

const ICONS = { edit: "fa-pen", delete: "fa-trash-can" }

function iconize(link) {
  const word = link.textContent.trim().toLowerCase()
  const icon = ICONS[word]
  if (!icon || link.children.length) return false
  const label = word[0].toUpperCase() + word.slice(1)
  link.textContent = ""
  link.insertAdjacentHTML("afterbegin", `<i class="fa-solid ${icon}" aria-hidden="true"></i>`)
  link.setAttribute("aria-label", label)
  if (!link.title) link.title = label
  link.classList.add("admin-row-icon", `admin-row-${word}`)
  return true
}

export function enhance(root = document) {
  root.querySelectorAll("table td a:not(.btn):not(.admin-row-icon)").forEach((link) => {
    if (!iconize(link)) return
    const cell = link.closest("td")
    // Only links and spacing in the cell: treat it as the row's actions cell.
    const onlyLinks = [...cell.childNodes].every((node) =>
      node.nodeType === Node.TEXT_NODE ? /^[\s ]*$/.test(node.textContent) :
      node.nodeType === Node.COMMENT_NODE || node.matches?.("a"))
    if (onlyLinks) {
      cell.classList.add("actions")
      cell.childNodes.forEach((node) => {
        if (node.nodeType === Node.TEXT_NODE) node.textContent = ""
      })
    }
  })
}
