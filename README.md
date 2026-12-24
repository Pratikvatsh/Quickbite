# QuickBite

[![CI](https://github.com/Pratikvatsh/Quickbite/actions/workflows/ci.yml/badge.svg)](https://github.com/Pratikvatsh/Quickbite/actions/workflows/ci.yml)

QuickBite is a food ordering app for college canteens. Students order from their phone or laptop and pick the food up when it's ready, so they skip the lunch queue. The canteen owner works from a dashboard that lists every incoming order and moves each one from placed to ready.

<p align="center">
  <img src="screenshots/home.png" width="860" alt="Student home screen with a search bar, eight food categories and the most ordered dishes" />
</p>

**Checkout demo** · UPI, card and wallet orders are simulations. No money moves and no payment details are needed. Cash on pickup is handled by the canteen.

[Run locally](#run-it-locally) · [Try both roles](#try-both-roles) · [Order and access control tests](backend/tests/api.test.js#L81)

## Screenshots

<table>
  <tr>
    <th width="50%">Student</th>
    <th width="50%">Canteen owner</th>
  </tr>
  <tr>
    <td><img src="screenshots/menu.png" alt="Menu page with dishes grouped by category" /></td>
    <td><img src="screenshots/owner-dashboard.png" alt="Owner dashboard with today's orders, active orders and revenue" /></td>
  </tr>
  <tr>
    <td><img src="screenshots/order-tracking.png" alt="Live tracking page for a student's order" /></td>
    <td><img src="screenshots/owner-orders.png" alt="Owner order queue with status filters and buttons to start preparing or mark an order ready" /></td>
  </tr>
</table>

## Features

### Students

- Browse the menu by category, search by name, or show only vegetarian dishes.
- Open a dish to see its rating, prep time, calories and similar items.
- Change quantities in the cart and watch the bill update.
- Check out with special instructions. Choose **Cash on Pickup** to pay at the counter.
- Follow the order on a tracking page that checks for updates every 10 seconds, and get a notification when it's ready.
- Look back at past orders and edit your profile.

### Canteen owner

- See today's order count, active orders and order value on the dashboard.
- Work through the order queue with status filters. One tap moves an order along: placed → preparing → ready → completed. Orders can also be cancelled.
- Add, edit and delete dishes, and mark a dish unavailable when it runs out.

## How it works

Every account has one of two roles, `customer` or `owner`. Each role gets its own pages and navigation, and the API enforces the split: owner routes load the user from the database and check the role on every request, so a student who guesses an owner URL gets a 403. Sign-up always creates a customer account, whatever the request body says. The only owner account comes from the seed data.

Checkout opens with **UPI demo** selected. The server records `simulated` for UPI, card and wallet orders, and `cash_due` for cash on pickup. Only the method is submitted alongside order instructions. The dashboard adds up the face value of ready and completed orders, including demos.

The interface is hand-written CSS. `index.css` defines the colours, spacing and shared classes such as `.glass-panel`, `.card` and `.btn` once, and every page reuses them. Phones get a five-tab bottom bar, and wider screens get a top navigation bar.

## Tech stack

| Layer | Tools |
| --- | --- |
| Frontend | React 18, React Router 6, Axios, react-hot-toast, plain CSS |
| Backend | Node.js, Express 4 |
| Database | MongoDB with Mongoose 9 |
| Auth | JWT (7-day expiry), passwords hashed with bcryptjs |
| Tests and CI | Node's built-in test runner, mongodb-memory-server, GitHub Actions |

## Run it locally

You need Node.js 20.19 or newer. MongoDB is optional. Without a database connection string, the API starts an in-memory MongoDB and loads demo data into it, so a fresh clone runs with no setup.

```bash
git clone https://github.com/Pratikvatsh/Quickbite.git
cd Quickbite/backend
npm ci
npm start            # API on http://localhost:5000
```

Then, in a second terminal from the `Quickbite` folder:

```bash
cd frontend
npm ci
npm start            # app on http://localhost:3000
```

The React dev server forwards `/api` calls to port 5000. The first backend install downloads a MongoDB binary for the in-memory database.

### Demo accounts

| Role | Email | Password |
| --- | --- | --- |
| Student | `student@quickbite.com` | `password123` |
| Canteen owner | `owner@quickbite.com` | `password123` |

On the login screen, tap **Student** or **Shop Owner** to fill in the demo credentials.

### Try both roles

1. Sign in as **Student**, add a dish to the cart and choose **Cash on Pickup**. Place the order and open its tracking page.
2. Open the app in a private window so the two sessions stay separate. Sign in as **Shop Owner**, find the order and move it through **Preparing** to **Ready**.
3. Return to the student window. The tracking page checks for updates every 10 seconds.

The [API tests](backend/tests/api.test.js#L81) follow an order through both accounts and check that a student cannot change its status.

<p align="center">
  <img src="screenshots/login.png" width="640" alt="Login screen with Student and Shop Owner cards and the demo credentials" />
</p>

### Configuration

To change the defaults, copy `backend/.env.example` to `backend/.env`.

| Variable | Value in `.env.example` | Purpose |
| --- | --- | --- |
| `USE_MEMORY_DB` | `true` | Use the in-memory demo database. Set it to `false` to use `MONGO_URI`. |
| `MONGO_URI` | `mongodb://localhost:27017/quickbite` | Connection string for a real MongoDB. |
| `JWT_SECRET` | empty | Key for signing login tokens. When it's empty, the server makes a random key at startup, so everyone is logged out when it restarts. |
| `CLIENT_URL` | `http://localhost:3000` | Origin allowed by CORS. |
| `PORT` | `5000` | API port. |

`npm run seed` loads the demo data into the database at `MONGO_URI`. It deletes all users, categories and dishes first, so only run it against a development database.

## Tests

```bash
cd backend
npm test
```

The eight API tests run against an in-memory MongoDB. They check that sign-up ignores a `role` field and lowercases emails, that a wrong password and a `{ "$gt": "" }` injection attempt both get a 401, and that a student can't change an order's status. The payment test checks that a client cannot turn a simulated order into a paid one. Another test follows a whole order from start to finish — add to cart, place the order, mark it ready as the owner, then see the new status as the student.

GitHub Actions runs these tests and a production build of the frontend on every pull request and every push to `main`.

## Project structure

```text
Quickbite/
├── backend/
│   ├── middleware/auth.js     # JWT check and owner-only guard
│   ├── models/                # User, FoodItem, Category, Cart, Order
│   ├── routes/                # auth, menu, categories, cart, orders, users
│   ├── tests/api.test.js      # API tests (node --test)
│   ├── seed.js                # demo data: 8 categories, 2 users, 35 dishes
│   └── server.js
├── frontend/src/
│   ├── context/               # login session and cart state
│   ├── components/common/     # TopNav, BottomNav, FoodCard
│   ├── pages/customer/        # Home, Menu, FoodDetail, Cart, Checkout, OrderConfirm,
│   │                          # OrderTracking, OrderHistory, Profile
│   ├── pages/owner/           # Dashboard, Orders, Menu, AddItem
│   ├── utils/api.js           # Axios instance that attaches the JWT
│   └── index.css              # colours, layout and shared classes
└── screenshots/
```

## API reference

<details>
<summary>All routes are mounted under <code>/api</code>. Click to expand.</summary>

<br />

Routes marked *auth* need a logged-in user. Routes marked *owner* need the owner account. `GET /api/health` reports whether the API is up.

#### Auth: `/auth`

| Method | Path | Notes |
| --- | --- | --- |
| POST | `/register` | creates a customer account |
| POST | `/login` | returns a JWT |
| GET | `/me` | current user (*auth*) |

#### Menu: `/menu`

| Method | Path | Notes |
| --- | --- | --- |
| GET | `/` | list dishes, with `?category=`, `?search=` and `?available=true` |
| GET | `/:id` | one dish |
| POST | `/` | add a dish (*owner*) |
| PUT | `/:id` | edit a dish (*owner*) |
| PATCH | `/:id/availability` | switch a dish on or off (*owner*) |
| DELETE | `/:id` | delete a dish (*owner*) |

#### Categories: `/categories`

| Method | Path | Notes |
| --- | --- | --- |
| GET | `/` | active categories |
| POST | `/` | add a category (*owner*) |
| PUT | `/:id` | edit a category (*owner*) |
| DELETE | `/:id` | delete a category (*owner*) |

#### Cart: `/cart` (all *auth*)

| Method | Path | Notes |
| --- | --- | --- |
| GET | `/` | the current user's cart |
| POST | `/add` | `{ foodItemId, quantity }` |
| PUT | `/update` | `{ foodItemId, quantity }` |
| DELETE | `/remove/:id` | remove one dish |
| DELETE | `/clear` | empty the cart |

#### Orders: `/orders`

| Method | Path | Notes |
| --- | --- | --- |
| POST | `/` | place an order from the cart (*auth*) |
| GET | `/my-orders` | the student's own orders (*auth*) |
| GET | `/:id` | one order, for the owner or the student who placed it (*auth*) |
| GET | `/` | all orders, with a `?status=` filter (*owner*) |
| GET | `/stats/dashboard` | totals for the owner dashboard (*owner*) |
| PATCH | `/:id/status` | move an order to its next status or cancel it (*owner*) |

#### Users: `/users` (all *auth*)

| Method | Path | Notes |
| --- | --- | --- |
| GET, PUT | `/profile` | read or update the profile |
| PUT | `/password` | change the password |
| GET | `/notifications` | list notifications |
| PUT | `/notifications/read` | mark all as read |

</details>

## Known limits

- There's no payment gateway. Paying at the counter is the working option, and digital orders demonstrate the checkout flow.
- Order tracking and the owner pages refresh by polling every 10 to 15 seconds. There are no websockets.
- The JWT is kept in `localStorage`. A production deployment would need a reviewed session strategy and XSS protection.
- The frontend still uses Create React App, which brings in dependencies with open npm advisories. Use the development server on localhost for the demo. Review or replace the affected tooling before hosting it.
- Photos for the seeded dishes ship in `frontend/public/images/`. A photo the owner adds by URL loads from wherever that URL points.
