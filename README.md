# LUNARA HOTEL — Team 01

Educational hotel website built with HTML, CSS, JavaScript and a local Node.js server. Registered users and confirmed bookings are stored in `database.json`.

## Run locally on Windows

1. Install Node.js 18 or newer.
2. Download or clone the repository.
3. Double-click `START-HOTEL.bat`, or open a terminal in the project folder and run `npm start`.
4. Keep the terminal open and visit `http://127.0.0.1:3000`.

Do not open `index.html` directly because JSON storage requires the local server.

## Verify JSON storage

1. Confirm that `database.json` starts with empty `users` and `bookings` arrays.
2. Register with fictional demonstration data.
3. Create a booking.
4. Reopen `database.json` to see the saved user and booking records.

## Main files

- `index.html`: home page and hotel information.
- `offers.html`: packages and prices.
- `booking.html`: registration, login, booking and printable confirmation.
- `facilities.html`: spa, beach and dining facilities.
- `script.js`: frontend validation, pricing and API requests.
- `server.js`: local Node.js server and JSON file reading/writing.
- `database.json`: local storage for users and bookings.

## Important note

This is a local educational prototype. Use fictional data only and do not commit a populated `database.json` containing personal information.
