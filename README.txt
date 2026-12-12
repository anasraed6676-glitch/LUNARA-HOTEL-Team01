LUNARA HOTEL | TEAM 01 | JSON FILE STORAGE
=========================================

HOW TO RUN (Windows)
1. Extract the entire ZIP file to a folder.
2. Install Node.js 18 or newer (a current LTS version is recommended).
3. Double-click START-HOTEL.bat, or open the folder in VS Code,
   open Terminal, and run: npm start
4. Leave the terminal open. Go to http://127.0.0.1:3000 in your browser.
   Do NOT open index.html directly. The website needs the server running.
5. Use fictional guest information for this educational demonstration.

HOW TO VERIFY THE JSON STORAGE
- Open database.json in VS Code before registering. Both arrays are empty.
- Click Booking, fill in a fictional name, email, phone, and password.
- After registration, users contains the new record.
- Complete a demo booking. bookings contains the reservation reference,
  userId, package, stay dates, floor, view and price in JOD.
- Refresh database.json in the editor if necessary.
- Stop the server with Ctrl+C, then run npm start again.
- Use "Already registered? Sign in" with the same email and password,
  then choose "View Last Saved Booking" to retrieve the saved reservation.
- The JSON file stays on the server computer. Passwords are stored as
  salted scrypt hashes, never as plain text.

FILES
index.html       Hotel information and gallery
offers.html      Packages
booking.html     Registration, login, reservation and printable confirmation
facilities.html  Spa, beach and dining
style.css        Design (unchanged)
script.js        Frontend validation, pricing, and fetch requests
server.js        Node HTTP server and JSON file read/write
database.json    Persistent storage for users and bookings
package.json     Start command (no third-party npm packages required)
START-HOTEL.bat  Windows launch shortcut

NOTES
This is a local educational prototype, not a real hotel booking system.
It uses a JSON text file, not SQL or a database management system.
There is no live room availability, real payment or confirmation email.
The server listens on the local computer only (127.0.0.1).
Use test data only. Do not share a populated database.json.
Sessions expire or reset when the server is restarted; data persists.
Existing room-count options and prices are unchanged.
Some existing illustrative photos are loaded from Unsplash, requiring
internet access. The local storage and booking functions work without internet.
