// Replaces jquery-ujs (rails.js) for the attributes Rails helpers generate:
//
//   link_to ..., method: :delete     -> a[data-method]  submits a hidden form
//   data: { confirm: "Sure?" }       -> [data-confirm]  asks before going on
//   data: { disable_with: "..." }    -> [data-disable-with] on submit
//
// data-remote (remote: true) is not supported; no admin view uses it.

function csrf() {
  const param = document.querySelector('meta[name="csrf-param"]')?.content
  const token = document.querySelector('meta[name="csrf-token"]')?.content
  return param && token ? { param, token } : null
}

function confirmed(element) {
  const message = element.getAttribute("data-confirm")
  return !message || window.confirm(message)
}

function submitWithMethod(link) {
  const method = (link.getAttribute("data-method") || "get").toLowerCase()
  const form = document.createElement("form")
  form.method = method === "get" ? "get" : "post"
  form.action = link.getAttribute("href")
  form.style.display = "none"
  if (link.target) form.target = link.target

  const add = (name, value) => {
    const input = document.createElement("input")
    input.type = "hidden"
    input.name = name
    input.value = value
    form.appendChild(input)
  }

  if (method !== "get") {
    add("_method", method)
    const token = csrf()
    if (token) add(token.param, token.token)
  }

  document.body.appendChild(form)
  form.submit()
}

function disable(element) {
  const text = element.getAttribute("data-disable-with")
  if (text == null) return
  if (element.tagName === "INPUT") {
    element.value = text
  } else {
    element.innerHTML = text
  }
  element.classList.add("disabled")
  // Disable after the click/submit has run, so a submit button still sends its name/value.
  setTimeout(() => { element.disabled = true }, 0)
}

document.addEventListener("click", (event) => {
  if (event.defaultPrevented || event.button !== 0) return
  const element = event.target.closest("a[data-method], a[data-confirm], button[data-confirm], input[type=submit][data-confirm], a[data-disable-with]")
  if (!element) return

  if (!confirmed(element)) {
    event.preventDefault()
    event.stopImmediatePropagation()
    return
  }

  if (element.matches("a[data-method]")) {
    event.preventDefault()
    submitWithMethod(element)
  }

  if (element.matches("a[data-disable-with]")) disable(element)
}, true)

document.addEventListener("submit", (event) => {
  const form = event.target
  if (form.matches("form[data-confirm]") && !confirmed(form)) {
    event.preventDefault()
    return
  }

  // Let page scripts cancel the submission before buttons are disabled.
  setTimeout(() => {
    if (event.defaultPrevented) return
    form.querySelectorAll("[data-disable-with]").forEach(disable)
  }, 0)
})
