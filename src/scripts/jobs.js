/* Дошка вакансій (work.html): робота, стажування, підробіток і проєкти від студентів і роботодавців.
   Дані: jobs/{id} = {u, n, ti, co?, ty: job|intern|part|project, fmt?: office|remote|hybrid, city?, sal?, d, ct, ts}.
   Читати може будь-хто; додає користувач з підтвердженою поштою; видаляє автор або супер адмін.
   Оголошення показується 60 днів від ts. */
;(function () {
	'use strict'
	var A = window.NTU_AUTH
	var box = document.querySelector('[data-jobs]')
	if (!A || !box) return
	var LIFE = 60 * 24 * 3600 * 1000
	var POLL_MS = 60000
	var MAX_OWN = 5
	var TYPES = { job: 'Робота', intern: 'Стажування', part: 'Підробіток', project: 'Проєкт' }
	var FORMATS = { office: 'В офісі', remote: 'Віддалено', hybrid: 'Гібрид' }
	var ICONS = { job: 'briefcase', intern: 'rocket', part: 'hot_beverage', project: 'puzzle_piece' }
	function t(s) { return typeof T === 'function' ? T(s) : s }
	function el(tag, cls, text) {
		var e = document.createElement(tag)
		if (cls) e.className = cls
		if (text != null) e.textContent = text
		return e
	}
	var list = box.querySelector('[data-jobs-list]')
	var q = box.querySelector('[data-jobs-q]')
	var count = box.querySelector('[data-jobs-count]')
	var chips = box.querySelectorAll('[data-jobs-ty]')
	var modal = document.getElementById('jobModal')
	var form = modal && modal.querySelector('[data-jobs-form]')
	var gate = modal && modal.querySelector('[data-jobs-gate]')
	var note = modal && modal.querySelector('[data-jobs-note]')
	var all = [], ty = '', admin = false

	function ago(ts) {
		var d = Math.max(0, Math.floor((Date.now() - ts) / 86400000))
		return d === 0 ? t('сьогодні') : d === 1 ? t('вчора') : d + ' ' + t('дн. тому')
	}
	/* контакт: посилання, @нік у Telegram, пошта або просто текст (завжди як текст, без HTML) */
	function contactNode(ct) {
		var s = String(ct || '').trim()
		var a = el('a', 'btn btn-primary job__go', t('Відгукнутися'))
		if (/^https?:\/\/\S+$/i.test(s)) { a.href = s; a.target = '_blank'; a.rel = 'noopener noreferrer nofollow ugc'; return a }
		if (/^@[A-Za-z0-9_]{5,32}$/.test(s)) { a.href = 'https://t.me/' + s.slice(1); a.target = '_blank'; a.rel = 'noopener noreferrer nofollow'; return a }
		if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s)) { a.href = 'mailto:' + s; return a }
		return el('span', 'job__ct', t('Контакт') + ': ' + s)
	}
	function card(j) {
		var c = el('article', 'job')
		var ic = el('img', 'job__ic')
		ic.src = 'assets/art/' + (ICONS[j.ty] || 'briefcase') + '.png'
		ic.alt = ''
		ic.width = 56
		ic.height = 56
		ic.loading = 'lazy'
		c.appendChild(ic)
		var main = el('div', 'job__main')
		var tags = el('p', 'job__tags')
		tags.appendChild(el('span', 'job__tag job__tag--' + j.ty, t(TYPES[j.ty] || 'Робота')))
		if (j.fmt && FORMATS[j.fmt]) tags.appendChild(el('span', 'job__tag', t(FORMATS[j.fmt])))
		if (j.city) tags.appendChild(el('span', 'job__tag', j.city))
		main.appendChild(tags)
		main.appendChild(el('h3', 'job__ti', j.ti))
		var meta = [j.co, j.sal].filter(Boolean).join(' · ')
		if (meta) main.appendChild(el('p', 'job__meta', meta))
		var d = el('p', 'job__d', j.d)
		main.appendChild(d)
		if (j.d.length > 180) {
			d.classList.add('is-cut')
			var more = el('button', 'job__more', t('Детальніше'))
			more.type = 'button'
			more.addEventListener('click', function () { d.classList.toggle('is-cut'); more.textContent = d.classList.contains('is-cut') ? t('Детальніше') : t('Згорнути') })
			main.appendChild(more)
		}
		var foot = el('div', 'job__foot')
		foot.appendChild(contactNode(j.ct))
		foot.appendChild(el('small', 'job__by', j.n + ' · ' + ago(j.ts)))
		if (A.user && (A.user.uid === j.u || admin)) {
			var del = el('button', 'job__del', t('Видалити'))
			del.type = 'button'
			del.addEventListener('click', function () { remove(j, del) })
			foot.appendChild(del)
		}
		main.appendChild(foot)
		c.appendChild(main)
		return c
	}
	function render() {
		var s = (q.value || '').trim().toLowerCase()
		var shown = all.filter(function (j) {
			if (ty && j.ty !== ty) return false
			return !s || [j.ti, j.co, j.city, j.d, j.sal].join(' ').toLowerCase().indexOf(s) >= 0
		})
		list.textContent = ''
		count.textContent = shown.length ? shown.length + ' ' + t('оголошень') : ''
		if (!shown.length) {
			var e = el('div', 'job__empty')
			e.appendChild(el('strong', null, all.length ? t('Нічого не знайшли.') : t('Поки що порожньо.')))
			e.appendChild(el('span', null, all.length ? t('Змініть фільтр або пошук.') : t('Додайте першу вакансію - її побачать усі студенти.')))
			list.appendChild(e)
			return
		}
		shown.forEach(function (j) { list.appendChild(card(j)) })
	}
	function valid(j) {
		if (j && typeof j.n !== 'string') j.n = t('Користувач')
		return j && typeof j.ti === 'string' && typeof j.d === 'string' && typeof j.ct === 'string' && TYPES[j.ty] && typeof j.ts === 'number' && Date.now() - j.ts < LIFE
	}
	function load() {
		if (document.hidden) return Promise.resolve()
		var since = Date.now() - LIFE
		return A.db('GET', 'jobs?orderBy=%22ts%22&startAt=' + since, undefined, false).then(function (d) {
			all = Object.keys(d || {}).map(function (id) { var j = d[id]; if (j) j.id = id; return j }).filter(valid)
				.sort(function (a, b) { return b.ts - a.ts })
			render()
		}).catch(function (e) {
			// поки правила jobs не опубліковані, база відмовляє: показуємо порожню дошку, а не помилку
			if (e && e.code === 'PERMISSION') { all = []; render(); return }
			list.textContent = ''
			list.appendChild(el('p', 'job__empty', t('Не вдалося завантажити. Спробуйте оновити сторінку.')))
		})
	}
	function remove(j, btn) {
		btn.disabled = true
		A.db('DELETE', 'jobs/' + j.id, undefined, true).then(function () {
			if (A.adminLog && A.user && A.user.uid !== j.u) A.adminLog('job-delete', j.ti)
			load()
		}).catch(function (e) { btn.disabled = false; btn.textContent = e.message || t('Помилка') })
	}

	Array.prototype.forEach.call(chips, function (c) {
		c.addEventListener('click', function () {
			ty = c.getAttribute('data-jobs-ty')
			Array.prototype.forEach.call(chips, function (x) { x.classList.toggle('is-active', x === c); x.setAttribute('aria-pressed', x === c ? 'true' : 'false') })
			render()
		})
	})
	q.addEventListener('input', render)

	/* форма додавання */
	function syncGate() {
		if (!form) return
		var u = A.user
		var why = !u ? t('Увійдіть, щоб додати вакансію.') : !A.remote ? t('Додавання працює лише після підключення сервера.') : u.verified === false ? t('Підтвердьте пошту, щоб додати вакансію.') : ''
		gate.hidden = !why
		gate.querySelector('p').textContent = why
		form.hidden = !!why
	}
	if (form) {
		document.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('[data-open-modal="jobModal"]')) syncGate() })
		form.addEventListener('submit', function (e) {
			e.preventDefault()
			if (!A.user || A.user.verified === false) { syncGate(); return }
			// не більше MAX_OWN активних оголошень від однієї людини (захист від спаму)
			var mine = all.filter(function (x) { return x.u === A.user.uid }).length
			if (mine >= MAX_OWN) { note.textContent = t('У вас уже 5 активних оголошень. Видаліть старе, щоб додати нове.'); return }
			var f = form.elements
			var v = function (n, max) { return String(f[n].value || '').trim().slice(0, max) }
			var j = { u: A.user.uid, n: String(A.user.name || '').slice(0, 40), ti: v('ti', 100), co: v('co', 80), ty: f.ty.value, fmt: f.fmt.value, city: v('city', 40), sal: v('sal', 40), d: v('d', 1500), ct: v('ct', 200), ts: { '.sv': 'timestamp' } }
			if (j.ti.length < 3) { note.textContent = t('Вкажіть назву посади.'); return }
			if (j.d.length < 20) { note.textContent = t('Опишіть вакансію хоча б одним реченням (від 20 символів).'); return }
			if (j.ct.length < 3) { note.textContent = t('Вкажіть, як з вами зв’язатися.'); return }
			var bad = typeof window.NTU_isProfane === 'function' && [j.ti, j.co, j.d, j.city].some(window.NTU_isProfane)
			if (bad) { note.textContent = t('Текст містить недопустимі слова.'); return }
			;['co', 'fmt', 'city', 'sal'].forEach(function (k) { if (!j[k]) delete j[k] })
			var send = form.querySelector('[type=submit]')
			send.disabled = true
			note.textContent = t('Публікуємо…')
			A.db('POST', 'jobs', j, true).then(function () {
				form.reset()
				note.textContent = t('Готово! Вакансію опубліковано.')
				load()
				var shown = modal.hidden
				setTimeout(function () { if (!modal.hidden && !shown) { modal.hidden = true; document.body.style.overflow = '' } note.textContent = '' }, 1200)
			}).catch(function (err) { note.textContent = (err && err.message) || t('Не вдалося опублікувати.') }).then(function () { send.disabled = false })
		})
	}

	A.onChange(function () {
		syncGate()
		var check = A.user && A.isAdmin ? A.isAdmin() : Promise.resolve(false)
		check.then(function (yes) { admin = !!yes; render() }, function () { admin = false })
	})
	load()
	setInterval(load, POLL_MS)
	document.addEventListener('visibilitychange', function () { if (!document.hidden) load() })
	document.addEventListener('ntu:lang', render)
})()
