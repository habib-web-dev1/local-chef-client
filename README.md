<div align="center">

<img src="public/icon-192.png" width="88" alt="LocalChef Bazaar">

# LocalChef Bazaar

**Explore local kitchens. Build one cart. Follow every delivery.**

[![Open marketplace](https://img.shields.io/badge/Open_marketplace-103E33?style=for-the-badge&logo=vercel)](https://local-chef-client.vercel.app/)
[![Server repository](https://img.shields.io/badge/Server_repository-24292f?style=for-the-badge&logo=github)](https://github.com/habib-web-dev1/local-chef-server)
[![Stripe test mode](https://img.shields.io/badge/Stripe-test_mode-635BFF?style=for-the-badge&logo=stripe&logoColor=white)](https://local-chef-client.vercel.app/terms)

[Explore meals](https://local-chef-client.vercel.app/meals) · [Meet the chefs](https://local-chef-client.vercel.app/chefs) · [Run locally](#run-locally) · [Verification](#chef-verification)

</div>

---

LocalChef Bazaar connects customers with home cooks. A customer can order lunch from one kitchen and dessert from another, choose a delivery time that works for both, and follow each order separately. Chefs manage their own menus and capacity. Administrators review credentials, handle disputes and track the marketplace.

**React 19** · **Vite 7** · **Tailwind CSS 4** · **React Router 7** · **TanStack Query 5** · **Firebase Authentication**

## Explore the marketplace

| Start here | What you can do |
| --- | --- |
| [Home](https://local-chef-client.vercel.app/) | Explore categories, new dishes, trending meals, recent views and personalized suggestions. |
| [All meals](https://local-chef-client.vercel.app/meals) | Combine price, cuisine, dietary, ingredient, rating and availability filters. Compare photos, discounts and delivery fees. |
| [Chef directory](https://local-chef-client.vercel.app/chefs) | Find a kitchen, filter for verified chefs, read customer feedback and message the chef. |
| [Cart](https://local-chef-client.vercel.app/cart) | Mix kitchens, set quantities, apply rewards, select an address and see the final price before ordering. |
| [My orders](https://local-chef-client.vercel.app/dashboard/my-orders) | Track each kitchen, resume checkout, download receipts, reorder or open a case. Sign-in is required. |

### One cart, two kitchens

```mermaid
flowchart LR
    A[Meal + dessert] --> B[Synced cart]
    B --> C{Shared delivery slot}
    C -->|Available| D[Stripe test or cash]
    C -->|No match| E[Adjust cart or split orders]
    D --> F[Kitchen A]
    D --> G[Kitchen B]
    F --> H[My orders]
    G --> H
```

The server checks prices, stock, delivery zones and kitchen capacity again when the order is submitted. A scheduled kitchen offers half-hour slots for the next seven days. Kitchens with flexible delivery keep their existing checkout options.

> [!IMPORTANT]
> Stripe checkout runs in **test mode**. Cash on delivery creates an order that a chef can fulfill. Use a development database for demonstrations that create orders or change kitchen settings.

## Three dashboard experiences

| Customer | Chef | Administrator |
| --- | --- | --- |
| Saved addresses and favorites | Meal photos, stock and discounts | User roles and chef applications |
| Coupons, points and referrals | Weekly hours and closed dates | Kitchen activity and overdue orders |
| Scheduled deliveries and receipts | Accept, prepare and deliver orders | Commissions and cash reconciliation |
| Photo reviews and helpful votes | Review replies and customer chat | Moderation and support tickets |
| Order disputes and refund requests | Earnings and dispute responses | Refund decisions and error monitoring |
| Verified chef discovery | Private credential submission | Credential review and revocation |

### Chef verification

1. An active chef opens **Dashboard → Chef verification** and submits a food safety certificate or kitchen permit. Use a redacted JPEG or PNG up to 3 MB.
2. An administrator opens **Dashboard → Credential reviews**, inspects the image and adds a decision note. Approval requires an expiry date within one year.
3. The public directory, storefront and meal listings show a **Verified chef** badge while the credential is current and the public name matches. A chef can withdraw a pending submission or reapply after a rejection, revocation or expiry.

The badge records an administrator’s document review. It does not guarantee food quality or allergen safety. A **verified purchase** label on a review describes a different check against order records. Read the [privacy policy](https://local-chef-client.vercel.app/privacy) for image retention.

### Cancellations and support

Customers can cancel before chef acceptance. Unpaid shared checkouts cancel together. After delivery, customers can submit one case per paid kitchen order. The chef can reply and an administrator can approve a full refund, decline the request or resolve the issue without a refund. Cash returns are recorded separately after the customer receives the money. See the [order terms](https://local-chef-client.vercel.app/terms).

## Run locally

Use Node.js 22.12+ or 24 LTS, npm and a Firebase web app. Start the [API](https://github.com/habib-web-dev1/local-chef-server#run-locally) on port 5000 first.

```bash
git clone https://github.com/habib-web-dev1/local-chef-client.git
cd local-chef-client
npm ci
```

Copy [`.env.example`](.env.example) to `.env.local`. Use `cp .env.example .env.local` in a Unix shell or `Copy-Item .env.example .env.local` in PowerShell.

| Public setting | Where to get it |
| --- | --- |
| `VITE_SERVER_URL` | API origin, normally `http://localhost:5000`, without a trailing slash |
| `VITE_API_KEY`, `VITE_AUTH_DOMAIN`, `VITE_PROJECT_ID` | Firebase web app configuration for the same project as the API |
| `VITE_STORAGE_BUCKET`, `VITE_MESSAGING_SENDER_ID`, `VITE_APP_ID` | Remaining values from the same Firebase web app |
| `VITE_EMAIL_URL` | Optional alternate email API origin. Leave empty to use the main API. |

Enable email/password and Google sign-in in Firebase and authorize the local and deployed hosts. Start the app with `npm run dev` and open [localhost:5173](http://localhost:5173). Restart Vite after editing the environment.

> [!WARNING]
> Every `VITE_` value can be included in browser code. Keep database credentials, Stripe secrets, image hosting keys, email credentials and private push keys on the server.

## Development and release

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start Vite with hot reload |
| `node --test credential.test.js platform.test.js recent.test.js` | Run badge expiry, platform and recent-view checks |
| `npm run lint` | Check the repository with ESLint |
| `npm run build` | Compile the app and generate metadata and a sitemap in `dist/` |
| `npm run preview` | Serve the production build locally |

**Deploy on Vercel.** Import the client repository, configure the public environment values, use the Vite build command `npm run build` and publish `dist`. Set the backend’s `CLIENT_URL` to the deployed origin. For a fork, update [canonical URLs](src/seo.js), [robots.txt](public/robots.txt) and the API origin in [the security policy](vercel.json). The [metadata generator](seo-build.mjs) reads the API during the build. Rebuild to refresh the catalog sitemap.

**Install and accessibility.** Use **Install LocalChef** in the footer. The [service worker](public/push-sw.js) handles push events, static assets and an offline fallback. Checkout and private dashboards require connectivity. Keyboard users can skip navigation and move through labeled controls. The interface supports reduced motion and mobile filter drawers.

## Code map

| Area | Entry point |
| --- | --- |
| Navigation and role boundaries | [Routes](src/routes/Routes.jsx) |
| API authentication | [Axios interceptor](src/Hooks/useAxiosSecure.js) |
| Checkout and delivery | [Cart](src/Pages/Cart.jsx) · [Availability](src/Components/Shared/Availability.jsx) |
| Shared order views | [Order board](src/Pages/Dashboard/OrderBoard.jsx) · [Cases](src/Pages/Dashboard/OrderCase.jsx) |
| Kitchen management | [Schedules](src/Pages/Dashboard/Kitchens.jsx) · [Verification](src/Pages/Dashboard/Verification.jsx) |
| Marketplace trust | [Chef directory](src/Pages/Chefs.jsx) · [Badge](src/Components/Shared/ChefBadge.jsx) |

## Troubleshooting

- **Empty menu** — Check `VITE_SERVER_URL`, API connectivity and the development database. The catalog uses real records.
- **Sign-in works but the dashboard is denied** — Check that the API uses the same Firebase project and the account has an active role.
- **No shared time** — Check delivery zones and kitchen schedules. Try separate orders when the kitchens have no overlapping slots.
- **No verified kitchens** — The filter only includes current approvals. Existing kitchens start without a badge.

---

Built by [habib-web-dev1](https://github.com/habib-web-dev1) · [Server documentation](https://github.com/habib-web-dev1/local-chef-server#readme) · [Help center](https://local-chef-client.vercel.app/help)
