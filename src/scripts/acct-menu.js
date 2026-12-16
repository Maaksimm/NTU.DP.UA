/* Header account menu: hovering (or focusing / tapping) the account button of a signed-in user
   opens a card with the profile summary, quick links and «Вийти з акаунта» at the bottom. */
(function () {
	'use strict'
	var A = window.NTU_AUTH
	if (!A) return
	function t(s) { return typeof T === 'function' ? T(s) : s }
	var CLOSE_DELAY = 220
	var ICONS = {
		home: '<path d="M4 21c0-4.4 3.6-8 8-8s8 3.6 8 8"/><circle cx="12" cy="8" r="4"/>',
		dm: '<path d="M21 12a8 8 0 0 1-11.7 7.1L4 20.5l1.5-4.6A8 8 0 1 1 21 12Z"/>',
		gear: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M2 12h3M19 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1"/>',
		star: '<path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9Z"/>',
		book: '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20V3H6.5A2.5 2.5 0 0 0 4 5.5v14Z"/><path d="M4 19.5A2.5 2.5 0 0 0 6.5 22H20v-5"/>',
		shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z"/>',
		out: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="m16 17 5-5-5-5M21 12H9"/>'
	}
	function svg(name) {
		return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + ICONS[name] + '</svg>'
	}
	function el(tag, cls, text) {
		var e = document.createElement(tag)
		if (cls) e.className = cls
		if (text != null) e.textContent = text
		return e
	}
	function item(href, icon, label) {
		var a = el('a', 'acct-menu__item')
		a.href = href
		a.setAttribute('role', 'menuitem')
		a.innerHTML = svg(icon)
		a.appendChild(el('span', '', t(label)))
		return a
	}
	function roleText(u) {
		if (u.role === 't') return t('Викладач') + (u.subj ? ' · ' + u.subj : '')
		if (u.roleReq && !u.roleReq.rejected) return t('Студент') + ' · ' + t('запит на роль викладача на розгляді')
		return t('Студент')
	}

	var wrap, menu, btn, closeTimer, adminLink

	function ensureWrap() {
		btn = document.querySelector('[data-acct]')
		if (!btn) return false
		if (btn.parentNode.classList && btn.parentNode.classList.contains('acct-wrap')) { wrap = btn.parentNode; return true }
		wrap = el('div', 'acct-wrap')
		btn.parentNode.insertBefore(wrap, btn)
		wrap.appendChild(btn)
		wrap.addEventListener('mouseenter', open)
		wrap.addEventListener('mouseleave', function () { closeTimer = setTimeout(close, CLOSE_DELAY) })
		wrap.addEventListener('focusin', open)
		wrap.addEventListener('focusout', function (e) { if (!wrap.contains(e.relatedTarget)) close() })
		wrap.addEventListener('keydown', function (e) { if (e.key === 'Escape') { close(); btn.focus() } })
		// touch screens have no hover: the first tap opens the menu, a tap on the button inside it follows the link
		btn.addEventListener('click', function (e) {
			if (!menu || !matchMedia('(hover: none)').matches || wrap.classList.contains('is-open')) return
			e.preventDefault()
			open()
		})
		document.addEventListener('click', function (e) { if (wrap && !wrap.contains(e.target)) close() })
		return true
	}
	function open() {
		clearTimeout(closeTimer)
		if (!menu) return
		wrap.classList.add('is-open')
		btn.setAttribute('aria-expanded', 'true')
	}
	function close() {
		clearTimeout(closeTimer)
		if (!wrap) return
		wrap.classList.remove('is-open')
		if (btn) btn.setAttribute('aria-expanded', 'false')
	}

	function build(u) {
		var m = el('div', 'acct-menu')
		m.id = 'acctMenu'
		m.setAttribute('role', 'menu')
		m.setAttribute('aria-label', t('Меню акаунта'))

		var head = el('a', 'acct-menu__head')
		head.href = 'personal-area.html'
		head.setAttribute('role', 'menuitem')
		var av = el(u.avatar ? 'img' : 'span', 'acct-menu__av')
		if (u.avatar) { av.src = u.avatar; av.alt = '' } else av.textContent = A.initials(u.name)
		var info = el('span', 'acct-menu__who')
		info.appendChild(el('strong', 'acct-menu__name', u.name))
		info.appendChild(el('span', 'acct-menu__role', roleText(u)))
		if (u.email) info.appendChild(el('span', 'acct-menu__mail', u.email))
		var badge = A.authorBadge && A.authorBadge(u.uid)
		if (badge) info.appendChild(badge)
		head.appendChild(av)
		head.appendChild(info)
		m.appendChild(head)

		if (A.missingInfo && A.missingInfo().length) {
			var warn = el('a', 'acct-menu__warn', t('Заповніть персональні дані'))
			warn.href = 'personal-area.html?open=settings'
			warn.setAttribute('role', 'menuitem')
			m.appendChild(warn)
		}

		var list = el('div', 'acct-menu__list')
		list.appendChild(item('personal-area.html', 'home', 'Особистий кабінет'))
		list.appendChild(item('personal-area.html?open=dm', 'dm', 'Повідомлення'))
		list.appendChild(item('personal-area.html?open=settings', 'gear', 'Налаштування'))
		list.appendChild(item('rating.html', 'star', 'Рейтинг'))
		list.appendChild(item('materials.html', 'book', 'Матеріали'))
		adminLink = item('personal-area.html#admin', 'shield', 'Адміністрування')
		adminLink.hidden = true
		list.appendChild(adminLink)
		m.appendChild(list)

		var out = el('button', 'acct-menu__out')
		out.type = 'button'
		out.setAttribute('role', 'menuitem')
		out.innerHTML = svg('out')
		out.appendChild(el('span', '', t('Вийти з акаунта')))
		out.addEventListener('click', function () {
			close()
			A.confirm(t('Вийти з акаунта?'), t('Вийти')).then(function (ok) {
				if (!ok) return
				A.signOut()
				location.href = './'
			})
		})
		m.appendChild(out)
		return m
	}

	function render(u) {
		if (!ensureWrap()) return
		if (menu) { menu.remove(); menu = null }
		close()
		if (!u) {
			btn.removeAttribute('aria-haspopup')
			btn.removeAttribute('aria-controls')
			btn.removeAttribute('aria-expanded')
			return
		}
		menu = build(u)
		wrap.appendChild(menu)
		btn.setAttribute('aria-haspopup', 'menu')
		btn.setAttribute('aria-controls', 'acctMenu')
		btn.setAttribute('aria-expanded', 'false')
		if (A.isAdmin) A.isAdmin().then(function (yes) { if (yes && adminLink) adminLink.hidden = false })
	}

	/* personal-area.html?open=settings | dm: open that dialog once the account has loaded */
	var deepLinkDone = false
	function deepLink(u) {
		if (deepLinkDone || !u) return
		var what = new URLSearchParams(location.search).get('open')
		if (!what) { deepLinkDone = true; return }
		var target = what === 'settings' ? document.querySelector('[data-open-modal="settingsModal"]')
			: what === 'dm' ? document.querySelector('[data-dm-open]') : null
		deepLinkDone = true
		if (target) setTimeout(function () { target.click() }, 300)
	}

	function start() {
		A.onChange(function (u) {
			render(u)
			deepLink(u)
		})
		document.addEventListener('ntu:lang', function () { render(A.user) })
	}
	if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start)
	else start()
})()
