document.querySelectorAll('[data-slides]').forEach(figure => {
    const slides = figure.querySelectorAll('.cave-slide');
    const toggle = figure.querySelector('.cave-toggle');
    let index = 0, timer, visible = false;
    let paused = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const zoom = figure.nextElementSibling;
    const expand = figure.querySelector('.cave-expand');
    const strip = figure.querySelector('.cave-dots');
    const dots = Array.from(slides, (slide, i) => {
        const button = document.createElement('button');
        button.type = 'button';
        button.setAttribute('aria-label', 'Foto ' + (i+1) + ' · ' + slide.querySelector('span').textContent);

        button.onclick = () => { show(i - index); schedule(); };
        strip.append(button);
        return button;
    });
    let x, y;
    figure.addEventListener('touchstart', event => {
        x = event.touches[0].clientX;
        y = event.touches[0].clientY;
    }, {passive:true});
    figure.addEventListener('touchend', event => {
        const dx = event.changedTouches[0].clientX - x;
        if (event.changedTouches.length === 1 && Math.abs(dx) > Math.max(50, Math.abs(event.changedTouches[0].clientY - y))) {
            show(dx > 0 ? -1 : 1);
            schedule();
        }
    }, {passive:true});
    expand.onclick = () => {
        if (zoom.open) return zoom.close();
        figure.querySelectorAll('img[srcset]').forEach(img => img.sizes = '100vw');
        zoom.append(figure);
        zoom.showModal();
        expand.setAttribute('aria-label','Chiudi foto');
        expand.querySelector('path').setAttribute('d','M4 4L20 20M20 4L4 20');
        expand.focus();
    };
    zoom.onclose = () => {
        figure.querySelectorAll('img[srcset]').forEach(img => img.sizes = '(max-width: 900px) 94vw, 52vw');
        zoom.before(figure);
        expand.setAttribute('aria-label','Ingrandisci foto');
        expand.querySelector('path').setAttribute('d','M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6');
        expand.focus({preventScroll:true});
    };
    figure.onkeydown = event => {
        if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
            event.preventDefault();
            show(event.key === 'ArrowRight' ? 1 : -1);
            schedule();
        }
    };
    strip.hidden = expand.hidden = false;
    function schedule() {
        figure.classList.toggle('is-paused',paused);
        clearInterval(timer);
        if (!paused && visible && !document.hidden) timer = setInterval(() => show(1), 7000);
        toggle.querySelector('path').setAttribute('d', paused ? 'M5 3l11 7-11 7z' : 'M5 4h3v12H5zm7 0h3v12h-3z');
        toggle.setAttribute('aria-label', paused ? 'Avvia slideshow' : 'Pausa slideshow');
    }
    function show(delta) {
        index = (index + delta + slides.length) % slides.length;
        slides.forEach((slide, i) => {
            dots[i].setAttribute('aria-pressed',String(i === index));
            slide.classList.toggle('current', i === index);
            slide.setAttribute('aria-hidden', String(i !== index));
        });
    }
    toggle.onclick = () => { paused = !paused; schedule(); };
    document.addEventListener('visibilitychange', schedule);
    new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; schedule(); }).observe(figure);
    show(0);
    schedule();
    toggle.hidden = false;
});
document.querySelectorAll('.cave-picker').forEach(picker => {
    const panel = picker.querySelector('.cave-panel');
    const link = picker.querySelector('.cave-chat');
    const base = link.href;
    const summary = picker.querySelector('summary');

    async function loadMonth(url) {
        if (panel.getAttribute('aria-busy') === 'true') return;
        panel.setAttribute('aria-busy', 'true');
        if (!panel.children.length) panel.textContent = 'Caricamento del calendario…';
        try {
            const response = await fetch(url, {cache:'no-store'});
            if (!response.ok) throw new Error();
            const fragment = new DOMParser().parseFromString(await response.text(), 'text/html');
            const calendar = fragment.querySelector('.cave-calendar');
            if (!calendar) throw new Error();
            panel.replaceChildren(calendar);
            link.href = base;
            if (picker.open) {
                const month = panel.querySelector('.cave-month strong');
                if (month) {
                    month.tabIndex = -1;
                    month.focus({preventScroll:true});
                }
            }
        } catch {
            panel.textContent = 'Calendario non disponibile. Riprova o scrivici su WhatsApp.';
            link.href = base;
        } finally {
            panel.removeAttribute('aria-busy');
        }
    }

    picker.ontoggle = () => {
        if (!picker.open) return;
        if (!panel.children.length) loadMonth(picker.dataset.calendar);
        if (summary.getBoundingClientRect().top > innerHeight * .3)
            summary.scrollIntoView({block:'start', behavior:matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth'});
    };
    panel.onclick = event => {
        const month = event.target.closest('.cave-month a');
        if (month) {
            event.preventDefault();
            loadMonth(month.href);
            return;
        }
        if (panel.hasAttribute('aria-busy')) return;
        const day = event.target.closest('button[data-date]:enabled');
        const time = event.target.closest('button[data-time]');
        const status = panel.querySelector('[aria-live]');
        const times = panel.querySelector('.cave-times');
        if (day) {
            panel.querySelectorAll('[data-date]').forEach(button => button.setAttribute('aria-pressed',String(day === button)));
            const available = day.dataset.period.split('|');
            times.querySelectorAll('button').forEach(button => {
                button.hidden = !available.includes(button.dataset.time);
                button.setAttribute('aria-pressed','false');
            });
            times.hidden = false;
            status.textContent = day.dataset.date + ' · Scegli la partenza';
            link.href = base + encodeURIComponent(' Data richiesta: ' + day.dataset.date + '.');
            if (link.getBoundingClientRect().bottom > innerHeight - 20)
                link.scrollIntoView({block:'nearest'});
        } else if (time) {
            const selectedDay = panel.querySelector('[data-date][aria-pressed=true]');
            times.querySelectorAll('button').forEach(button => button.setAttribute('aria-pressed',String(time === button)));
            const selection = selectedDay.dataset.date + ' · ' + time.dataset.time;
            status.textContent = selection + ' · Da confermare';
            link.href = base + encodeURIComponent(' Data e orario richiesti: ' + selection + '.');
        }
    };
});
