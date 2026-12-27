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
    const route = form.elements.namedItem("Input.Percorso");
    const grid = calendar.querySelector(".trip-days");
    const status = calendar.querySelector("[role=status]");
    const retry = calendar.querySelector("[data-retry]");
    const minMonth = dateInput.min.slice(0,7);
    const maxMonth = dateInput.max.slice(0,7);
    let month = dateInput.validity.valid && dateInput.value ? dateInput.value.slice(0,7) : minMonth;
    let request, loadedKey, availability;

    function displayMonth() {
        const first = new Date(month + "-01T12:00:00");
        calendar.querySelector("strong").textContent = first.toLocaleDateString("it-IT", {month:"long",year:"numeric"});
        calendar.querySelector('[data-shift="-1"]').disabled = month <= minMonth;
        calendar.querySelector('[data-shift="1"]').disabled = month >= maxMonth;
        grid.replaceChildren();
        if (!availability) return;
        for (const label of ["Lu","Ma","Me","Gi","Ve","Sa","Do"]) {
            const day = document.createElement("b");
            day.textContent = label;
            grid.append(day);
        }
        for (const item of availability.days) {
            const day = document.createElement("button");
            day.type = "button";
            day.dataset.date = item.date;
            day.textContent = Number(item.date.slice(-2));
            if (day.textContent === "1") day.style.gridColumnStart = (first.getDay()+6)%7+1;
            const count = item.openSlots.length;
            day.disabled = !count;
            day.dataset.state = !item.inWindow ? "off" : !count ? "full" : count === 1 ? "part" : "free";
            const label = !item.inWindow ? "Non prenotabile" : !count ? "Prenotato" : count === 1 ? "Solo " + item.openSlots[0] : "Disponibile";
            day.setAttribute("aria-label", dateFormat.format(new Date(item.date+"T12:00:00")) + ", " + label);
            day.addEventListener("click", () => { dateInput.value = item.date; update(); });
            grid.append(day);
        }
    }

    async function loadMonth(resource, key) {
        request?.abort();
        loadedKey = key;
        availability = null;
        retry.hidden = true;
        displayMonth();
        if (!resource) return;
        const controller = request = new AbortController();
        status.textContent = "Controllo le disponibilità…";
        const url = new URL(form.dataset.calendar,location.href);
        url.searchParams.set("month",month);
        url.searchParams.set("yacht",resource);
        try {
            const response = await fetch(url,{signal:controller.signal,cache:"no-store"});
            if (!response.ok) throw new Error();
            const result = await response.json();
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
    dateInput.onchange = () => {
        if (dateInput.validity.valid) month = dateInput.value.slice(0,7);
        update();
    };
    route.onchange = update;

    function update() {
        const experience = selected(experienceOptions);
        const yacht = selected(yachtOptions);
        const charter = experience.value === "charter";
        const caves = experience.value === "grotte";
        const greece = experience.value === "grecia";
        const resource = charter ? yacht.value : caves ? route.value : "";
        const key = resource + month;
        calendar.hidden = greece;
        yachtSection.hidden = !charter;
        route.closest("label").hidden = !caves;
        reducedInput.closest("[data-reduced]").hidden = !greece;
        reducedInput.disabled = !greece;
        if (loadedKey !== key) loadMonth(resource,key);
        const day = availability?.days.find(item => item.date === dateInput.value);
        const blocked = day && !day.openSlots.length;
        const ready = greece || (availability && !blocked);
        dateInput.setCustomValidity(blocked ? "Scegli un giorno disponibile." : "");
        if (availability) {
            grid.querySelectorAll("button").forEach(button => button.setAttribute("aria-pressed", String(button.dataset.date === dateInput.value)));
            status.textContent = blocked ? "Giorno non disponibile. Scegli un’altra data." :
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
        const name = caves ? route.selectedOptions[0].textContent : experience.dataset.name;
        summary("experience").textContent = name;
        summary("port").textContent = charter ? yacht.dataset.port : "Santa Maria di Leuca";
        summary("yacht-row").hidden = !charter;
        summary("yacht").textContent = yacht.dataset.name;
        summary("guests").textContent = valid ? guests : "—";
        summary("slot").textContent = time || "Da scegliere";
        summary("date").textContent = date || "Da scegliere";
        summary("price").textContent = !slot ? "—" : charter && !date ? "Scegli la data" : price(slot.value);
        summary("note").textContent = caves && rates ? "Tariffa per persona, aperitivo incluso" : experience.dataset.estimateNote;
        form.querySelector('[type=submit]').disabled = !ready;
        const message = "Buongiorno, vorrei chiedere disponibilità per " + name +
            (charter ? " (" + yacht.dataset.name + ", " + yacht.dataset.port + ")" : "") +
            (date ? " il " + date : "") + (time ? ", " + time : "") +
            (valid ? " per " + guests + (guests === 1 ? " ospite" : " ospiti") : "") +
            (valid && reduced ? ", di cui " + reduced + " ridotti 4–12 anni" : "") + ".";
        whatsapp.href = "https://wa.me/393287451542?text=" + encodeURIComponent(message);
    }

    for (const option of [...experienceOptions, ...yachtOptions, ...slotOptions]) {
        option.addEventListener("change", update);
    }

    reducedInput.addEventListener("input", update);
    guestInput.addEventListener("input", update);
    update();
})();
