document.querySelectorAll('[data-slides]').forEach(figure => {
    const slides = figure.querySelectorAll('.cave-slide');
    const controls = figure.querySelector('.cave-controls');
    const [prev, toggle, next] = controls.querySelectorAll('button');
    let index = 0, timer, visible = false;
    let paused = matchMedia('(prefers-reduced-motion: reduce)').matches;
    function schedule() {
        clearInterval(timer);
        if (!paused && visible && !document.hidden) timer = setInterval(() => show(1), 5000);
        toggle.textContent = paused ? '▶' : 'Ⅱ';
        toggle.setAttribute('aria-label', paused ? 'Avvia slideshow' : 'Pausa slideshow');
    }
    function show(delta) {
        index = (index + delta + slides.length) % slides.length;
        slides.forEach((slide, i) => {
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
