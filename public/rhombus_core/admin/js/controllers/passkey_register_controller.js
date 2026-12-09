import { Controller } from "@hotwired/stimulus"

// "Add a passkey" on My account (admin/account/show). Fetches the creation
// options, asks the browser to create a passkey, posts the result back, then
// reloads the page to list it.
export default class extends Controller {
  static targets = ["button", "error", "unsupported"]
  static values = { optionsUrl: String, createUrl: String }

  connect() {
    if (!window.PublicKeyCredential || !navigator.credentials?.create) {
      this.buttonTarget.hidden = true
      this.unsupportedTarget.hidden = false
    }
  }

  async add() {
    const label = this.buttonTarget.innerHTML
    this.showError("")
    this.buttonTarget.disabled = true
    this.buttonTarget.textContent = "Follow the prompt on your device…"

    try {
      const options = await this.post(this.optionsUrlValue)
      options.challenge = fromBase64url(options.challenge)
      options.user.id = fromBase64url(options.user.id)
      options.excludeCredentials = (options.excludeCredentials || []).map((c) => ({ type: c.type, id: fromBase64url(c.id) }))

      const credential = await navigator.credentials.create({ publicKey: options })
      await this.post(this.createUrlValue, {
        clientDataJSON: toBase64url(credential.response.clientDataJSON),
        attestationObject: toBase64url(credential.response.attestationObject)
      })

      window.location.hash = "passkeys"
      window.location.reload()
    } catch (error) {
      this.showError(
        error?.name === "NotAllowedError" ? "No passkey was added. The prompt was closed or timed out."
          : error?.name === "InvalidStateError" ? "This device already has a passkey for your account."
          : error?.message || "No passkey was added."
      )
      this.buttonTarget.disabled = false
      this.buttonTarget.innerHTML = label
    }
  }

  async post(url, body = {}) {
    const token = document.querySelector("meta[name='csrf-token']")?.content
    const response = await fetch(url, {
      method: "POST",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json", Accept: "application/json", "X-CSRF-Token": token },
      body: JSON.stringify(body)
    })
    const json = await response.json().catch(() => ({}))
    if (!response.ok) throw new Error(json.error || "Something went wrong. Please try again.")
    return json
  }

  showError(message) {
    this.errorTarget.textContent = message
    this.errorTarget.hidden = !message
  }
}

function fromBase64url(text) {
  let s = text.replace(/-/g, "+").replace(/_/g, "/")
  while (s.length % 4) s += "="
  return Uint8Array.from(atob(s), (c) => c.charCodeAt(0))
}

function toBase64url(buffer) {
  let binary = ""
  new Uint8Array(buffer).forEach((b) => { binary += String.fromCharCode(b) })
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "")
}
