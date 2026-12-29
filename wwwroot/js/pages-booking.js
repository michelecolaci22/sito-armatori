(() => {
    const form = document.getElementById("form-prenota");
    if (!form) return;

    const experienceOptions = [...form.querySelectorAll('[name="Input.TipoEsperienza"]')];
    const yachtOptions = [...form.querySelectorAll('[name="Input.YachtSelezionato"]')];
    const slotOptions = [...form.querySelectorAll('[name="Input.FasciaOraria"]')];
    const yachtSection = form.querySelector("[data-booking-yachts]");
    const dateInput = form.elements.namedItem("Input.Data");
    const guestInput = form.elements.namedItem("Input.Persone");
    const reducedInput = form.elements.namedItem("Input.Ridotti");
    const capacityNote = document.getElementById("booking-pax-limit");
    const whatsapp = form.querySelector("[data-booking-whatsapp]");
    const summary = (name) => form.querySelector(`[data-summary="${name}"]`);
    const currency = new Intl.NumberFormat("it-IT", { style: "currency", currency: "EUR", maximumFractionDigits: 0 });
    const dateFormat = new Intl.DateTimeFormat("it-IT", { day: "numeric", month: "long", year: "numeric" });

    function selected(options) {
        const option = options.find((item) => item.checked) ?? options[0];
        option.checked = true;
        return option;
    }

    const calendar = form.querySelector(".trip-calendar");
    const routeOptions = [...form.querySelectorAll('[name="Input.Percorso"]')];
    const grid = calendar.querySelector(".trip-days");
    const status = calendar.querySelector("[role=status]");
    const retry = calendar.querySelector("[data-retry]");
    const minMonth = dateInput.min.slice(0,7);
    const maxMonth = dateInput.max.slice(0,7);
    let month = dateInput.validity.valid && dateInput.value ? dateInput.value.slice(0,7) : minMonth;
    let request, loadedKey, availability;

    // Keep the bound date for submission and the native picker as a no-script fallback.
    const dateField = dateInput.closest("label");
    dateField.after(dateField.querySelector(".booking-validation"));
    dateField.hidden = true;
    calendar.hidden = false;

    function displayMonth(onRequest = false) {
        const first = new Date(month + "-01T12:00:00");
        calendar.querySelector("strong").textContent = first.toLocaleDateString("it-IT", {month:"long",year:"numeric"});
        calendar.querySelector('[data-shift="-1"]').disabled = month <= minMonth;
        calendar.querySelector('[data-shift="1"]').disabled = month >= maxMonth;
        grid.replaceChildren();
        if (!onRequest && !availability) return;
        for (const label of ["Lu","Ma","Me","Gi","Ve","Sa","Do"]) {
            const day = document.createElement("b");
            day.textContent = label;
            grid.append(day);
        }
        const countDays = new Date(first.getFullYear(), first.getMonth()+1, 0).getDate();
        const days = onRequest ? Array.from({length:countDays}, (_, i) => {
            const date = month + "-" + String(i+1).padStart(2,"0");
            return {date, inWindow:date >= dateInput.min && date <= dateInput.max};
        }) : availability.days;
        for (const item of days) {
            const day = document.createElement("button");
            day.type = "button";
            day.dataset.date = item.date;
            day.textContent = Number(item.date.slice(-2));
            if (day.textContent === "1") day.style.gridColumnStart = (first.getDay()+6)%7+1;
            const count = onRequest ? Number(item.inWindow) : item.openSlots.length;
            day.disabled = !count;
            day.dataset.state = !item.inWindow ? "off" : onRequest ? "request" : !count ? "full" : count === 1 ? "part" : "free";
            const label = !item.inWindow ? "Non prenotabile" : onRequest ? "Su richiesta" : !count ? "Prenotato" : count === 1 ? "Solo " + item.openSlots[0] : "Disponibile";
            day.setAttribute("aria-label", dateFormat.format(new Date(item.date+"T12:00:00")) + ", " + label);
            day.addEventListener("click", () => { dateInput.value = item.date; update(); });
            grid.append(day);
        }
    }

    async function fetchCalendar(resource, selectedMonth, signal) {
        const url = new URL(form.dataset.calendar,location.href);
        url.searchParams.set("month",selectedMonth);
        url.searchParams.set("yacht",resource);
        const response = await fetch(url,{signal,cache:"no-store"});
        if (!response.ok) throw new Error();
        return response.json();
    }

    async function loadMonth(resource, key) {
        request?.abort();
        loadedKey = key;
        availability = null;
        retry.hidden = true;
        displayMonth(!resource);
        if (!resource) return;
        const controller = request = new AbortController();
        status.textContent = "Controllo le disponibilità…";
        try {
            const result = await fetchCalendar(resource, month, controller.signal);
            if (controller.signal.aborted) return;
            availability = result;
            displayMonth();
        } catch {
            if (controller.signal.aborted) return;
            retry.hidden = false;
            status.textContent = "Calendario non disponibile. Riprova o chiedi su WhatsApp.";
        }
        update();
    }

    calendar.querySelectorAll("[data-shift]").forEach(button => button.onclick = () => {
        const first = new Date(month + "-01T12:00:00Z");
        first.setUTCMonth(first.getUTCMonth() + Number(button.dataset.shift));
        month = first.toISOString().slice(0,7);
        dateInput.value = "";
        update();
    });
    retry.onclick = () => { loadedKey = null; update(); };

    const flow = form.querySelector(".booking-flow");
    const progress = flow.querySelector(".journey-progress");
    const pageHead = document.querySelector(".booking-head");
    pageHead.append(progress);
    const actions = form.querySelector(".journey-actions");
    const picture = flow.querySelector(".journey-photo");
    const next = form.querySelector("[data-next]");
    const back = progress.querySelector("[data-back]");
    const submit = form.querySelector("[type=submit]");
    const panel = id => document.getElementById("booking-" + id + "-title").closest("section");
    const start = panel("experience"), routes = panel("route"), dates = panel("trip");
    const people = panel("guests"), contact = panel("contact");
    const noMotion = matchMedia("(prefers-reduced-motion: reduce)");
    const viewer = form.querySelector(".yacht-viewer");
    const dialog = form.querySelector(".yacht-lightbox");
    const frames = viewer.querySelector(".yacht-frames");
    const expand = viewer.querySelector(".yacht-expand");
    const counter = viewer.querySelector(".yacht-counter");
    const arrows = viewer.querySelectorAll("[data-photo-step]");
    const columns = form.querySelector(".booking-columns");
    const previews = document.createElement("div");
    previews.className = "yacht-previews";
    frames.after(previews);
    let currentChoice, photos, photoIndex, pending;

    function showPhoto(index) {
        photoIndex = (index + photos.length) % photos.length;
        Array.from(previews.children).forEach((button, i) => {
            button.setAttribute("aria-pressed", String(i === photoIndex));
        });
        const image = pending = new Image();
        image.alt = currentChoice.dataset.name + " · foto " + (photoIndex + 1);
        image.onload = () => {
            if (pending !== image) return;
            frames.replaceChildren(image);
            yachtPhoto(image);
            if (!noMotion.matches) frames.animate(
                [{opacity:0.35,transform:"scale(1.015)"},{opacity:1,transform:"none"}],
                {duration:420,easing:"ease-out"});
        };
        image.onerror = () => {
            if (pending === image) frames.textContent = "Fotografia non disponibile";
        };
        image.src = photos[photoIndex];
        counter.textContent = (photoIndex + 1) + " / " + photos.length;
    }

    function showGallery(choice) {
        if (currentChoice === choice) return;
        currentChoice = choice;
        photos = choice.dataset.photos.split("|");
        viewer.querySelector(".yacht-caption").textContent = choice.dataset.name;
        for (const control of [...arrows,counter]) control.hidden = photos.length < 2;
        previews.hidden = photos.length < 2;
        previews.replaceChildren(...photos.map((src, index) => {
            const button = document.createElement("button");
            button.type = "button";
            button.setAttribute("aria-label", "Mostra foto " + (index + 1));
            const thumb = new Image();
            thumb.alt = "";
            thumb.src = src;
            button.append(thumb);
            yachtPhoto(thumb, 480);
            button.onclick = () => showPhoto(index);
            return button;
        }));
        frames.replaceChildren();
        showPhoto(0);
    }

    arrows.forEach(button => {
        button.onclick = () => showPhoto(photoIndex + Number(button.dataset.photoStep));
    });
    expand.onclick = () => {
        dialog.append(viewer);
        dialog.showModal();
    };
    frames.onclick = () => dialog.open ? dialog.close() : expand.click();
    dialog.querySelector("button").onclick = () => dialog.close();
    dialog.onclose = () => {
        dialog.before(viewer);
        expand.focus({preventScroll:true});
    };
    form.addEventListener("keydown",event => {
        if (!dialog.open && !viewer.contains(event.target)) return;
        if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
            event.preventDefault();
            showPhoto(photoIndex + (event.key === "ArrowRight" ? 1 : -1));
        }
    });
    let swipe;
    viewer.addEventListener("touchstart",event => {
        swipe = event.touches.length === 1 ? event.touches[0] : null;
    }, {passive:true});
    viewer.addEventListener("touchend",event => {
        if (!swipe || photos.length < 2) return;
        const dx = event.changedTouches[0].clientX - swipe.clientX;
        const dy = event.changedTouches[0].clientY - swipe.clientY;
        swipe = null;
        if (Math.abs(dx) > Math.max(40, Math.abs(dy))) showPhoto(photoIndex + (dx > 0 ? -1 : 1));
    });

    let active = start;
    let steps = [];
    let lastPanel;
    if (form.dataset.posted === "yes") {
        active = flow.querySelector(".field-validation-error")?.closest("section")
            || (form.querySelector(".booking-feedback-error") ? contact : start);
    } else {
        const query = new URLSearchParams(location.search);
        if (query.has("yacht") || query.get("tour")?.startsWith("grotte-")) active = dates;
        else if (query.has("tour")) active = selected(experienceOptions).value === "charter" ? yachtSection
            : selected(experienceOptions).value === "grotte" ? routes : dates;
    }

    const fleet = yachtSection.querySelector("fieldset");
    fleet.classList.add("fleet-rail");
    fleet.setAttribute("aria-label","Scegli lo yacht");
    columns.prepend(fleet);
    flow.prepend(viewer, dialog);
    flow.append(actions);
    form.querySelector(".booking-summary").prepend(picture);
    const heading = pageHead.querySelector("h1");
    heading.tabIndex = -1;
    const durations = {
        charter: "4 o 8 ore",
        grotte: "1 h 30 min o 3 ore",
        grecia: "Giornata intera"
    };
    const related = start.querySelector(".booking-related");
    for (const option of [...experienceOptions, ...routeOptions]) {
        const label = option.closest("label");
        const button = document.createElement("button");
        button.type = "button";
        button.className = "voyage-option";
        const photo = new Image();
        photo.alt = "";
        photo.src = option.dataset.photos.split("|")[0];
        const frame = document.createElement("span");
        frame.className = "voyage-photo";
        frame.append(photo);
        button.append(frame, label.querySelector(".booking-choice-text"));
        option.hidden = true;
        label.replaceWith(option, button);
        const link = related.querySelector('[data-for="' + option.value + '"]');
        if (link) {
            const item = document.createElement("div");
            button.replaceWith(item);
            const duration = document.createElement("span");
            duration.className = "service-duration";
            duration.textContent = durations[option.value];
            frame.append(duration);
            const alternate = option.dataset.photos.split("|")[1];
            if (alternate) {
                const second = new Image();
                second.alt = "";
                second.loading = "lazy";
                second.src = alternate;
                frame.append(second);
            }
            if (option.value === "charter") button.querySelector("b").textContent = "Tariffa per barca in base al mese";
            item.append(button, link);
        }
        button.onclick = () => {
            option.checked = true;
            update();
            next.click();
        };
    }
    related.remove();
    let shownYacht;
    function updateFleet(choice) {
        const data = choice.dataset;
        yachtSection.querySelector("h2").textContent = data.name;
        for (const field of yachtSection.querySelectorAll("[data-spec]")) {
            field.textContent = data[field.dataset.spec];
        }
        yachtSection.querySelector(".fleet-rate").textContent = choice.value === "vz68"
            ? "Preventivo personalizzato per la tua uscita."
            : "Scegli una data per verificare la tariffa dello yacht.";
        if (shownYacht !== choice || active !== lastPanel) {
            shownYacht = choice;
            if (!noMotion.matches) yachtSection.animate([{opacity:.3},{opacity:1}], {duration:300});
        }
    }

    function renderJourney(experience, choice, ready) {
        const detail = experience.value === "charter" ? yachtSection : experience.value === "grotte" ? routes : null;
        steps = [start, detail, dates, people, contact].filter(Boolean);
        if (!steps.includes(active)) active = start;
        const index = steps.indexOf(active);
        for (const section of flow.querySelectorAll(".booking-step")) section.hidden = section !== active;
        const browsing = active === start || active === detail;
        columns.classList.toggle("is-browsing", browsing);
        fleet.hidden = active !== yachtSection;
        if (!fleet.hidden) updateFleet(choice);
        form.querySelector(".booking-summary").hidden = browsing;
        viewer.hidden = active !== yachtSection;
        columns.classList.toggle("is-fleet", !viewer.hidden);
        if (!viewer.hidden) showGallery(choice);
        heading.textContent = active === yachtSection ? "Scegli lo yacht" : active.querySelector("h2").textContent;
        progress.hidden = active === start;
        back.hidden = !index;
        progress.querySelector("span").textContent = "Passaggio " + (index + 1) + " di " + steps.length;
        const meter = progress.querySelector("progress");
        meter.max = steps.length;
        meter.value = index + 1;
        actions.hidden = active === contact || active === start || active === routes;
        const title = active === start ? experience.dataset.name : choice.dataset.name;
        actions.querySelector("[data-selection]").textContent = title;
        actions.querySelector("[data-day]").textContent = summary("date").textContent;
        const quoted = !browsing && dateInput.value && ready;
        actions.querySelector("[data-price-label]").textContent = quoted ? "Totale indicativo" : "Tariffa";
        actions.querySelector("[data-cost]").textContent = quoted ? summary("price").textContent
            : choice.value === "vz68" && active !== start ? "Su richiesta"
            : experience.value === "grecia" ? "250 € · Ridotto 180 €" : experience.dataset.rate;
        picture.hidden = active === start || active === detail;
        if (!picture.hidden) {
            picture.querySelector("img").src = choice.dataset.photos.split("|")[0];
            picture.querySelector("span").textContent = title;
        }
        const destination = steps[index + 1];
        const action = destination === yachtSection ? "Scegli lo yacht"
            : destination === routes ? "Scegli il percorso"
            : destination === dates ? "Scegli la data"
            : destination === people ? "Orario e ospiti" : "Inserisci i contatti";
        next.textContent = action + "  →";
        next.disabled = active === dates && (!ready || !dateInput.validity.valid);
        submit.hidden = active !== contact;
        submit.disabled = !ready || submit.hidden;
        if (active !== lastPanel) {
            if (lastPanel) {
                heading.focus({preventScroll:true});
                if (pageHead.getBoundingClientRect().top < 50) pageHead.scrollIntoView({block:"start"});
                if (!noMotion.matches) {
                    for (const node of [columns]) {
                        node.animate([{opacity:0,transform:"translateY(7px)"},{opacity:1,transform:"none"}],
                            {duration:370,easing:"ease-out"});
                    }
                }
            }
            lastPanel = active;
        }
    }

    back.onclick = () => { active = steps[steps.indexOf(active)-1]; update(); };
    next.onclick = () => {
        for (const field of active.querySelectorAll("input,select")) {
            if (!field.reportValidity()) return;
        }
        active = steps[steps.indexOf(active)+1];
        update();
    };
    form.addEventListener("keydown", event => {
        if (event.key === "Enter" && active !== start && active !== routes && active !== contact && event.target.matches("input")) {
            event.preventDefault();
            next.click();
        }
    });
    form.addEventListener("submit", event => {
        if (active !== contact) event.preventDefault();
    });
    form.addEventListener("invalid", event => {
        const section = event.target.closest(".booking-step");
        if (section?.hidden && steps.includes(section) && section.contains(form.querySelector(":invalid:not(fieldset)"))) {
            active = section;
            update();
        }
    }, true);


    function update() {
        const experience = selected(experienceOptions);
        const yacht = selected(yachtOptions);
        const charter = experience.value === "charter";
        const caves = experience.value === "grotte";
        const greece = experience.value === "grecia";
        const route = selected(routeOptions);
        const resource = charter ? yacht.value : caves ? route.value : "";
        const key = resource + month;
        calendar.querySelector(".trip-key").hidden = greece;
        reducedInput.closest("[data-reduced]").hidden = !greece;
        reducedInput.disabled = !greece;
        if (loadedKey !== key) loadMonth(resource,key);
        const day = availability?.days.find(item => item.date === dateInput.value);
        const blocked = day && !day.openSlots.length;
        const ready = greece || (availability && !blocked);
        dateInput.setCustomValidity(blocked ? "Scegli un giorno disponibile." : "");
        if (availability || greece) {
            grid.querySelectorAll("button").forEach(button => button.setAttribute("aria-pressed", String(button.dataset.date === dateInput.value)));
            status.textContent = greece ? (dateInput.validity.valid
                ? dateFormat.format(new Date(dateInput.value+"T12:00:00")) + " · Data da confermare con l’equipaggio."
                : "Scegli una data. L’equipaggio confermerà la disponibilità.") : blocked ? "Giorno non disponibile. Scegli un’altra data." :
                day ? "Fasce disponibili per il " + dateFormat.format(new Date(day.date+"T12:00:00")) :
                "Seleziona un giorno per vedere le fasce disponibili.";
        }
        const guests = guestInput.valueAsNumber;
        const capacity = Number(charter ? yacht.dataset.capacity : experience.dataset.capacity);
        guestInput.max = capacity;
        capacityNote.textContent = "Fino a " + capacity + " ospiti";
        reducedInput.max = Math.min(guests || 0,10);
        const reduced = greece ? Number(reducedInput.value) : 0;
        const valid = guestInput.validity.valid && reducedInput.validity.valid && reduced <= guests;
        const rates = availability?.prices;
        const hours = opt => opt.dataset[charter ? "hoursCharter" : caves ? "hoursGrotte" : "hoursGrecia"];
        function price(id) {
            if (charter) return rates ? currency.format(rates[id]) : "Su richiesta";
            if (!valid) return "—";
            if (caves) return rates ? currency.format(guests * rates[id]) : "Da " + currency.format(guests * Number(experience.dataset.perGuest));
            return currency.format((guests-reduced)*Number(experience.dataset.perGuest)+reduced*Number(reducedInput.dataset.price));
        }
        const options = slotOptions.filter(opt => {
            const row = opt.closest("label");
            row.hidden = !hours(opt) || !ready || !!(day && !day.openSlots.includes(opt.value));
            opt.disabled = row.hidden;
            row.querySelector("[data-slot-hours]").textContent = hours(opt);
            row.querySelector("[data-slot-rate]").textContent = caves ? (rates ? rates[opt.value]+" € a persona" : experience.dataset.rate) : charter ? price(opt.value) : "Tour giornaliero";
            return !row.hidden;
        });
        const slot = options.length ? selected(options) : null;
        const time = !slot ? "" : caves ? (slot.value === "mattina" ? "Mattina" : "Pomeriggio") : hours(slot);
        const date = ready && dateInput.validity.valid ? dateFormat.format(new Date(dateInput.value+"T12:00:00")) : "";
        const name = caves ? route.dataset.name : experience.dataset.name;
        summary("experience").textContent = name;
        summary("port").textContent = charter ? yacht.dataset.port : "Santa Maria di Leuca";
        summary("yacht-row").hidden = !charter;
        summary("yacht").textContent = yacht.dataset.name;
        summary("guests").textContent = valid ? guests : "—";
        summary("slot").textContent = time || "Da scegliere";
        summary("date").textContent = date || "Da scegliere";
        summary("price").textContent = !slot ? "—" : charter && !date ? "Scegli la data" : price(slot.value);
        summary("note").textContent = caves && rates ? "Tariffa per persona, aperitivo incluso" : experience.dataset.estimateNote;
        renderJourney(experience, charter ? yacht : caves ? route : experience, ready);
        const message = "Buongiorno, vorrei chiedere disponibilità per " + name +
            (charter ? " (" + yacht.dataset.name + ", " + yacht.dataset.port + ")" : "") +
            (date ? " il " + date : "") + (time ? ", " + time : "") +
            (valid ? " per " + guests + (guests === 1 ? " ospite" : " ospiti") : "") +
            (valid && reduced ? ", di cui " + reduced + " ridotti 4–12 anni" : "") + ".";
        whatsapp.href = "https://wa.me/393287451542?text=" + encodeURIComponent(message);
    }

    for (const option of [...experienceOptions, ...yachtOptions, ...routeOptions, ...slotOptions]) {
        option.addEventListener("change", update);
    }

    reducedInput.addEventListener("input", update);
    guestInput.addEventListener("input", update);
    update();
})();
