# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Visitors considering a boat tour from Santa Maria di Leuca, customers exploring a private yacht charter, and prospective buyers browsing used boats. The homepage should present these three offers together, as requested.

## Product Purpose

Armatori Salentini's website introduces its sea experiences and boat services, helps visitors explore available tours, charter options, and used boats, and lets them contact the team or send a booking request.

## Positioning

The business is based at the port of Santa Maria di Leuca and offers tours around the local coast, trips toward the Greek Diapontian Islands, private yacht charter, and used-boat listings. Keep this factual scope clear; do not invent new differentiators or commercial claims.

## Operating Context

Visitors use the website to compare the three offers, inspect photos and service details, then open a relevant detail page, send a booking or contact request, or call the business. Mobile use is important for visitors planning a trip.

## Capabilities and Constraints

- The project is an existing ASP.NET Core Razor Pages site; retain its routes, server-side handlers, and submitted data contracts while redesigning the interface.
- Existing pages cover the homepage, charter, Greece tours, booking, contact, used-boat catalogue and details, privacy, and terms.
- Preserve supplied service descriptions, boat data, prices, contact information, booking rules, and legal copy unless the user provides replacements.
- A booking request is a request for availability, not a confirmed reservation; do not imply automatic confirmation.
- Do not add external dependencies or fabricate prices, reviews, availability, destinations, or service inclusions.

## Brand Commitments

- Use the existing Armatori Salentini name and supplied logo.
- Keep the supplied photographs and the established Salento / Santa Maria di Leuca subject matter.
- The requested direction is modern, elegant, clean, minimal, professional, and responsive, with a prominent hero, clear services, an image gallery, and a usable contact form.

## Evidence on Hand

- Logo: `wwwroot/img/logo-compact.svg` and `wwwroot/img/logo.png`.
- Photography: `wwwroot/img/hero/`, `wwwroot/img/servizi/`, `wwwroot/img/gallery/`, and `wwwroot/img/barche/`.
- Boat listings: `Data/barche.json`.
- Service, booking, contact, and legal content: the existing Razor Pages under `Pages/`.
- Use only the testimonials and review details already present in the project; do not create new endorsements or ratings.

## Product Principles

- Make the three core offers easy to distinguish and reach.
- Keep route, service, boat, and price information faithful to the supplied data.
- Make contact and booking requests direct and understandable.
- Preserve safety, weather, and reservation-confirmation limits stated in the existing terms.
- Keep the experience readable and operable on mobile, keyboard, and assistive technology.
