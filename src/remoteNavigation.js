/*
 * Navigation à la télécommande (télé) et au clavier.
 *
 *   flèches   → l'élément le plus proche dans cette direction, d'après sa position à l'écran
 *   Entrée    → rien de spécial : les boutons et les liens réagissent déjà à Entrée
 *   précédent → ferme la fenêtre ouverte, sinon appelle onBack (réduire le lecteur, page précédente…)
 *
 * La touche « précédent » dépend de la télé : Échap, Retour arrière, BrowserBack / GoBack,
 * 461 (LG webOS), 10009 (Samsung Tizen), ou l'évènement backButton de Capacitor (appli Android TV).
 *
 * Quand une fenêtre (role="dialog") est ouverte, la navigation reste à l'intérieur.
 * Un élément marqué data-remote-scroll (ex. les paroles) défile avec haut / bas avant de céder le focus.
 */

const FOCUSABLE = [
    'a[href]',
    'button:not([disabled])',
    'input:not([disabled]):not([type="hidden"])',
    'select:not([disabled])',
    'textarea:not([disabled])',
    '[tabindex]:not([tabindex="-1"])',
].join(',')

const DIRECTIONS = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right' }
const BACK_KEYS = ['Escape', 'Backspace', 'BrowserBack', 'GoBack', 'XF86Back']
const BACK_KEY_CODES = [461, 10009]
const TEXT_INPUT_TYPES = ['text', 'search', 'email', 'password', 'url', 'tel']

// déplacement latéral : rester sur la même ligne compte beaucoup plus que pour un déplacement vertical
const OFF_AXIS_WEIGHT = { up: 2, down: 2, left: 5, right: 5 }

let options = { onBack: () => false, contentSelector: null }
let lastRect = null          // position du dernier élément focalisé (s'il disparaît, on repart de là)
let lastPageFocus = null     // dernier élément focalisé hors fenêtre et hors lecteur
let returnFocus = null       // élément à retrouver quand la fenêtre ouverte se ferme
let dispatching = false      // Échap simulé en cours : notre propre écouteur l'ignore


export function isVisible(el) {
    if (!el || !el.isConnected || el.closest('[inert], [aria-hidden="true"]')) return false
    const rect = el.getBoundingClientRect()
    if (rect.width === 0 || rect.height === 0) return false
    return getComputedStyle(el).visibility === 'visible'
}

function openDialog() {
    const dialogs = [...document.querySelectorAll('[role="dialog"], [role="alertdialog"], dialog[open]')].filter(isVisible)
    return dialogs[dialogs.length - 1] || null
}

function candidates(root) {
    return [...root.querySelectorAll(FOCUSABLE)].filter(isVisible)
}

function isTextField(el) {
    if (!el) return false
    if (el.tagName === 'TEXTAREA' || el.isContentEditable) return true
    return el.tagName === 'INPUT' && TEXT_INPUT_TYPES.includes(el.type)
}

// dans un champ texte, gauche / droite déplacent le curseur tant qu'il n'est pas au bord
function caretLetsGo(el, direction) {
    if (!isTextField(el) || direction === 'up' || direction === 'down') return true
    try {
        const { selectionStart: start, selectionEnd: end, value } = el
        if (start === null) return true
        if (start !== end) return false
        return direction === 'left' ? start === 0 : end === value.length
    } catch {
        return true // type sans curseur accessible (ex. email) : on sort du champ
    }
}

function focusElement(el) {
    el.focus({ preventScroll: true, focusVisible: true })
    el.scrollIntoView({ block: 'nearest', inline: 'nearest' })
}

// premier élément utile : dans la fenêtre ouverte, sinon dans le contenu de la page
function defaultTarget(root) {
    const items = candidates(root)
    if (root === document.body && options.contentSelector) {
        const inContent = items.find(el => el.closest(options.contentSelector))
        if (inContent) return inContent
    }
    return items[0] || null
}

// gauche / droite restent sur la même rangée (à une demi-hauteur près) :
// au bout d'une rangée, on ne saute pas vers un élément perdu en haut de l'écran
function sameRow(from, to) {
    const slack = (from.bottom - from.top) / 2
    return to.top < from.bottom + slack && to.bottom > from.top - slack
}

function isAhead(from, to, direction) {
    switch (direction) {
        case 'down': return to.top >= from.bottom - 1
        case 'up': return to.bottom <= from.top + 1
        case 'right': return to.left >= from.right - 1 && sameRow(from, to)
        default: return to.right <= from.left + 1 && sameRow(from, to)
    }
}

function overlapArea(a, b) {
    const w = Math.min(a.right, b.right) - Math.max(a.left, b.left)
    const h = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top)
    return w > 0 && h > 0 ? w * h : 0
}

// repli pour les éléments qui se chevauchent (ex. la miniature du lecteur posée sur la page) :
// on compare les centres
function isAheadByCenter(from, to, direction) {
    if (!overlapArea(from, to)) return false
    const fx = (from.left + from.right) / 2, fy = (from.top + from.bottom) / 2
    const tx = (to.left + to.right) / 2, ty = (to.top + to.bottom) / 2
    switch (direction) {
        case 'down': return ty > fy + 1
        case 'up': return ty < fy - 1
        case 'right': return tx > fx + 1
        default: return tx < fx - 1
    }
}

function distance(from, to, direction) {
    const horizontal = direction === 'left' || direction === 'right'
    const gap = {
        down: to.top - from.bottom,
        up: from.top - to.bottom,
        right: to.left - from.right,
        left: from.left - to.right,
    }[direction]
    const [a1, a2, b1, b2] = horizontal
        ? [from.top, from.bottom, to.top, to.bottom]
        : [from.left, from.right, to.left, to.right]
    const offAxis = Math.max(0, b1 - a2, a1 - b2) // 0 quand les deux éléments sont alignés
    // à égalité : même ligne (centres) pour gauche / droite ; même bord gauche (le début du texte)
    // pour haut / bas, sinon une ligne large viserait l'élément du milieu de la rangée au-dessus
    const shift = horizontal ? Math.abs((a1 + a2) / 2 - (b1 + b2) / 2) : Math.abs(a1 - b1)
    return Math.max(0, gap) + offAxis * OFF_AXIS_WEIGHT[direction] + shift * 0.1
}

function nearest(fromRect, direction, items, exclude) {
    const pick = (test) => {
        let best = null, bestScore = Infinity
        for (const el of items) {
            if (el === exclude) continue
            const rect = el.getBoundingClientRect()
            if (!test(fromRect, rect, direction)) continue
            const score = distance(fromRect, rect, direction)
            if (score < bestScore) { best = el; bestScore = score }
        }
        return best
    }
    return pick(isAhead) || pick(isAheadByCenter)
}

function inPlaceOf(rect, items) {
    let best = null, bestArea = 0
    for (const el of items) {
        const area = overlapArea(rect, el.getBoundingClientRect())
        if (area > bestArea) { best = el; bestArea = area }
    }
    return best
}

function scrollableAncestor(el, direction) {
    for (let node = el; node && node !== document.documentElement; node = node.parentElement) {
        const { overflowY } = getComputedStyle(node)
        if (overflowY !== 'auto' && overflowY !== 'scroll') continue
        const canScroll = direction === 'down'
            ? node.scrollTop + node.clientHeight < node.scrollHeight - 1
            : node.scrollTop > 0
        if (canScroll) return node
    }
    return null
}

function scrollStep(el, direction) {
    if (direction !== 'up' && direction !== 'down') return false
    const scroller = scrollableAncestor(el, direction)
    if (!scroller) return false
    scroller.scrollBy({ top: (direction === 'down' ? 1 : -1) * Math.round(scroller.clientHeight * 0.4) })
    return true
}

function move(direction, event) {
    const dialog = openDialog()
    const root = dialog || document.body
    const active = document.activeElement
    const activeUsable = active && active !== document.body && root.contains(active) && isVisible(active)

    if (activeUsable) {
        if (!caretLetsGo(active, direction)) return // le curseur se déplace dans le champ
        if (active.hasAttribute('data-remote-scroll') && scrollStep(active, direction)) {
            event.preventDefault()
            return
        }
    }

    event.preventDefault()

    // rien de focalisé (début, ou l'élément a disparu) : on repart de sa dernière position
    if (!activeUsable) {
        if (!dialog && returnFocus && isVisible(returnFocus)) {
            focusElement(returnFocus)
            returnFocus = null
            return
        }
        const items = candidates(root)
        // l'élément qui a pris sa place (ex. titre suivant après une suppression), sinon le plus proche
        const target = (!dialog && lastRect && (inPlaceOf(lastRect, items) || nearest(lastRect, direction, items)))
            || defaultTarget(root)
        if (target) focusElement(target)
        return
    }

    const target = nearest(active.getBoundingClientRect(), direction, candidates(root), active)
    if (target) focusElement(target)
    else scrollStep(active, direction) // rien dans cette direction : on montre la suite de la page
}

function back(event) {
    const dialog = openDialog()
    if (dialog) {
        // Échap tapé dans la fenêtre : la fenêtre l'a déjà traité (@keydown.esc)
        if (event && event.key === 'Escape' && dialog.contains(event.target)) return true
        const target = dialog.contains(document.activeElement) ? document.activeElement : dialog
        dispatching = true
        target.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', code: 'Escape', keyCode: 27, bubbles: true, cancelable: true }))
        dispatching = false
        setTimeout(restoreAfterDialog, 0)
        return true
    }
    return options.onBack() === true
}

function restoreAfterDialog() {
    if (openDialog()) return
    const active = document.activeElement
    if (active && active !== document.body && isVisible(active)) return
    if (returnFocus && isVisible(returnFocus)) focusElement(returnFocus)
    returnFocus = null
}

function isBackKey(event) {
    if (BACK_KEY_CODES.includes(event.keyCode)) return true
    if (event.key === 'Backspace') return !isTextField(event.target) // dans un champ, ça efface
    return BACK_KEYS.includes(event.key)
}

function onKeydown(event) {
    if (dispatching || event.defaultPrevented) return
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return

    const direction = DIRECTIONS[event.key]
    if (direction) {
        move(direction, event)
        return
    }

    if (event.key === 'Enter') {
        // une fenêtre s'est ouverte (ex. « toujours là ? ») : Entrée ne doit pas agir derrière elle
        const dialog = openDialog()
        const active = document.activeElement
        if ((dialog && !dialog.contains(active)) || !active || active === document.body) {
            const target = defaultTarget(dialog || document.body)
            if (target) {
                event.preventDefault()
                focusElement(target)
            }
        }
        return
    }

    if (isBackKey(event) && back(event)) event.preventDefault()
}

function onFocusin(event) {
    const el = event.target
    if (!(el instanceof Element)) return
    lastRect = el.getBoundingClientRect()
    const inDialog = el.closest('[role="dialog"], [role="alertdialog"], dialog')
    if (inDialog) {
        const from = event.relatedTarget
        if (from instanceof Element && !inDialog.contains(from)) returnFocus = from
        return
    }
    returnFocus = null // de retour sur la page : la fenêtre est oubliée
    if (!options.playerSelector || !el.closest(options.playerSelector)) lastPageFocus = el
}

/*
 * Le lecteur vient de quitter le plein écran : si le focus y était resté sur un bouton
 * désormais caché, on le rend à l'élément de la page d'où l'on venait (ex. le titre lancé).
 */
export function restorePageFocus() {
    const active = document.activeElement
    if (active && active !== document.body && isVisible(active)) return
    if (lastPageFocus && isVisible(lastPageFocus)) focusElement(lastPageFocus)
}

/*
 * options :
 *   onBack()         : action « précédent » hors fenêtre ; renvoie true si elle a fait quelque chose
 *   contentSelector  : où chercher le premier élément quand rien n'a le focus
 *   playerSelector   : le lecteur, dont les boutons ne comptent pas comme « élément de la page »
 */
export function installRemoteNavigation(userOptions = {}) {
    options = { ...options, ...userOptions }
    document.addEventListener('keydown', onKeydown)
    document.addEventListener('focusin', onFocusin)

    // appli Android TV (Capacitor) avec le plugin App : le bouton retour de la télécommande
    const capacitorApp = window.Capacitor?.Plugins?.App
    if (capacitorApp?.addListener) {
        capacitorApp.addListener('backButton', () => {
            if (!back(null)) capacitorApp.exitApp?.()
        })
    }
}
