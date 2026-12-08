// Loads a classic script or stylesheet once, on demand, so pages that don't
// need a library don't pay for it.
const loaded = new Map()

export function loadScript(url) {
  if (!loaded.has(url)) {
    loaded.set(url, new Promise((resolve, reject) => {
      const script = document.createElement("script")
      script.src = url
      script.onload = resolve
      script.onerror = () => reject(new Error(`Failed to load ${url}`))
      document.head.appendChild(script)
    }))
  }
  return loaded.get(url)
}

export function loadStyle(url) {
  if (!loaded.has(url)) {
    loaded.set(url, new Promise((resolve, reject) => {
      const link = document.createElement("link")
      link.rel = "stylesheet"
      link.href = url
      link.onload = resolve
      link.onerror = () => reject(new Error(`Failed to load ${url}`))
      // Before admin.css, so the admin theme can override the library's look.
      const theme = document.querySelector('link[href*="/css/admin.css"]')
      theme ? theme.before(link) : document.head.appendChild(link)
    }))
  }
  return loaded.get(url)
}
