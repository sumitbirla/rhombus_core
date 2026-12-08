// Page-wide behaviours keyed off class names and ids that many admin views
// already use, so the views need no data-controller markup for them.

// "Select all" check box (#chkAll) for the .multiselect boxes in a list;
// a checked row gets the .highlight class.
document.addEventListener("change", (event) => {
  const target = event.target

  if (target.id === "chkAll") {
    document.querySelectorAll("input.multiselect").forEach((box) => {
      box.checked = target.checked
      box.dispatchEvent(new Event("change", { bubbles: true }))
    })
  }

  if (target.matches("input.multiselect")) {
    target.closest("tr")?.classList.toggle("highlight", target.checked)
  }
})

// form.simple_form2: the submit button stays disabled until something changes.
function serialize(form) {
  return new URLSearchParams(new FormData(form)).toString()
}

function trackChanges(form) {
  const initial = serialize(form)
  const buttons = () => form.querySelectorAll("input[type=submit], button[type=submit], button:not([type])")
  const update = () => {
    const unchanged = serialize(form) === initial
    buttons().forEach((button) => { button.disabled = unchanged })
  }
  form.addEventListener("input", update)
  form.addEventListener("change", update)
  update()
}

function init() {
  document.querySelectorAll("form.simple_form2").forEach(trackChanges)
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", init)
} else {
  init()
}
