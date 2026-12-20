/* --- Блок Instagram: пости згорнуті під кнопкою; при першому розгортанні вантажимо embed.js Instagram
   (лайки й коментарі в пості Instagram показує наживо при кожному завантаженні) --- */
const IG_EMBED_SRC = 'https://www.instagram.com/embed.js'

function igLoadEmbeds() {
	if (window.instgrm && window.instgrm.Embeds) { window.instgrm.Embeds.process(); return }
	if (document.querySelector('script[data-ig-embed]')) return
	const s = document.createElement('script')
	s.src = IG_EMBED_SRC
	s.async = true
	s.dataset.igEmbed = '1'
	document.body.appendChild(s)
}

function initIgPosts() {
	const box = document.querySelector('[data-ig]')
	if (!box) return
	const btn = box.querySelector('[data-ig-toggle]')
	const label = box.querySelector('[data-ig-label]')
	const drop = box.querySelector('[data-ig-drop]')
	let loaded = false
	// згорнуті пости не потрапляють у Tab-навігацію
	drop.inert = true
	btn.addEventListener('click', () => {
		const open = btn.getAttribute('aria-expanded') !== 'true'
		btn.setAttribute('aria-expanded', open ? 'true' : 'false')
		box.classList.toggle('is-open', open)
		drop.inert = !open
		label.textContent = T(open ? 'Згорнути' : 'Натисни, щоб подивитися пости')
		if (open && !loaded) { loaded = true; igLoadEmbeds() }
		if (open) setTimeout(() => drop.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'nearest' }), 250)
	})
}

document.addEventListener('DOMContentLoaded', initIgPosts)
