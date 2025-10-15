// Chave para identificar os dados salvos pela aplicacao no navegador
const STORAGE_KEY = "prompt-storage"

// Estado para carregar os prompts salvos e exibir
const state = {
  prompts: [],
  selectedId: null,
}

// Selectores para elementos editáveis e seus wrappers
const elements = {
  title: document.getElementById("prompt-title"),
  content: document.getElementById("prompt-content"),
  titleWrapper: document.getElementById("title-wrapper"),
  contentWrapper: document.getElementById("content-wrapper"),
  btnOpen: document.getElementById("btnOpen"),
  btnCollapse: document.getElementById("btnCollapse"),
  sidebar: document.getElementById("sidebar"),
  btnSave: document.getElementById("btn-save"),
  list: document.getElementById("prompt-list"),
  search: document.getElementById("search-input"),
  btnNew: document.getElementById("btn-new"),
  btnCopy: document.getElementById("btn-copy"),
}

/**
 * Verifica se o elemento editável tem conteúdo (texto não vazio ou quebra) e
 * adiciona ou remove a classe `is-empty` no wrapper correspondente.
 * @param {HTMLElement} element - O elemento editável (contenteditable)
 * @param {HTMLElement} wrapper - O wrapper que receberá/removerá a classe is-empty
 */
function updateEditableWrapperState(element, wrapper) {
  if (!element || !wrapper) return

  // Trim do texto visível (remove espaços e quebras no início/fim)
  const text = element.textContent.replace(/\uFEFF/g, "").trim()

  if (text.length === 0) {
    wrapper.classList.add("is-empty")
  } else {
    wrapper.classList.remove("is-empty")
  }
}

/** Atualiza o estado de todos os wrappers registrados */
function updateAllEditableStates() {
  updateEditableWrapperState(elements.title, elements.titleWrapper)
  updateEditableWrapperState(elements.content, elements.contentWrapper)
}

/**
 * Anexa ouvintes de evento `input` para os elementos editáveis para atualizar
 * seus wrappers em tempo real.
 */
function attachAllEditableHandlers() {
  if (elements.title) {
    elements.title.addEventListener("input", () =>
      updateEditableWrapperState(elements.title, elements.titleWrapper)
    )
    // Também atualiza no blur para garantir que mudanças por paste sejam refletidas
    elements.title.addEventListener("blur", () =>
      updateEditableWrapperState(elements.title, elements.titleWrapper)
    )
    // Prevent white background on paste
    elements.title.addEventListener("paste", handlePaste)
  }

  if (elements.content) {
    elements.content.addEventListener("input", () =>
      updateEditableWrapperState(elements.content, elements.contentWrapper)
    )
    elements.content.addEventListener("blur", () =>
      updateEditableWrapperState(elements.content, elements.contentWrapper)
    )
    // Prevent white background on paste
    elements.content.addEventListener("paste", handlePaste)
  }
}

/**
 * Handles paste events to remove background colors from pasted content
 */
function handlePaste(event) {
  event.preventDefault()
  const clipboardData = event.clipboardData || window.clipboardData
  const html = clipboardData.getData("text/html")
  const text = clipboardData.getData("text/plain")

  if (html) {
    // Sanitize HTML: remove background styles
    const tempDiv = document.createElement("div")
    tempDiv.innerHTML = html

    // Remove background-color, background, and color from all elements
    const allElements = tempDiv.querySelectorAll("*")
    allElements.forEach((el) => {
      el.style.removeProperty("background-color")
      el.style.removeProperty("background")
      el.style.removeProperty("color")
    })
    // Also from the root
    tempDiv.style.removeProperty("background-color")
    tempDiv.style.removeProperty("background")
    tempDiv.style.removeProperty("color")

    // Insert the cleaned HTML using modern API
    const selection = window.getSelection()
    if (selection.rangeCount > 0) {
      const range = selection.getRangeAt(0)
      range.deleteContents()
      const fragment = document.createDocumentFragment()
      while (tempDiv.firstChild) {
        fragment.appendChild(tempDiv.firstChild)
      }
      range.insertNode(fragment)
      range.collapse(false)
    }
  } else {
    // Insert plain text using modern API
    const selection = window.getSelection()
    if (selection.rangeCount > 0) {
      const range = selection.getRangeAt(0)
      range.deleteContents()
      const textNode = document.createTextNode(text)
      range.insertNode(textNode)
      range.setStartAfter(textNode)
      range.collapse(true)
    }
  }
}

const sidebarEl =
  document.getElementById("sidebar") || document.querySelector("aside.sidebar")
let btnOpen = document.getElementById("btnOpen")
let btnCollapse = document.getElementById("btnCollapse")

function openSidebar() {
  if (!elements.sidebar) return
  // Tornar visível
  elements.sidebar.removeAttribute("hidden")
  // Estado visual
  elements.sidebar.classList.add("open")
  elements.sidebar.classList.remove("collapsed")
  // ARIA
  if (elements.btnOpen) elements.btnOpen.setAttribute("aria-expanded", "true")
  if (elements.btnCollapse) elements.btnCollapse.setAttribute("aria-expanded", "true")
}

function closeSidebar() {
  if (!elements.sidebar) return
  // Estado visual
  elements.sidebar.classList.remove("open")
  elements.sidebar.classList.add("collapsed")
  // Esconder
  elements.sidebar.setAttribute("hidden", "")
  // ARIA
  if (elements.btnOpen) elements.btnOpen.setAttribute("aria-expanded", "false")
  if (elements.btnCollapse) elements.btnCollapse.setAttribute("aria-expanded", "false")
}

function ensureSidebarButtons() {
  // Garante btnOpen visível no header principal
  if (!btnOpen) {
    const header = document.querySelector(".main-header") || document.body
    const b = document.createElement("button")
    b.id = "btnOpen"
    b.type = "button"
    b.className = "btn-outline btn"
    b.setAttribute("aria-label", "Abrir menu")
    b.textContent = "Menu"
    if (header.firstChild) header.insertBefore(b, header.firstChild)
    else header.appendChild(b)
    btnOpen = b
  } else {
    const header = document.querySelector(".main-header")
    if (header && !header.contains(btnOpen)) {
      header.insertBefore(btnOpen, header.firstChild)
    }
  }

  // Garante btnCollapse dentro do header da sidebar
  if (!btnCollapse && sidebarEl) {
    let place = sidebarEl.querySelector(".sidebar-header")
    if (!place) {
      place = document.createElement("header")
      place.className = "sidebar-header"
      sidebarEl.insertBefore(place, sidebarEl.firstChild)
    }
    const b = document.createElement("button")
    b.id = "btnCollapse"
    b.type = "button"
    b.className = "btn-outline btn"
    b.setAttribute("aria-label", "Fechar menu")
    b.textContent = "Fechar"
    place.insertBefore(b, place.firstChild)
    btnCollapse = b
  }
}

function initSidebar() {
  if (!sidebarEl) return

  ensureSidebarButtons()

  if (btnOpen) btnOpen.addEventListener("click", openSidebar)
  if (btnCollapse) btnCollapse.addEventListener("click", closeSidebar)

  // Delegação de eventos para capturar cliques nos botões mesmo com elementos internos (img/svg)
  document.addEventListener("click", (e) => {
    const target = e.target.closest(
      "#btnOpen, #btn-open, #btnCollapse, #btn-collapse"
    )
    if (!target) return
    if (target.id === "btnOpen" || target.id === "btn-open") openSidebar()
    else closeSidebar()
  })

  const hidden =
    sidebarEl.hasAttribute("hidden") ||
    getComputedStyle(sidebarEl).display === "none"
  if (hidden) {
    closeSidebar()
  } else {
    openSidebar()
  }
}

function save() {
  const title = elements.title.textContent.trim()
  const content = elements.content.innerHTML.trim()
  const hasContent = elements.content.textContent.trim()

  if (!title || !hasContent) {
    alert("Titulo e conteudo nao podem ser vazios.")
    return
  }

  if (state.selectedId) {
    const existingPrompt = state.prompts.find((p) => p.id === state.selectedId)

    if (existingPrompt) {
      existingPrompt.title = title || "Sem titulo"
      existingPrompt.content = content || "Sem conteudo"
    }
  } else {
    const newPrompt = {
      id: Date.now().toString(36),
      title,
      content,
    }
    state.prompts.unshift(newPrompt)
    state.selectedId = newPrompt.id
  }

  renderList(elements.search.value)
  persist()
  alert("Prompt salvo com sucesso!")
}

function persist() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state.prompts))
  } catch (err) {
    console.log("Erro ao salvar no localStorage:", err)
  }
}

function load() {
  try {
    const storage = localStorage.getItem(STORAGE_KEY)
    state.prompts = storage ? JSON.parse(storage) : []
    state.selectedId = null
  } catch (err) {
    console.log("Erro ao carregar do localStorage:", err)
  }
}

function createPromptItem(prompt) {
  const tmp = document.createElement("div")
  tmp.innerHTML = prompt.content
  return `
 <li class="prompt-item" data-id="${prompt.id}" data-action="select">
   <div class="prompt-item-content">
     <span class="prompt-item-title">${prompt.title}</span>
     <span class="prompt-item-description">${tmp.textContent}</span>
   </div>

   <button class="btn-icon btn-icon-trash" title="Remover" data-action="remove" aria-label="Remover">
     <span class="icon-trash" aria-hidden="true"></span>
   </button>
 </li>
 `
}

function renderList(filterText = "") {
  const filteredPrompts = state.prompts
    .filter((prompt) =>
      prompt.title.toLowerCase().includes(filterText.toLowerCase().trim())
    )
    .map((p) => createPromptItem(p))
    .join("")

  elements.list.innerHTML = filteredPrompts
}

function newPrompt() {
  state.selectedId = null
  elements.title.textContent = ""
  elements.content.innerHTML = ""
  updateAllEditableStates()
  elements.title.focus()
}

function copySelected() {
  try {
    const content = elements.promptContent
    navigator.clipboard.writeText(content.innerText)

    alert("Prompt copiado com sucesso!")
  } catch (error) {
    console.log("Erro ao copiar prompt:", error)
  }
}

// Evento
elements.btnSave.addEventListener("click", save)
elements.btnNew.addEventListener("click", newPrompt)
elements.search.addEventListener("input", function (event) {
  renderList(event.target.value)
})

elements.list.addEventListener("click", function (event) {
  const removeBtn = event.target.closest("[data-action='remove']")
  const item = event.target.closest("[data-id]")

  if (!item) return

  const id = item.getAttribute("data-id")
  state.selectedId = id

  if (removeBtn) {
    state.prompts = state.prompts.filter((p) => p.id !== id)
    renderList(elements.search.value)
    persist()
    return
  }
  if (event.target.closest("[data-action='select']")) {
    const prompt = state.prompts.find((p) => p.id === id)

    if (prompt) {
      elements.title.textContent = prompt.title
      elements.content.innerHTML = prompt.content
      updateAllEditableStates()
    }
  }
})

/** Inicializa os handlers e atualiza o estado inicial */
function init() {
  load()
  renderList("")
  attachAllEditableHandlers()
  updateAllEditableStates()
  initSidebar()
}


// Executa init quando o DOM estiver pronto
if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", init)
} else {
  init()
}

// --- Copy button behavior + feedback ---
const copyButton = document.getElementById("btn-copy")
const srLive = document.getElementById("sr-live")
if (copyButton) {
  copyButton.addEventListener("click", async (e) => {
    // Prefer copiar o conteúdo do prompt; se vazio, copia o título
    const sourceEl =
      elements.content && elements.content.textContent.trim().length > 0
        ? elements.content
        : elements.title

    const textToCopy = sourceEl ? sourceEl.textContent.trim() : ""

    if (!textToCopy) {
      // nada para copiar
      return
    }

    try {
      // Clipboard API moderna
      await navigator.clipboard.writeText(textToCopy)

      // Mostrar feedback visual apenas em caso de sucesso
      copyButton.classList.add("copied")
      // Anunciar para leitores de tela
      if (srLive) srLive.textContent = "Copiado para a área de transferência"

      // Opcional: trocar ícone por um check — procuramos o svg dentro do botão
      const svg = copyButton.querySelector("svg")
      let originalInner = null
      if (svg) {
        originalInner = svg.innerHTML
        svg.innerHTML =
          '<path d="M20 6L9 17l-5-5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" fill="none"/>'
      }

      // Remover estado depois de 1.5s
      setTimeout(() => {
        copyButton.classList.remove("copied")
        if (svg && originalInner !== null) svg.innerHTML = originalInner
      }, 1500)
    } catch (err) {
      // Fallback sem usar APIs depreciadas ou bloqueadas:
      // cria um textarea, seleciona o texto e orienta o usuário a copiar manualmente.
      const ta = document.createElement("textarea")
      ta.value = textToCopy
      ta.setAttribute("readonly", "")
      ta.setAttribute("aria-label", "Selecione e copie o texto")
      // Posiciona dentro da viewport para permitir foco e seleção
      ta.style.position = "fixed"
      ta.style.top = "1px"
      ta.style.left = "1px"
      ta.style.width = "1px"
      ta.style.height = "1px"
      ta.style.opacity = "0.01"
      document.body.appendChild(ta)
      ta.focus()
      ta.select()

      // Aviso para leitores de tela e instrução visual (sem usar APIs depreciadas)
      const combo = "Ctrl+C ou ⌘+C"
      if (srLive) {
        srLive.textContent = `Selecione e pressione ${combo} para copiar`
      }

      // Remover o textarea após alguns segundos
      setTimeout(() => {
        try {
          document.body.removeChild(ta)
        } catch {}
      }, 4000)

      console.warn("Clipboard API indisponível. Solicitando cópia manual.", err)
    }
  })
}
