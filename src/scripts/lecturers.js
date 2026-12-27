/* Сторінка «Про викладачів» (lecturers.html): картки викладачів платформи.
   Дані: profiles (role = 't', предмет), users (ім'я, фото), reviews/{uid}/{author} = {r: 1-5}.
   Читати їх можна лише після входу (правила бази), тож гість бачить запрошення увійти. */
;(function () {
	'use strict'
	var A = window.NTU_AUTH
	var box = document.querySelector('[data-lect]')
	if (!A || !box) return
	function t(s) { return typeof T === 'function' ? T(s) : s }
	function el(tag, cls, text) {
		var e = document.createElement(tag)
		if (cls) e.className = cls
		if (text != null) e.textContent = text
		return e
	}
	var grid = box.querySelector('[data-lect-grid]')
	var guest = box.querySelector('[data-lect-guest]')
	var bar = box.querySelector('[data-lect-bar]')
	var q = box.querySelector('[data-lect-q]')
	var count = box.querySelector('[data-lect-count]')
	var all = []

	function plural(n, one, few, many) {
		var a = n % 10, b = n % 100
		return t(a === 1 && b !== 11 ? one : a >= 2 && a <= 4 && (b < 12 || b > 14) ? few : many)
	}
	function avatar(x) {
		if (x.a) { var i = el('img', 'lect__ava'); i.src = x.a; i.alt = ''; i.loading = 'lazy'; return i }
		return el('span', 'lect__ava lect__ava--ph', A.initials ? A.initials(x.n) : x.n.slice(0, 1))
	}
	function card(x) {
		var c = el('article', 'lect__card reveal visible')
		c.appendChild(avatar(x))
		c.appendChild(el('h3', 'lect__name', x.n))
		c.appendChild(el('p', 'lect__subj', x.subj ? t(x.subj) : t('Предмет не вказано')))
		var r = el('p', 'lect__rate')
		if (x.count) {
			r.appendChild(el('b', null, x.avg.toFixed(1).replace('.', ',')))
			r.appendChild(el('span', 'lect__stars', '★★★★★'.slice(0, Math.round(x.avg)) + '☆☆☆☆☆'.slice(0, 5 - Math.round(x.avg))))
			r.appendChild(el('small', null, x.count + ' ' + plural(x.count, 'відгук', 'відгуки', 'відгуків')))
		} else r.appendChild(el('small', null, t('Ще немає відгуків')))
		c.appendChild(r)
		var act = el('div', 'lect__act')
		var prof = el('button', 'btn btn-primary', t('Профіль і відгук'))
		prof.type = 'button'
		prof.addEventListener('click', function () { if (window.NTU_PROFILE) window.NTU_PROFILE.show(x.uid, prof) })
		act.appendChild(prof)
		if (!A.user || A.user.uid !== x.uid) {
			var dm = el('a', 'btn btn-secondary', t('Написати'))
			dm.href = 'personal-area.html?dm=' + encodeURIComponent(x.uid)
			act.appendChild(dm)
		}
		c.appendChild(act)
		return c
	}
	function render() {
		var s = (q.value || '').trim().toLowerCase()
		var shown = all.filter(function (x) { return !s || (x.n + ' ' + t(x.subj)).toLowerCase().indexOf(s) >= 0 })
		grid.textContent = ''
		count.textContent = shown.length + ' ' + plural(shown.length, 'викладач', 'викладачі', 'викладачів')
		if (!shown.length) { grid.appendChild(el('p', 'lect__empty', all.length ? t('Нікого не знайшли.') : t('Викладачі ще не приєдналися.'))); return }
		shown.forEach(function (x) { grid.appendChild(card(x)) })
	}
	function load() {
		guest.hidden = true
		bar.hidden = false
		grid.textContent = ''
		grid.appendChild(el('p', 'lect__empty', t('Завантажуємо...')))
		var get = function (p) { return A.db('GET', p, undefined, true) }
		Promise.all([get('profiles?orderBy=%22role%22&equalTo=%22t%22'), get('users'), get('reviews')]).then(function (d) {
			var profs = d[0] || {}, users = d[1] || {}, revs = d[2] || {}
			all = Object.keys(profs).filter(function (uid) { return profs[uid] && profs[uid].role === 't' }).map(function (uid) {
				var u = users[uid] || {}, r = revs[uid] || {}
				var vals = Object.keys(r).map(function (k) { return r[k] && r[k].r }).filter(function (v) { return v >= 1 && v <= 5 })
				var sum = vals.reduce(function (a, b) { return a + b }, 0)
				return { uid: uid, n: u.n || t('Викладач'), a: u.a || '', subj: profs[uid].subj || '', count: vals.length, avg: vals.length ? sum / vals.length : 0 }
			}).sort(function (a, b) { return b.count - a.count || b.avg - a.avg || a.n.localeCompare(b.n) })
			render()
		}).catch(function (e) {
			if (e && e.code === 'PERMISSION') return showGuest()
			grid.textContent = ''
			grid.appendChild(el('p', 'lect__empty', t('Не вдалося завантажити. Спробуйте оновити сторінку.')))
		})
	}
	function showGuest() {
		guest.hidden = false
		bar.hidden = true
		grid.textContent = ''
	}
	q.addEventListener('input', render)
	document.addEventListener('ntu:lang', function () { if (all.length) render() })
	var started = null
	A.onChange(function (u) {
		var id = u ? u.uid : ''
		if (id === started) return
		started = id
		if (!u || !A.remote) showGuest()
		else load()
	})
})()
