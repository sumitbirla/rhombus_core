// Replaces lightbox2: a[data-lightbox] opens its href in a Bootstrap modal.
// Links sharing a data-lightbox value form a gallery (arrows / ← →).
// data-title (or the link's title) becomes the caption.

let modal
let state = { links: [], index: 0 }

function build() {
  const element = document.createElement("div")
  element.className = "modal fade admin-lightbox"
  element.tabIndex = -1
  element.setAttribute("aria-label", "Image viewer")
  element.innerHTML = `
    <div class="modal-dialog modal-xl modal-dialog-centered">
      <div class="modal-content">
        <div class="modal-header py-2">
          <span class="admin-lightbox-caption text-truncate"></span>
          <span class="admin-lightbox-count text-body-secondary small ms-auto me-3"></span>
          <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button>
        </div>
        <div class="modal-body p-0 text-center position-relative">
          <img class="admin-lightbox-image" alt="">
          <button type="button" class="admin-lightbox-nav prev" aria-label="Previous image"><i class="fa-solid fa-chevron-left"></i></button>
          <button type="button" class="admin-lightbox-nav next" aria-label="Next image"><i class="fa-solid fa-chevron-right"></i></button>
        </div>
      </div>
    </div>`
  document.body.appendChild(element)

  element.querySelector(".prev").addEventListener("click", () => show(state.index - 1))
  element.querySelector(".next").addEventListener("click", () => show(state.index + 1))
  element.addEventListener("keydown", (event) => {
    if (event.key === "ArrowLeft") show(state.index - 1)
    if (event.key === "ArrowRight") show(state.index + 1)
  })

  return element
}

function show(index) {
  const count = state.links.length
  state.index = (index + count) % count
  const link = state.links[state.index]
  const image = modal.querySelector(".admin-lightbox-image")
  image.src = link.href
  image.alt = link.dataset.title || link.title || ""
  modal.querySelector(".admin-lightbox-caption").textContent = link.dataset.title || link.title || ""
  modal.querySelector(".admin-lightbox-count").textContent = count > 1 ? `${state.index + 1} of ${count}` : ""
  modal.querySelectorAll(".admin-lightbox-nav").forEach((button) => { button.hidden = count < 2 })
}

document.addEventListener("click", (event) => {
  const link = event.target.closest("a[data-lightbox]")
  if (!link || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey) return
  event.preventDefault()

  const group = link.dataset.lightbox
  state.links = [...document.querySelectorAll("a[data-lightbox]")].filter((a) => a.dataset.lightbox === group)
  modal ||= build()
  show(state.links.indexOf(link))
  window.bootstrap.Modal.getOrCreateInstance(modal).show()
})

export function enhance() {}
