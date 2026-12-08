import { Controller } from "@hotwired/stimulus"

// "Sign in with a passkey" on admin/sessions/new. Asks the browser for a
// WebAuthn assertion against the session's challenge and posts it, base64
// encoded, to /admin/passkey_login through the hidden form target.
export default class extends Controller {
  static targets = ["form", "button"]
  static values = { challenge: String, rpId: String }

  async signIn() {
    const original = this.buttonTarget.innerHTML
    this.buttonTarget.disabled = true
    this.buttonTarget.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Signing in…'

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
      // Cancelled or timed out: the challenge is single-use, so reload for a new one.
      window.location.reload()
      return
    }

    if (!assertion) {
      this.buttonTarget.disabled = false
      this.buttonTarget.innerHTML = original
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
