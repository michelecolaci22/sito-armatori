(() => {
  const charter = document.querySelector("[data-charter]");
  if (!charter) return;

  const image = charter.querySelector("#yacht-active-img");
  const name = charter.querySelector("#yacht-active-name");
  const description = charter.querySelector("#yacht-active-desc");
  const summaryPrice = charter.querySelector("#summary-price");
  const summaryYacht = charter.querySelector("#summary-yacht");
  const summaryHours = charter.querySelector("#summary-hours");
  const booking = charter.querySelector("#btn-prenota-charter");
  const whatsApp = charter.querySelector("#btn-wa-charter");
  const slotPrices = charter.querySelectorAll("[data-price-for]");
  const currency = new Intl.NumberFormat("it-IT", {
    style: "currency",
    currency: "EUR",
    maximumFractionDigits: 0
  });

  function updateCharter() {
    const yacht = charter.querySelector('input[name="yacht"]:checked');
    const slot = charter.querySelector('input[name="slot"]:checked');
    if (!yacht || !slot) return;

    image.src = yacht.dataset.photo;
    image.alt = yacht.dataset.name;
    name.textContent = yacht.dataset.name;
    description.textContent = yacht.dataset.description;
    summaryPrice.textContent = currency.format(Number(yacht.dataset[slot.value]));
    summaryYacht.textContent = yacht.dataset.name;
    summaryHours.textContent = `${slot.dataset.label} · ${slot.dataset.time}`;

    for (const price of slotPrices) {
      price.textContent = currency.format(Number(yacht.dataset[price.dataset.priceFor]));
    }

    const bookingUrl = new URL(booking.href);
    bookingUrl.searchParams.set("yacht", yacht.value);
    bookingUrl.searchParams.set("slot", slot.value);
    booking.href = bookingUrl.href;

    const messageUrl = new URL(whatsApp.href);
    messageUrl.searchParams.set("text", `Buongiorno, vorrei informazioni per il charter con lo yacht ${yacht.dataset.name} nella fascia ${slot.dataset.time}.`);
    whatsApp.href = messageUrl.href;
  }

  charter.addEventListener("change", updateCharter);
  updateCharter();
})();
