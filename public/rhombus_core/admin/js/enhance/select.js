// Tom Select (replaces Chosen and bootstrap-tagsinput):
//
//   select.chosen-select, select[data-searchable]  searchable drop-down
//   input[data-role=tagsinput]                     comma-separated tag list (as: :tags)
//
// Loaded only on pages that have one of these.
import { loadScript, loadStyle } from "admin/lazy"

const TOM_SELECT_JS = "https://cdn.jsdelivr.net/npm/tom-select@2.7.0/dist/js/tom-select.complete.min.js"
const TOM_SELECT_CSS = "https://cdn.jsdelivr.net/npm/tom-select@2.7.0/dist/css/tom-select.bootstrap5.min.css"

const SELECTS = "select.chosen-select, select[data-searchable]"
const TAGS = "input[data-role=tagsinput]"

export async function enhance(root = document) {
  const selects = [...root.querySelectorAll(SELECTS)].filter((el) => !el.tomselect)
  const tags = [...root.querySelectorAll(TAGS)].filter((el) => !el.tomselect)
  if (selects.length === 0 && tags.length === 0) return

  await Promise.all([loadScript(TOM_SELECT_JS), loadStyle(TOM_SELECT_CSS)])

  selects.forEach((select) => {
    const settings = {
      allowEmptyOption: true,
      maxOptions: null,
      plugins: select.multiple ? ["remove_button"] : []
    }
    // Chosen's disable_search_threshold: 10 — short lists need no search box.
    // (Only set the key when disabling: an undefined value would override
    // Tom Select's default search input too.)
    if (select.options.length < 10) settings.controlInput = null
    new window.TomSelect(select, settings)
  })

  tags.forEach((input) => {
    new window.TomSelect(input, {
      create: true,
      createOnBlur: true,
      delimiter: ",",
      persist: false,
      plugins: ["remove_button"]
    })
  })
}
