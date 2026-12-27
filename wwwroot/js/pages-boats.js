const fleet = document.querySelector("[data-fleet]");
const fleetControls = fleet?.querySelector("[data-fleet-controls]");

if (fleetControls) {
    const search = fleet.querySelector("[data-fleet-search]");
    const typeFilter = fleet.querySelector("[data-fleet-type]");
    const priceFilter = fleet.querySelector("[data-fleet-price]");
    const order = fleet.querySelector("[data-fleet-order]");
    const grid = fleet.querySelector("[data-fleet-grid]");
    const count = fleet.querySelector("[data-fleet-count]");
    const empty = fleet.querySelector("[data-fleet-empty]");
    const normalize = (text) => text.toLocaleLowerCase("it").normalize("NFD").replace(/\p{M}/gu, "");
    const listings = [...grid.querySelectorAll("[data-fleet-boat]")].map((card) => ({
        card,
        search: normalize(card.dataset.search),
        year: Number(card.dataset.year) || 0,
        price: card.dataset.price ? Number(card.dataset.price) : null,
    }));

    function matchesPrice(price, range) {
        switch (range) {
            case "under100": return price !== null && price <= 100000;
            case "100to250": return price !== null && price > 100000 && price <= 250000;
            case "over250": return price !== null && price > 250000;
            case "private": return price === null;
            default: return true;
        }
    }

    function getOrder() {
        switch (order.value) {
            case "newest":
                return [...listings].sort((a, b) => b.year - a.year);
            case "price-up":
            case "price-down": {
                const direction = order.value === "price-up" ? 1 : -1;
                return [...listings].sort((a, b) => {
                    if (a.price === null) return b.price === null ? 0 : 1;
                    if (b.price === null) return -1;
                    return (a.price - b.price) * direction;
                });
            }
            default:
                return listings;
        }
    }

    function update() {
        const terms = normalize(search.value).trim().split(/\s+/).filter(Boolean);
        let visible = 0;

        for (const listing of getOrder()) {
            const matches = terms.every((term) => listing.search.includes(term))
                && (!typeFilter.value || listing.card.dataset.type === typeFilter.value)
                && matchesPrice(listing.price, priceFilter.value);
            listing.card.hidden = !matches;
            visible += Number(matches);
            grid.append(listing.card);
        }

        count.textContent = visible === 1 ? "1 imbarcazione disponibile" : `${visible} imbarcazioni disponibili`;
        empty.hidden = visible > 0;
    }

    fleetControls.hidden = false;
    search.addEventListener("input", update);
    typeFilter.addEventListener("change", update);
    priceFilter.addEventListener("change", update);
    order.addEventListener("change", update);
    for (const reset of fleet.querySelectorAll("[data-fleet-reset]")) {
        reset.addEventListener("click", () => {
            typeFilter.value = "";
            search.value = "";
            priceFilter.value = "all";
            order.value = "catalogue";
            update();
            search.focus();
        });
    }
    update();
}

const gallery = document.querySelector("[data-boat-gallery]");
const galleryPhoto = gallery?.querySelector("[data-boat-photo]");
const thumbnails = [...(gallery?.querySelectorAll("[data-boat-thumb]") ?? [])];

if (galleryPhoto && thumbnails.length) {
    const count = gallery.querySelector("[data-boat-photo-count]");

    const arrows = gallery.querySelector(".boat-arrows");
    arrows.hidden = false;
    arrows.querySelectorAll("button").forEach((button, direction) => {
        button.onclick = () => {
            const current = thumbnails.findIndex(t => t.hasAttribute("aria-current"));
            const next = thumbnails[(current + (direction ? 1 : -1) + thumbnails.length) % thumbnails.length];
            next.click();
            next.scrollIntoView({block: "nearest", inline: "nearest"});
        };
    });
    for (const thumbnail of thumbnails) {
        thumbnail.addEventListener("click", (event) => {
            if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.button !== 0) return;
            event.preventDefault();
            galleryPhoto.src = thumbnail.href;
            galleryPhoto.alt = thumbnail.getAttribute("aria-label");
            count.textContent = `${thumbnail.dataset.number} di ${thumbnails.length}`;
            for (const link of thumbnails) {
                if (link === thumbnail) link.setAttribute("aria-current", "true");
                else link.removeAttribute("aria-current");
            }
        });
    }
}
