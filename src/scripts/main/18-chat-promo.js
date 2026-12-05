/* --- Головна: промо чату. Анімація стартує, коли секція з'являється на екрані;
   макет чату нахиляється за курсором (лише миша, вимкнено при reduced motion) --- */
function initChatPromo() {
	const box = document.querySelector('[data-chatp]')
	if (!box) return
	const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
	if (reduce || !('IntersectionObserver' in window)) { box.classList.add('is-in'); return }
	const io = new IntersectionObserver(entries => {
		if (entries.some(en => en.isIntersecting)) { box.classList.add('is-in'); io.disconnect() }
	}, { threshold: 0.25 })
	io.observe(box)

	const stage = box.querySelector('[data-chatp-tilt]')
	if (!stage) return
	const MAX_X = 8, MAX_Y = 10, SHIFT = 2
	const set = (rx, ry) => {
		stage.style.setProperty('--rx', rx.toFixed(2) + 'deg')
		stage.style.setProperty('--ry', ry.toFixed(2) + 'deg')
		stage.style.setProperty('--bx', (-ry * SHIFT).toFixed(1) + 'px')
		stage.style.setProperty('--by', (rx * SHIFT).toFixed(1) + 'px')
	}
	stage.addEventListener('pointermove', e => {
		if (e.pointerType !== 'mouse') return
		const r = stage.getBoundingClientRect()
		const px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height
		set((0.5 - py) * MAX_X, (px - 0.5) * MAX_Y)
	})
	stage.addEventListener('pointerleave', () => set(0, 0))
}

document.addEventListener('DOMContentLoaded', initChatPromo)
