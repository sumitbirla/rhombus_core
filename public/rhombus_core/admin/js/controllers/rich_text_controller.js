import { Controller } from "@hotwired/stimulus"
import { loadStyle } from "admin/lazy"

const TRIX_CSS = "https://cdn.jsdelivr.net/npm/trix@2.1.20/dist/trix.css"

// Rich-text field rendered by HtmlHelper#rich_text_field: a <trix-editor>
// bound to a hidden input that posts the HTML. Trix is imported on first use.
// File attachments are turned off: there is nowhere to upload them yet.
export default class extends Controller {
  static targets = ["editor"]

  async connect() {
    await Promise.all([import("trix"), loadStyle(TRIX_CSS)])
    this.element.addEventListener("trix-file-accept", this.rejectFile)
  }

  disconnect() {
    this.element.removeEventListener("trix-file-accept", this.rejectFile)
  }

  rejectFile = (event) => {
    event.preventDefault()
  }
}
