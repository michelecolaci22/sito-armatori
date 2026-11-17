# Design direction: Leuca in movimento

## Visual idea

Lead with the changing sea and make the next action immediate. Keep the navigation fixed and quiet, use the supplied identity without a mismatched logo plate, and let vivid coastal photographs supply the energy. The rest of the page stays cool, bright, and maritime rather than parchment-colored.

## System

- Palette: cool mist `#f5f8f7`, deep sea `#073a46`, coastal teal `#087b87`, and coral `#e97843` for primary actions.
- Type: DM Sans for navigation, body, and controls; Playfair Display for expressive headings.
- Header: slim and fixed at the top on every route, with a cool background matched to the logo artwork and larger dark marine navigation.
- Hero: four local sea photographs fade through automatically with manual controls, a brightened image treatment, and a restrained shade behind the white copy.
- Offers: three high-contrast service panels with starting prices, visible together on desktop and in a concise stack on mobile.
- Boats: the used-boat listings follow the services; boat names use the navigation sans-serif type.
- Gallery: compact three-column grid with six lazy-loaded images.
- Reviews: a clearly labeled Tripadvisor rating and one-at-a-time slideshow; summaries are paraphrased from named reviews on the Armatori Salentini profile and link back to that source.
- Contact finale: the full-bleed coastal image closes the page with direct contact links and the contact form route.
- Booking: a persistent bottom-right button links to the existing booking page without adding a new booking widget.

## Responsive behavior and access

The fixed header collapses into a keyboard-accessible menu below 760px. Service, gallery, reviews, and boat sections reflow for narrow screens. Hero and review autoplay stop when reduced motion is requested; both slideshows remain manually operable. Preserve visible focus, semantic headings, form labels, and local server-side routes.

## Content truth

Keep existing service scope, contact data, boat listings, booking form contracts, and legal content. Tripadvisor reviews are summaries rather than verbatim quotations. A booking link opens the existing request flow and does not confirm availability.
