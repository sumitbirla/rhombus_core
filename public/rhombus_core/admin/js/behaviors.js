// Page-wide behaviours keyed off class names and ids that many admin views
// already use, so the views need no data-controller markup for them.
import * as dates from "admin/enhance/dates"
import * as select from "admin/enhance/select"
import * as responsiveTables from "admin/enhance/responsive_tables"
import * as lightbox from "admin/enhance/lightbox"
import * as ckfinder from "admin/enhance/ckfinder"
import * as sortableTables from "admin/enhance/sortable_tables"
import * as sparklines from "admin/enhance/sparklines"
import * as rowActions from "admin/enhance/row_actions"

const enhancers = [dates, select, responsiveTables, lightbox, ckfinder, sortableTables, sparklines, rowActions]

// Applies every enhancer to `root`; call again for HTML added to the page later.
export function enhance(root = document) {
  for (const enhancer of enhancers) {
    try {
      const result = enhancer.enhance(root)
      result?.catch?.((error) => console.error(error))
    } catch (error) {
      console.error(error)
    }
  }
}
window.adminEnhance = enhance

// Fields whose change submits a form marked data-autosubmit; text fields are
// left out so typing doesn't submit.
const AUTOSUBMIT_FIELDS = "select, input[type=checkbox], input[type=radio]"

document.addEventListener("change", (event) => {
  const target = event.target

  // "Select all" check box (#chkAll) for the .multiselect boxes in a list;
  // a checked row gets the .highlight class.
  if (target.id === "chkAll") {
    document.querySelectorAll("input.multiselect").forEach((box) => {
      box.checked = target.checked
      box.dispatchEvent(new Event("change", { bubbles: true }))
    })
  }

  if (target.matches("input.multiselect")) {
    target.closest("tr")?.classList.toggle("highlight", target.checked)
  }

  // <input type="checkbox" data-check-all="selector">: checks or clears every box it selects.
  if (target.matches("[data-check-all]")) {
    document.querySelectorAll(target.dataset.checkAll).forEach((box) => {
      box.checked = target.checked
    })
  }

  // data-autosubmit on a form (any select or check box in it) or on one field.
  const form = target.form
  if (form && (target.matches("[data-autosubmit]") ||
               (form.matches("[data-autosubmit]") && target.matches(AUTOSUBMIT_FIELDS)))) {
    form.requestSubmit()
  }

  // <select data-navigate>: each option's value is a URL to go to.
  if (target.matches("select[data-navigate]") && target.value) {
    window.location.assign(target.value)
  }

  if (target.matches("select[data-switch-next]")) switchNext(target)

  // data-clear-siblings: choosing a value in one of these fields clears the
  // others beside it, so only one of them is ever sent.
  if (target.matches("[data-clear-siblings]") && target.value !== "") {
    for (const sibling of target.parentElement.children) {
      if (sibling !== target && sibling.matches("[data-clear-siblings]")) sibling.value = ""
    }
  }

  if (target.id) updateDependents(target)

  // <select data-copy-to="selector">: copies the chosen value into those fields.
  if (target.matches("[data-copy-to]")) {
    document.querySelectorAll(target.dataset.copyTo).forEach((field) => { field.value = target.value })
  }

  // <input data-slug-from="#name">: filled from #name, if still empty, when #name changes.
  if (target.id) {
    document.querySelectorAll(`[data-slug-from="#${CSS.escape(target.id)}"]`).forEach((slug) => {
      if (slug.value === "") slug.value = slugify(target.value)
    })
  }
})

function slugify(text) {
  return text.toLowerCase().replace(/['’]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "")
}

// <tag data-show-when="#field">: shown only while #field is checked (a check
// box) or, for other fields, while its value equals data-show-value, or
// differs from data-hide-value; with neither, while it has any value.
function updateDependents(field) {
  document.querySelectorAll(`[data-show-when="#${CSS.escape(field.id)}"]`).forEach((element) => {
    let visible
    if (field.type === "checkbox" || field.type === "radio") {
      visible = field.checked
    } else if (element.hasAttribute("data-show-value")) {
      visible = field.value === element.dataset.showValue
    } else if (element.hasAttribute("data-hide-value")) {
      visible = field.value !== element.dataset.hideValue
    } else {
      visible = field.value !== ""
    }
    element.hidden = !visible
  })
}

// <select data-switch-next>: in the element after the select's parent (the
// next table cell or column), only the children whose class names include
// the selected value are shown.
function switchNext(select) {
  const panels = select.parentElement.nextElementSibling
  if (!panels) return
  for (const child of panels.children) {
    child.hidden = !(select.value && child.classList.contains(select.value))
  }
}

function initDependents(root) {
  root.querySelectorAll("select[data-switch-next]").forEach(switchNext)

  const ids = new Set()
  root.querySelectorAll("[data-show-when]").forEach((element) => ids.add(element.dataset.showWhen))
  ids.forEach((selector) => {
    const field = document.querySelector(selector)
    if (field) updateDependents(field)
  })
}

document.addEventListener("click", (event) => {
  // data-remove-row: hides the row (data-remove-row="selector", default "tr")
  // and sets its _destroy field, for nested-attribute rows in a form.
  const remover = event.target.closest("[data-remove-row]")
  if (remover) {
    event.preventDefault()
    const row = remover.closest(remover.dataset.removeRow || "tr")
    if (row) {
      const destroy = row.querySelector("input.destroy, input[name$='[_destroy]']")
      if (destroy) destroy.value = "true"
      row.hidden = true
    }
  }

  // data-restore-row="#row": shows that row again and clears its _destroy field.
  const restorer = event.target.closest("[data-restore-row]")
  if (restorer) {
    event.preventDefault()
    const row = document.querySelector(restorer.dataset.restoreRow)
    if (row) {
      const destroy = row.querySelector("input.destroy, input[name$='[_destroy]']")
      if (destroy) destroy.value = "false"
      row.hidden = false
      row.querySelectorAll("select[data-switch-next]").forEach(switchNext)
    }
  }

  // data-toggle-sibling="selector": shows or hides the siblings it selects.
  const toggler = event.target.closest("[data-toggle-sibling]")
  if (toggler) {
    event.preventDefault()
    for (const sibling of toggler.parentElement.children) {
      if (sibling !== toggler && sibling.matches(toggler.dataset.toggleSibling)) sibling.hidden = !sibling.hidden
    }
  }

  // data-copy-fields="shipping_:billing_": copies every field whose id starts
  // with the first prefix into the field with the second prefix and the same
  // rest of the id (order_shipping_city -> order_billing_city).
  const copier = event.target.closest("[data-copy-fields]")
  if (copier) {
    event.preventDefault()
    const [from, to] = copier.dataset.copyFields.split(":")
    document.querySelectorAll(`[id^="${CSS.escape(from)}"]`).forEach((source) => {
      const target = document.getElementById(to + source.id.slice(from.length))
      if (target) target.value = source.value
    })
  }

  // data-set-field="#field=value" on a submit button: sets that field first,
  // e.g. a hidden flag that says which of several buttons was pressed.
  const setter = event.target.closest("[data-set-field]")
  if (setter) {
    const [selector, ...rest] = setter.dataset.setField.split("=")
    document.querySelectorAll(selector).forEach((field) => { field.value = rest.join("=") })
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
  enhance(document)
  initDependents(document)
  document.querySelectorAll("form.simple_form2").forEach(trackChanges)

  // [data-autoselect]: focus the field and select its text; [data-autofocus]:
  // just focus it (the layout's search box has the autofocus attribute).
  const autoselect = document.querySelector("[data-autoselect]")
  const autofocus = document.querySelector("[data-autofocus]")
  if (autoselect) {
    autoselect.focus()
    autoselect.select?.()
  } else if (autofocus) {
    autofocus.focus()
  }
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", init)
} else {
  init()
}
