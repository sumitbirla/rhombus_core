import { Controller } from "@hotwired/stimulus"

// Light/dark switch. The choice is kept in localStorage ("admin-theme"); with
// none saved the OS preference applies. The inline script in admin/shared/_head
// applies it before first paint; this keeps the button in step.
export default class extends Controller {
  static targets = ["button"]

  connect() {
    this.render()
  }

  toggle() {
    const dark = !this.isDark
    localStorage.setItem("admin-theme", dark ? "dark" : "light")
    document.documentElement.setAttribute("data-bs-theme", dark ? "dark" : "light")
    this.render()
  }

  get isDark() {
    return document.documentElement.getAttribute("data-bs-theme") === "dark"
  }

  render() {
    if (!this.hasButtonTarget) return
    const dark = this.isDark
    this.buttonTarget.innerHTML = `<i class="fa-solid ${dark ? "fa-sun" : "fa-moon"}"></i>`
    this.buttonTarget.title = dark ? "Switch to light mode" : "Switch to dark mode"
  }
}
