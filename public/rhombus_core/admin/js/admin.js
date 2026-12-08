// Entry point for the admin backend. Loaded by admin_javascript_tag, which
// passes the identifiers of every registered Stimulus controller; each is
// imported as "controllers/<identifier>" through the page's import map.
import { Application } from "@hotwired/stimulus"
import "admin/ujs"
import "admin/behaviors"

export async function start(identifiers) {
  const application = Application.start()
  window.Stimulus = application

  await Promise.all(identifiers.map(async (identifier) => {
    try {
      const module = await import(`controllers/${identifier}`)
      application.register(identifier, module.default)
    } catch (error) {
      console.error(`Failed to load Stimulus controller "${identifier}"`, error)
    }
  }))

  return application
}
