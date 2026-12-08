// CKFinder 3, loaded from the host app's /ckfinder3/ only on pages that use it.
//
//   <button data-file-popup="field_id">  chooses a file into #field_id
//   <div id="x" data-ckfinder-widget="connector URL">  embeds the file manager
import { loadScript } from "admin/lazy"

const SCRIPT = "/ckfinder3/ckfinder.js"

// CKFinder's URLs start with /userfiles; fields store the path after it.
const PREFIX = "/userfiles".length

function load() {
  return loadScript(SCRIPT).then(() => window.CKFinder)
}

function choose(fieldId) {
  load().then((CKFinder) => {
    CKFinder.modal({
      chooseFiles: true,
      onInit(finder) {
        const set = (url) => { document.getElementById(fieldId).value = url.substring(PREFIX) }
        finder.on("files:choose", (event) => set(event.data.files.first().getUrl()))
        finder.on("file:choose:resizedImage", (event) => set(event.data.resizedUrl))
      }
    })
  }).catch((error) => {
    console.error(error)
    alert("The file manager (CKFinder) is not available on this site.")
  })
}

document.addEventListener("click", (event) => {
  const button = event.target.closest("[data-file-popup]")
  if (!button) return
  event.preventDefault()
  choose(button.dataset.filePopup)
})

export function enhance(root) {
  const widgets = root.querySelectorAll("[data-ckfinder-widget]:not([data-ckfinder-ready])")
  if (widgets.length === 0) return
  return load().then((CKFinder) => {
    widgets.forEach((element) => {
      element.dataset.ckfinderReady = ""
      CKFinder.widget(element.id, { connectorPath: element.dataset.ckfinderWidget })
    })
  })
}
