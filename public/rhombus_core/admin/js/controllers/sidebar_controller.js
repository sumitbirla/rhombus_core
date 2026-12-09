import { Controller } from "@hotwired/stimulus"

// The admin sidebar (replaces metisMenu). Works with the menu partials each
// rhombus gem renders:
//
//   <li class="active?"><a href="#">Section</a><ul class="nav nav-second-level">…</ul></li>
//
// Clicking a section header opens or closes its submenu; the section holding
// the current page starts open and its link is marked current. On narrow
// screens the sidebar slides in over the page (toggle / close actions).
export default class extends Controller {
  static targets = ["panel"]

  connect() {
    this.panelTarget.addEventListener("click", this.onMenuClick)
    this.markCurrent()
  }

  disconnect() {
    this.panelTarget.removeEventListener("click", this.onMenuClick)
  }

  toggle() {
    this.element.classList.toggle("sidebar-open")
  }

  close() {
    this.element.classList.remove("sidebar-open")
  }

  onMenuClick = (event) => {
    const link = event.target.closest("a")
    if (!link) return
    const submenu = link.nextElementSibling
    if (!submenu || !submenu.classList.contains("nav-second-level")) return

    event.preventDefault()
    const item = link.parentElement
    const opening = !item.classList.contains("open")
    // One section open at a time, as before.
    item.parentElement.querySelectorAll(":scope > li.open").forEach((li) => li.classList.remove("open"))
    item.classList.toggle("open", opening)
    link.setAttribute("aria-expanded", opening)
  }

  // Marks the link whose path is the longest prefix of the current URL
  // (links with data-exact only when it is their own page).
  markCurrent() {
    const here = window.location.pathname
    let best = null
    let bestLength = 0

    this.panelTarget.querySelectorAll("#side-menu a[href]").forEach((link) => {
      const href = link.getAttribute("href")
      if (!href || href === "#") return
      const path = new URL(href, window.location.origin).pathname
      // data-exact (the Dashboard link, /admin) matches only its own page.
      const matches = here === path ||
        (!link.hasAttribute("data-exact") && here.startsWith(path.endsWith("/") ? path : `${path}/`))
      if (matches && path.length > bestLength) {
        best = link
        bestLength = path.length
      }
    })

    this.panelTarget.querySelectorAll("#side-menu > li.active").forEach((li) => li.classList.add("open"))

    if (best) {
      best.classList.add("current")
      best.setAttribute("aria-current", "page")
      const section = best.closest("#side-menu > li")
      section?.classList.add("open")
      best.scrollIntoView({ block: "nearest" })
    }

    this.panelTarget.querySelectorAll("#side-menu > li > a").forEach((link) => {
      if (link.nextElementSibling?.classList.contains("nav-second-level")) {
        link.setAttribute("aria-expanded", link.parentElement.classList.contains("open"))
      }
    })
  }
}
