import { Controller } from "@hotwired/stimulus"

// The admin login page (admin/sessions/new). A passkey is the main way in;
// "Use email and password instead" swaps in the password form, and "Use a
// passkey instead" swaps back. Browsers without passkeys get the password form.
//
// signIn asks the browser for a WebAuthn assertion against the session's
// challenge and posts it, base64 encoded, to /admin/passkey_login through the
// hidden form target.
export default class extends Controller {
  static targets = ["form", "button", "passkeySection", "passwordSection", "passkeyLink"]
  static values = { challenge: String, rpId: String }

  connect() {
    if (!window.PublicKeyCredential || !navigator.credentials?.get) {
      this.passkeyLinkTarget.hidden = true
      this.showPassword()
    }
  }

  showPassword() {
    this.passkeySectionTarget.hidden = true
    this.passwordSectionTarget.hidden = false
    this.passwordSectionTarget.querySelector("input[type=email]")?.focus()
  }

  showPasskey() {
    this.passwordSectionTarget.hidden = true
    this.passkeySectionTarget.hidden = false
    this.buttonTarget.focus()
  }

  async signIn() {
    const original = this.buttonTarget.innerHTML
    const restore = () => {
      this.buttonTarget.disabled = false
      this.buttonTarget.innerHTML = original
    }
    this.buttonTarget.disabled = true
    this.buttonTarget.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Follow the prompt on your device…'

    let assertion
    try {
      assertion = await navigator.credentials.get({
        publicKey: {
          challenge: Uint8Array.from(this.challengeValue, (c) => c.charCodeAt(0)),
          timeout: 60000,
          rpId: this.rpIdValue,
          userVerification: "preferred",
          allowCredentials: [],
          extensions: {}
        }
      })
    } catch (error) {
      // Cancelled or timed out. The challenge stays valid until the page is
      // reloaded, so the button can simply be used again.
      restore()
      return
    }

    if (!assertion) {
      restore()
      return
    }

    const fields = {
      id: assertion.id,
      authenticatorData: toBase64(assertion.response.authenticatorData),
      clientDataJSON: toBase64(assertion.response.clientDataJSON),
      signature: toBase64(assertion.response.signature),
      userHandle: toBase64(assertion.response.userHandle)
    }
    for (const [name, value] of Object.entries(fields)) {
      this.formTarget.querySelector(`input[name='${name}']`).value = value
    }
    this.formTarget.submit()
  }
}

function toBase64(buffer) {
  if (!buffer) return ""
  const bytes = new Uint8Array(buffer)
  let binary = ""
  for (let i = 0; i < bytes.byteLength; i++) binary += String.fromCharCode(bytes[i])
  return window.btoa(binary)
}
