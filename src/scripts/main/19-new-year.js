/* --- Новорічний сезон: легкий сніг на всіх сторінках і відлік до Нового року на головній.
   Працює з 1 грудня по 14 січня; без анімації при reduced motion; сніг ховається в неактивній вкладці --- */
const NY_SEASON_END_DAY = 14
const NY_FLAKES_DESKTOP = 70
const NY_FLAKES_MOBILE = 35

function nySeason(d) {
	return d.getMonth() === 11 || (d.getMonth() === 0 && d.getDate() <= NY_SEASON_END_DAY)
}

// українські форми: 1 день, 2 дні, 5 днів
function nyPlural(n, one, few, many) {
	const d10 = n % 10, d100 = n % 100
	if (d10 === 1 && d100 !== 11) return one
	if (d10 >= 2 && d10 <= 4 && (d100 < 12 || d100 > 14)) return few
	return many
}
const NY_UNITS = {
	d: ['день', 'дні', 'днів'],
	h: ['година', 'години', 'годин'],
	m: ['хвилина', 'хвилини', 'хвилин'],
	s: ['секунда', 'секунди', 'секунд']
}

function nyCountdown() {
	const box = document.querySelector('[data-ny-timer]')
	if (!box) return
	const section = box.closest('.ny')
	if (!nySeason(new Date())) { if (section) section.hidden = true; return }
	const tiles = box.querySelector('[data-ny-tiles]')
	const hello = box.querySelector('[data-ny-hello]')
	const yearEl = box.querySelector('[data-ny-year]')
	const num = k => box.querySelector('[data-ny="' + k + '"]')
	const unit = k => box.querySelector('[data-ny-u="' + k + '"]')
	let timer = 0
	const tick = () => {
		const now = new Date()
		const target = new Date(now.getMonth() === 11 ? now.getFullYear() + 1 : now.getFullYear(), 0, 1)
		if (yearEl) yearEl.textContent = String(target.getFullYear())
		const left = Math.max(0, Math.floor((target - now) / 1000))
		if (now.getMonth() === 0 || left === 0) {
			tiles.hidden = true
			hello.hidden = false
			box.classList.add('is-done')
			clearInterval(timer)
			return
		}
		const parts = { d: Math.floor(left / 86400), h: Math.floor(left % 86400 / 3600), m: Math.floor(left % 3600 / 60), s: left % 60 }
		Object.keys(parts).forEach(k => {
			const v = k === 'd' ? String(parts[k]) : String(parts[k]).padStart(2, '0')
			const n = num(k)
			if (n.textContent !== v) {
				n.textContent = v
				// легке «перегортання» цифри при зміні
				n.classList.remove('is-flip')
				void n.offsetWidth
				n.classList.add('is-flip')
			}
			unit(k).textContent = T(nyPlural(parts[k], ...NY_UNITS[k]))
		})
	}
	tick()
	timer = setInterval(tick, 1000)
	document.addEventListener('ntu:lang', tick)
}

function nySnow() {
	if (!nySeason(new Date())) return
	if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
	const cv = document.createElement('canvas')
	cv.className = 'ny-snow'
	cv.setAttribute('aria-hidden', 'true')
	document.body.appendChild(cv)
	const ctx = cv.getContext('2d')
	const n = innerWidth < 700 ? NY_FLAKES_MOBILE : NY_FLAKES_DESKTOP
	let w = 0, h = 0, raf = 0
	const resize = () => { w = cv.width = innerWidth; h = cv.height = innerHeight }
	resize()
	addEventListener('resize', resize)
	const flakes = Array.from({ length: n }, () => ({ x: Math.random() * w, y: Math.random() * h, r: 1 + Math.random() * 2.4, s: 0.3 + Math.random() * 0.9, p: Math.random() * 6 }))
	const frame = () => {
		ctx.clearRect(0, 0, w, h)
		ctx.fillStyle = document.documentElement.dataset.theme === 'dark' ? 'rgba(255,255,255,.75)' : 'rgba(150,190,235,.8)'
		ctx.beginPath()
		for (const f of flakes) {
			f.y += f.s
			f.p += 0.01
			f.x += Math.sin(f.p) * 0.4
			if (f.y > h + 4) { f.y = -4; f.x = Math.random() * w }
			ctx.moveTo(f.x, f.y)
			ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2)
		}
		ctx.fill()
		raf = requestAnimationFrame(frame)
	}
	raf = requestAnimationFrame(frame)
	document.addEventListener('visibilitychange', () => {
		cancelAnimationFrame(raf)
		if (!document.hidden) raf = requestAnimationFrame(frame)
	})
}

document.addEventListener('DOMContentLoaded', () => {
	if (nySeason(new Date())) document.documentElement.classList.add('ny-season')
	nyCountdown()
	nySnow()
})
