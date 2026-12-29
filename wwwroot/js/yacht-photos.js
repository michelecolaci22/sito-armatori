// Render a consistent 4:3 frame, retaining the original file for full-screen viewing.
function yachtPhoto(image, width = 1200) {
    const frame = document.createElement('span');
    frame.className = 'yacht-photo';
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = width * .75;
    canvas.setAttribute('aria-hidden', 'true');
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    image.before(frame);
    frame.append(image, canvas);
    function draw() {
        const w = image.naturalWidth, h = image.naturalHeight;
        if (!w || !h) return;
        const height = canvas.height;
        const fit = Math.min(width / w, height / h);
        const fill = Math.max(width / w, height / h);
        function center(scale) {
            ctx.drawImage(image, (width - w * scale) / 2, (height - h * scale) / 2, w * scale, h * scale);
        }
        ctx.imageSmoothingQuality = 'high';
        // These two portraits have the entire hull in the central band.
        const centered = /\/(aprea1|rizzardi2)(?:\.[a-z0-9]+)?\.jpg$/i.test(new URL(image.src).pathname);
        if (!centered && fill > fit) {
            ctx.save();
            ctx.fillStyle = '#123b49';
            ctx.fillRect(0,0,width,height);
            ctx.filter = 'blur(' + Math.round(width / 38) + 'px)';
            ctx.globalAlpha = .68;
            center(fill * 1.22);
            ctx.restore();
        }
        center(centered ? fill : fit);
        frame.classList.add('ready');
    }
    image.addEventListener('load', draw);
    image.addEventListener('error', () => frame.classList.remove('ready'));
    if (image.complete) draw();
}

document.querySelectorAll('.charter-picker img, .charter-thumbs img, .booking-yachts img')
    .forEach(image => yachtPhoto(image, 480));
document.querySelectorAll('[data-boat-main]').forEach(image => yachtPhoto(image));
