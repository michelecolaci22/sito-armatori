document.querySelectorAll('[data-slides]').forEach(figure => {
    const slides = figure.querySelectorAll('.cave-slide');
    const controls = figure.querySelector('.cave-controls');
    const [prev, toggle, next] = controls.querySelectorAll('button');
    let index = 0, timer, visible = false;
    let paused = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const zoom = figure.nextElementSibling;
    const expand = figure.querySelector('.cave-expand');
    const strip = figure.querySelector('.cave-thumbs');
    const thumbs = Array.from(slides, (slide, i) => {
        const button = document.createElement('button');
        button.type = 'button';
        button.setAttribute('aria-label', 'Foto ' + (i+1) + ' · ' + slide.querySelector('span').textContent);
        const thumb = slide.querySelector('img').cloneNode();
        thumb.removeAttribute('srcset');
        button.append(thumb);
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
        if (Math.abs(dx) > Math.max(50, Math.abs(event.changedTouches[0].clientY - y))) {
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
        toggle.textContent = paused ? '▶' : 'Ⅱ';
        toggle.setAttribute('aria-label', paused ? 'Avvia slideshow' : 'Pausa slideshow');
    }
    function show(delta) {
        index = (index + delta + slides.length) % slides.length;
        slides.forEach((slide, i) => {
            thumbs[i].setAttribute('aria-pressed',String(i === index));
            slide.classList.toggle('current', i === index);
            slide.setAttribute('aria-hidden', String(i !== index));
        });
    }
    prev.onclick = () => { show(-1); schedule(); };
    next.onclick = () => { show(1); schedule(); };
    toggle.onclick = () => { paused = !paused; schedule(); };
    document.addEventListener('visibilitychange', schedule);
    new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; schedule(); }).observe(figure);
    show(0);
    schedule();
    controls.hidden = false;
});
document.querySelectorAll('.cave-calendar').forEach(calendar => {
    const link = calendar.nextElementSibling;
    const base = link.href;
    const days = calendar.querySelectorAll('[data-date]');
    days.forEach(day => day.onclick = () => {
        days.forEach(button => button.setAttribute('aria-pressed', String(day === button)));
        const selection = day.dataset.date + ' · ' + day.dataset.period;
        calendar.querySelector('[aria-live]').textContent = selection + ' · da confermare';
        link.href = base + encodeURIComponent(' Data richiesta: ' + selection + '.');
    });
});
