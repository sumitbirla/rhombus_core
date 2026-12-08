import { Controller } from "@hotwired/stimulus"

// Printer chooser for printable records (admin/shared/_print_dialog).
//
// Opened by either
//   a.print-link  print-format="pdf,zpl"  href=<action>  [url=<value for #frmBatch url>]
//   #btnAction    runs the option chosen in #selAction against #frmBatch; an
//                 option may carry print-dialog="true" print-format="…",
//                 email-dialog="true" and method="…".
// Choosing a printer (or PDF) sets printer_id and submits #frmBatch.
export default class extends Controller {
  static targets = ["printers", "processing", "footer"]
  static values = { email: String }

  connect() {
    document.addEventListener("click", this.onDocumentClick)
  }

  disconnect() {
    document.removeEventListener("click", this.onDocumentClick)
  }

  get modal() {
    return window.bootstrap.Modal.getOrCreateInstance(this.element)
  }

  get form() {
    return document.getElementById("frmBatch")
  }

  onDocumentClick = (event) => {
    const printLink = event.target.closest(".print-link")
    if (printLink) {
      event.preventDefault()
      this.openForLink(printLink)
      return
    }
    if (event.target.closest("#btnAction")) {
      event.preventDefault()
      this.runSelectedAction()
    }
  }

  openForLink(link) {
    this.reset(link.getAttribute("print-format"))
    this.form.action = link.getAttribute("href")
    const url = link.getAttribute("url")
    if (url != null) this.setField("url", url)
    this.modal.show()
  }

  runSelectedAction() {
    const select = document.getElementById("selAction")
    const option = select.selectedOptions[0]
    // The "- - Select Action - -" placeholder has no value of its own.
    if (!option || !option.hasAttribute("value") || option.value === "") return

    // method="get": a plain link to another page; the checked rows don't go with it.
    if ((option.getAttribute("method") || "").toLowerCase() === "get") {
      window.location.assign(option.value)
      return
    }

    this.reset(option.getAttribute("print-format"))

    if (option.getAttribute("print-dialog") === "true") {
      this.modal.show()
      return
    }

    if (option.getAttribute("email-dialog") === "true") {
      const email = window.prompt("Please enter email:", this.emailValue)
      if (!email) return
      this.setField("email_address", email)
    }

    this.form.action = select.value
    this.form.method = option.getAttribute("method") || this.form.method
    this.submit()
  }

  // A printer row, or the PDF button (no printer id).
  choose(event) {
    event.preventDefault()
    const printerId = event.currentTarget.dataset.printerId
    const select = document.getElementById("selAction")

    this.setField("printer_id", printerId || "")
    if (select) {
      this.form.action = select.value
      this.form.method = select.selectedOptions[0]?.getAttribute("method") || this.form.method
    }
    this.submit()

    // A PDF downloads instead of navigating away, so close the dialog afterwards.
    if (!printerId) setTimeout(() => this.modal.hide(), 3000)
  }

  reset(formats) {
    const wanted = (formats || "").split(",").map((f) => f.trim()).filter(Boolean)
    this.printersTarget.querySelectorAll("tr").forEach((row) => {
      row.hidden = !wanted.some((format) => row.classList.contains(format))
    })
    this.printersTarget.hidden = false
    this.processingTarget.hidden = true
    this.footerTarget.hidden = false
  }

  submit() {
    this.printersTarget.hidden = true
    this.processingTarget.hidden = false
    this.footerTarget.hidden = true
    this.form.submit()
  }

  setField(name, value) {
    const field = this.form.querySelector(`input[name='${name}']`)
    if (field) field.value = value
  }
}
