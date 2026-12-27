/* Header search (partials/search.html): panel under the header, animated placeholder that types and erases
   example queries, results from assets/data/ai-index.json (every page section) plus the menu links. */
const SEARCH_HINTS = ['гуртожиток', 'екзамени', 'конспекти', 'рейтинг викладачів', 'як вступити', 'маркет', 'вакансії', 'спорт']
const SEARCH_MAX = 8
const SEARCH_TYPE_MS = 85
const SEARCH_HOLD_MS = 1600

// types SEARCH_HINTS into el one by one while alive() is true; returns the first timer id
function searchTyper(el, alive) {
	let h = 0, i = 0, dir = 1, timer = 0
	const step = () => {
		if (!alive()) return
		const word = T(SEARCH_HINTS[h])
		i += dir
		el.textContent = T('Шукати') + ' «' + word.slice(0, i) + '»'
		let wait = SEARCH_TYPE_MS
		if (dir > 0 && i >= word.length) { dir = -1; wait = SEARCH_HOLD_MS }
		else if (dir < 0 && i <= 0) { dir = 1; h = (h + 1) % SEARCH_HINTS.length; wait = 300 }
		timer = setTimeout(step, wait)
	}
	step()
	return timer
}

function initSiteSearch() {
	const box = document.getElementById('siteSearch')
	const openBtn = document.querySelector('[data-search-open]')
	if (!box || !openBtn) return
	const input = box.querySelector('[data-search-input]')
	const ph = box.querySelector('[data-search-ph]')
	const list = box.querySelector('[data-search-list]')
	const label = box.querySelector('[data-search-label]')
	let index = null
	let loading = null
	let phTimer = 0 // run counter of the placeholder typer

	const norm = s => String(s || '').toLowerCase().replace(/[’'`ʼ]/g, '').replace(/\s+/g, ' ').trim()
	const menuLinks = () => {
		const seen = new Set()
		return [...document.querySelectorAll('.header .mega a[href]')]
			.filter(a => !a.classList.contains('mega__all'))
			.map(a => ({ u: a.getAttribute('href'), t: (a.querySelector('span') || a).textContent.trim(), chat: a.hasAttribute('data-open-chat') }))
			.filter(l => l.t && !seen.has(l.u + l.t) && seen.add(l.u + l.t))
	}
	const load = () => loading || (loading = fetch('assets/data/ai-index.json').then(r => r.ok ? r.json() : { pages: [] })
		.then(d => { index = d.pages || []; return index }, () => { index = []; return index }))

	function item(l) {
		const li = document.createElement('li')
		const a = document.createElement('a')
		a.href = l.u
		if (l.chat) a.setAttribute('data-open-chat', '')
		const b = document.createElement('strong')
		b.textContent = l.t
		a.appendChild(b)
		if (l.p) {
			const s = document.createElement('span')
			s.textContent = l.p
			a.appendChild(s)
		}
		a.addEventListener('click', () => close(true))
		li.appendChild(a)
		return li
	}
	function render(q) {
		list.textContent = ''
		const words = norm(q).split(' ').filter(Boolean)
		if (!words.length) {
			label.textContent = T('Швидкі посилання')
			menuLinks().slice(0, SEARCH_MAX).forEach(l => list.appendChild(item(l)))
			return
		}
		const score = l => {
			const head = norm(l.t), body = norm(l.x || ''), page = norm(l.p || '')
			let sc = 0
			for (const w of words) {
				if (head.includes(w)) sc += 3
				else if (page.includes(w)) sc += 2
				else if (body.includes(w)) sc += 1
				else return 0
			}
			return sc
		}
		const seen = new Set()
		const found = menuLinks().map(l => { const sc = score(l); return { ...l, s: sc ? sc + 1 : 0 } }).concat((index || []).map(l => ({ ...l, s: score(l) })))
			.filter(l => l.s > 0 && !seen.has(l.u) && seen.add(l.u))
			.sort((a, b) => b.s - a.s)
			.slice(0, SEARCH_MAX)
		label.textContent = found.length ? T('Результати') : T('Нічого не знайдено')
		found.forEach(l => list.appendChild(item(l)))
	}

	// placeholder that types an example, holds it, erases it and moves to the next one
	// (always animated: it is the point of this search; the movement is small)
	function typeHints() {
		const gen = ++phTimer // a new run makes the old loop stop at its next step
		searchTyper(ph, () => !box.hidden && gen === phTimer)
	}
	const syncPh = () => { ph.hidden = !!input.value }

	function open() {
		box.hidden = false
		openBtn.setAttribute('aria-expanded', 'true')
		document.documentElement.classList.add('search-open')
		requestAnimationFrame(() => box.classList.add('is-open'))
		input.value = ''
		syncPh()
		render('')
		typeHints()
		load().then(() => { if (input.value) render(input.value) })
		setTimeout(() => input.focus({ preventScroll: true }), 30)
	}
	function close(noFocus) {
		if (box.hidden) return
		phTimer++
		box.classList.remove('is-open')
		box.hidden = true
		openBtn.setAttribute('aria-expanded', 'false')
		document.documentElement.classList.remove('search-open')
		if (noFocus !== true) openBtn.focus()
	}
	openBtn.addEventListener('click', () => (box.hidden ? open() : close()))
	// big search pill on the home page: same hints, opens the header search
	document.querySelectorAll('[data-search-hero]').forEach(pill => {
		const txt = pill.querySelector('[data-search-hero-text]')
		if (txt) searchTyper(txt, () => document.body.contains(pill))
		pill.addEventListener('click', e => { e.stopPropagation(); if (box.hidden) open() })
	})
	box.querySelector('[data-search-close]').addEventListener('click', () => close())
	input.addEventListener('input', () => { syncPh(); render(input.value) })
	box.querySelector('[data-search-form]').addEventListener('submit', e => {
		e.preventDefault()
		const first = list.querySelector('a')
		if (first) first.click()
	})
	document.addEventListener('keydown', e => {
		if (e.key === 'Escape' && !box.hidden) close()
		if (e.key === '/' && box.hidden && !/^(INPUT|TEXTAREA|SELECT)$/.test((document.activeElement || {}).tagName || '') && !(document.activeElement || {}).isContentEditable) { e.preventDefault(); open() }
	})
	document.addEventListener('click', e => { if (!box.hidden && !box.contains(e.target) && !openBtn.contains(e.target)) close(true) })
}

document.addEventListener('DOMContentLoaded', initSiteSearch)
