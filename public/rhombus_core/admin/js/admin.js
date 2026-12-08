// Entry point for the admin backend. Loaded by admin_javascript_tag, which
// passes the identifiers of every registered Stimulus controller. A controller
// is imported (as "controllers/<identifier>" through the page's import map)
// only once an element on the page uses it, so pages fetch only what they need.
import { Application } from "@hotwired/stimulus"
import "admin/ujs"
import "admin/behaviors"

export function start(identifiers) {
  const application = Application.start()
  window.Stimulus = application

  const pending = new Set(identifiers)

  const load = (identifier) => {
    pending.delete(identifier)
    return import(`controllers/${identifier}`)
      .then((module) => application.register(identifier, module.default))
      .catch((error) => console.error(`Failed to load Stimulus controller "${identifier}"`, error))
  }

  const scan = () => {
    const used = new Set()
    document.querySelectorAll("[data-controller]").forEach((element) => {
      element.dataset.controller.split(/\s+/).forEach((identifier) => {
        if (pending.has(identifier)) used.add(identifier)
      })
    })
    return Promise.all([...used].map(load))
  }

  new MutationObserver(() => { if (pending.size > 0) scan() })
    .observe(document.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ["data-controller"] })

  const ready = document.readyState === "loading"
    ? new Promise((resolve) => document.addEventListener("DOMContentLoaded", resolve, { once: true }))
    : Promise.resolve()

  return ready.then(scan).then(() => application)
}
