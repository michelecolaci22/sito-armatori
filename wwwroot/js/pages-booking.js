(() => {
    const form = document.getElementById("form-prenota");
    if (!form) return;

    const experienceOptions = [...form.querySelectorAll('[name="Input.TipoEsperienza"]')];
    const yachtOptions = [...form.querySelectorAll('[name="Input.YachtSelezionato"]')];
    const slotOptions = [...form.querySelectorAll('[name="Input.FasciaOraria"]')];
    const yachtSection = form.querySelector("[data-booking-yachts]");
    const dateInput = form.elements.namedItem("Input.Data");
    const guestInput = form.elements.namedItem("Input.Persone");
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

    let request;
    let monthKey;
    let rates;
    function update() {
        const experience = selected(experienceOptions);
        const yacht = selected(yachtOptions);
        const isCharter = experience.value === "charter";
        const hoursFor = (option) => option.dataset[`hours${experience.value[0].toUpperCase()}${experience.value.slice(1)}`];
        const availableSlots = slotOptions.filter((option) => hoursFor(option));
        const slot = selected(availableSlots);
        const capacity = Number(isCharter ? yacht.dataset.capacity : experience.dataset.capacity);
        const guests = guestInput.valueAsNumber;
        const validGuests = Number.isInteger(guests) && guests >= 1 && guests <= capacity;
        const month = dateInput.value.slice(0, 7);
        const key = isCharter && month ? yacht.value + month : "";
        if (key !== monthKey) {
            request?.abort();
            monthKey = key;
            rates = null;
            if (key) {
                request = new AbortController();
                const url = new URL(form.dataset.calendar, location.href);
                url.searchParams.set("month", month);
                url.searchParams.set("yacht", yacht.value);
                fetch(url, { signal: request.signal, cache: "no-store" })
                    .then(response => response.ok ? response.json() : null)
                    .then(data => {
                        if (key !== monthKey) return;
                        rates = data?.prices;
                        update();
                    })
                    .catch(() => {});
            }
        }
        const charterPrice = id => rates ? currency.format(rates[id]) : month ? "Su richiesta" : "Seleziona la data";

        yachtSection.hidden = !isCharter;
        summary("yacht-row").hidden = !isCharter;
        guestInput.max = String(capacity);
        capacityNote.textContent = `Fino a ${capacity} ospiti`;
        for (const option of slotOptions) {
            const row = option.closest("[data-booking-slot]");
            const hours = hoursFor(option);
            row.hidden = !hours;
            option.disabled = !hours;
            if (!hours) continue;
            row.querySelector("[data-slot-hours]").textContent = hours;
            row.querySelector("[data-slot-rate]").textContent = isCharter
                ? charterPrice(option.value)
                : experience.dataset.rate;
        }

        const date = dateInput.value && dateInput.validity.valid
            ? dateFormat.format(new Date(`${dateInput.value}T00:00:00`))
            : "";
        summary("experience").textContent = experience.dataset.name;
        summary("yacht").textContent = yacht.dataset.name;
        summary("slot").textContent = hoursFor(slot);
        summary("date").textContent = date || "Da scegliere";
        const priceText = isCharter ? charterPrice(slot.value) : validGuests ? currency.format(guests * Number(experience.dataset.perGuest)) : "—";
        if (summary("price").textContent !== priceText) summary("price").textContent = priceText;
        summary("note").textContent = experience.dataset.estimateNote;

        const boat = isCharter ? ` (${yacht.dataset.name})` : "";
        const requestedDate = date ? ` il ${date}` : "";
        const people = validGuests ? ` per ${guests} ${guests === 1 ? "ospite" : "ospiti"}` : "";
        const message = `Buongiorno, vorrei chiedere disponibilità per ${experience.dataset.name}${boat}, orario ${hoursFor(slot)}${requestedDate}${people}.`;
        whatsapp.href = `https://wa.me/393287451542?text=${encodeURIComponent(message)}`;
    }

    for (const option of [...experienceOptions, ...yachtOptions, ...slotOptions]) {
        option.addEventListener("change", update);
    }
    dateInput.addEventListener("change", update);
    guestInput.addEventListener("input", update);
    update();
})();
