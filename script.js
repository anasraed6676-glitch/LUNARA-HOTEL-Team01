

const PACKAGES = Object.freeze({
    relax: { name: 'Relax Package', price: 85 },
    romance: { name: 'Romance Package', price: 145 },
    family: { name: 'Family Package', price: 190 }
});

const USER_COOKIE = 'lunara_demo_user';
const BOOKING_COOKIE = 'lunara_latest_booking';
const COOKIE_DAYS = 7;

const $ = (selector) => document.querySelector(selector);

const formatMoney = (number) =>
    `${Number(number).toLocaleString('en-JO')} JOD`;

function setCookie(name, value, days = COOKIE_DAYS) {
    const maxAge = Math.max(0, Math.round(days * 86400));
    const secure = location.protocol === 'https:' ? '; Secure' : '';
    document.cookie =
        `${encodeURIComponent(name)}=${encodeURIComponent(value)}; ` +
        `Max-Age=${maxAge}; Path=/; SameSite=Lax${secure}`;
}

function getCookie(name) {
    const encodedName = `${encodeURIComponent(name)}=`;
    const match = document.cookie
        .split('; ')
        .find((item) => item.startsWith(encodedName));

    return match
        ? decodeURIComponent(match.slice(encodedName.length))
        : null;
}

function deleteCookie(name) {
    setCookie(name, '', 0);
}

function writeCookieRecord(name, record) {
    const fields = new URLSearchParams();

    Object.entries(record).forEach(([key, value]) => {
        fields.set(key, String(value ?? ''));
    });

    setCookie(name, fields.toString());
}

function readCookieRecord(name) {
    const value = getCookie(name);

    if (!value) return null;

    return Object.fromEntries(new URLSearchParams(value));
}

function notify(message) {
    const toast = $('#toast');

    if (!toast) return;

    toast.textContent = message;
    toast.classList.add('show');

    clearTimeout(notify.timer);

    notify.timer = setTimeout(() => {
        toast.classList.remove('show');
    }, 3200);
}

function localDateISO(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');

    return `${year}-${month}-${day}`;
}

function addDays(iso, days) {
    const [year, month, day] = iso.split('-').map(Number);

    return localDateISO(new Date(year, month - 1, day + days));
}

function nightsBetween(start, end) {
    if (!start || !end) return 0;

    const startTime = Date.parse(`${start}T00:00:00Z`);
    const endTime = Date.parse(`${end}T00:00:00Z`);

    if (!Number.isFinite(startTime) || !Number.isFinite(endTime)) {
        return 0;
    }

    return Math.round((endTime - startTime) / 86400000);
}

function showError(selector, message) {
    const node = $(selector);

    if (!node) return;

    node.textContent = message;
    node.hidden = !message;
}


/* GLOBAL FUNCTIONS */

function setupGlobal() {

    document.querySelectorAll('.year').forEach((el) => {
        el.textContent = new Date().getFullYear();
    });

    const toggle = $('.menu-toggle');

    toggle?.addEventListener('click', () => {

        const expanded =
            toggle.getAttribute('aria-expanded') === 'true';

        toggle.setAttribute('aria-expanded', String(!expanded));

        $('.main-nav')?.classList.toggle('open', !expanded);

    });
}


/* BOOKING PAGE */

function setupBooking() {

    if (document.body.dataset.page !== 'booking') return;

    const registerPanel = $('#register-panel');
    const bookingPanel = $('#booking-panel');
    const confirmationPanel = $('#confirmation-panel');

    const packageSelect = $('#book-package');
    const checkIn = $('#check-in');
    const checkOut = $('#check-out');

    const roomCount = $('#room-count');
    const guestCount = $('#guest-count');

    const floorSelect = $('#room-floor');
    const viewSelect = $('#room-view');

    const viewNames = {
        none: 'No View',
        garden: 'Garden View',
        city: 'City View',
        sea: 'Sea View'
    };

    const params = new URLSearchParams(location.search);
    const chosen = params.get('package');

    if (Object.hasOwn(PACKAGES, chosen)) {
        packageSelect.value = chosen;
    }


    /* BOOKING STEPS */

    function setStep(step) {

        ['register', 'reserve', 'confirm'].forEach((name, index) => {

            const node = $(`#step-${name}`);

            node.classList.toggle('is-current', index === step);
            node.classList.toggle('is-complete', index < step);

        });

        registerPanel.hidden = step !== 0;
        bookingPanel.hidden = step !== 1;
        confirmationPanel.hidden = step !== 2;

    }


    /* USER INFORMATION */

    function loadUser() {

        const user = readCookieRecord(USER_COOKIE);

        return user &&
            typeof user.name === 'string' &&
            typeof user.email === 'string'
            ? user
            : null;

    }


    /* PRICE CALCULATION */

    function updateSummary() {

        const pkg = PACKAGES[packageSelect.value];

        if (!pkg) return null;

        const nights = nightsBetween(checkIn.value, checkOut.value);

        const rooms = Number(roomCount.value) || 1;

        const floorOption = floorSelect.selectedOptions[0];
        const viewOption = viewSelect.selectedOptions[0];

        const floorPrice = Number(floorOption?.dataset.price) || 0;
        const viewPrice = Number(viewOption?.dataset.price) || 0;

        const floorValue = floorSelect.value;

        let floorName = 'No preference';

        if (floorValue !== '') {

            const floor = Number(floorValue);

            const suffix =
                floor === 1 ? 'st' :
                floor === 2 ? 'nd' :
                floor === 3 ? 'rd' : 'th';

            floorName = `${floor}${suffix} Floor`;

        }

        const viewName = viewNames[viewSelect.value] || 'No View';

        const floorChargePerNight = floorPrice * rooms;
        const viewChargePerNight = viewPrice * rooms;

        const total =
            (pkg.price + floorPrice + viewPrice) *
            rooms *
            nights;


        $('#summary-package').textContent = pkg.name;

        $('#summary-night-price').textContent =
            formatMoney(pkg.price);

        $('#summary-nights').textContent =
            nights > 0 ? String(nights) : '—';

        $('#summary-rooms').textContent = String(rooms);

        $('#summary-floor').textContent = floorName;

        $('#summary-floor-charge').textContent =
            `${formatMoney(floorChargePerNight)} / night`;

        $('#summary-view').textContent = viewName;

        $('#summary-view-charge').textContent =
            `${formatMoney(viewChargePerNight)} / night`;

        $('#summary-total').textContent =
            nights > 0 ? formatMoney(total) : '—';


        return {
            nights,
            rooms,
            floorPrice,
            viewPrice,
            floorName,
            viewName,
            floorChargePerNight,
            viewChargePerNight,
            total
        };

    }


    /* DATE INITIALIZATION */

    function initializeDates() {

        const today = localDateISO(new Date());

        checkIn.min = today;

        if (!checkIn.value || checkIn.value < today) {
            checkIn.value = today;
        }

        checkOut.min = addDays(checkIn.value, 1);

        if (!checkOut.value || checkOut.value <= checkIn.value) {
            checkOut.value = checkOut.min;
        }

    }


    /* ENTER BOOKING */

    function enterBooking() {

        const user = loadUser();

        if (!user) {
            setStep(0);
            return;
        }

        $('#welcome-message').textContent =
            `Welcome, ${user.name}! Select the dates for your stay.`;

        initializeDates();

        updateSummary();

        setStep(1);

    }


    /* REGISTRATION */

    $('#register-form').addEventListener('submit', (event) => {

        event.preventDefault();

        showError('#register-error', '');

        const name = $('#reg-name').value.trim();
        const email = $('#reg-email').value.trim().toLowerCase();
        const phone = $('#reg-phone').value.trim();

        const password = $('#reg-password').value;
        const confirm = $('#reg-confirm').value;

        if (name.length < 3) {
            return showError(
                '#register-error',
                'Your name must contain at least 3 characters.'
            );
        }

        if (password.length < 8) {
            return showError(
                '#register-error',
                'Password must contain at least 8 characters.'
            );
        }

        if (password !== confirm) {
            return showError(
                '#register-error',
                'Passwords do not match.'
            );
        }

        writeCookieRecord(USER_COOKIE, { name, email, phone });

        if (!loadUser()) {
            return showError(
                '#register-error',
                'Could not save your details. Please enable browser cookies.'
            );
        }

        $('#register-form').reset();

        notify('Registration completed successfully!');

        enterBooking();

    });


    /* UPDATE SUMMARY */

    [
        packageSelect,
        checkIn,
        checkOut,
        roomCount,
        guestCount,
        floorSelect,
        viewSelect

    ].forEach((input) => {

        input.addEventListener('change', () => {

            if (input === checkIn) {

                checkOut.min = addDays(checkIn.value, 1);

                if (checkOut.value <= checkIn.value) {
                    checkOut.value = checkOut.min;
                }

            }

            updateSummary();

        });

    });


    /* CONFIRM BOOKING */

    $('#booking-form').addEventListener('submit', (event) => {

        event.preventDefault();

        showError('#booking-error', '');

        const user = loadUser();

        if (!user) {

            setStep(0);

            return notify('Please register before booking.');

        }

        const nights = nightsBetween(checkIn.value, checkOut.value);

        const today = localDateISO(new Date());

        if (checkIn.value < today || nights < 1) {

            return showError(
                '#booking-error',
                'Choose a check-in date of today or later and a check-out date after check-in.'
            );

        }

        if (nights > 30) {

            return showError(
                '#booking-error',
                'The maximum stay in this demo is 30 nights.'
            );

        }

        const rooms = Number(roomCount.value);
        const guests = Number(guestCount.value);

        if (
            guests < 1 ||
            rooms < 1 ||
            guests > rooms * 4
        ) {

            return showError(
                '#booking-error',
                'The number of guests is not valid for the selected rooms.'
            );

        }

        const pkg = PACKAGES[packageSelect.value];

        if (!pkg) {

            return showError(
                '#booking-error',
                'Please select a valid package.'
            );

        }

        const pricing = updateSummary();

        const reference =
            `LNR-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;


        const booking = {

            reference,

            name: user.name,
            email: user.email,

            packageName: pkg.name,

            checkIn: checkIn.value,
            checkOut: checkOut.value,

            nights,
            rooms,
            guests,

            floor: pricing.floorName,
            floorCharge: pricing.floorChargePerNight * nights,

            view: pricing.viewName,
            viewCharge: pricing.viewChargePerNight * nights,

            total: pricing.total,

            requests: $('#special-requests').value.trim(),

            created: new Date().toISOString()

        };


        writeCookieRecord(BOOKING_COOKIE, booking);

        if (!readCookieRecord(BOOKING_COOKIE)) {
            return showError(
                '#booking-error',
                'Could not save your booking. Please enable browser cookies.'
            );
        }

        renderConfirmation(booking);

        setStep(2);

        window.scrollTo({
            top: 280,
            behavior: 'smooth'
        });

        notify('Demo booking confirmed successfully.');

    });


    /* CONFIRMATION DETAILS */

    function renderConfirmation(booking) {

        const rows = [

            ['Booking Reference', booking.reference],
            ['Guest Name', booking.name],
            ['Package', booking.packageName],

            ['Check-in', booking.checkIn],
            ['Check-out', booking.checkOut],

            ['Nights', String(booking.nights)],
            ['Rooms', String(booking.rooms)],
            ['Guests', String(booking.guests)],

            ['Floor', booking.floor],
            ['Floor Charge', formatMoney(booking.floorCharge)],

            ['Room View', booking.view],
            ['View Charge', formatMoney(booking.viewCharge)],

            ['Total', formatMoney(booking.total)]

        ];

        const parent = $('#confirmation-details');

        parent.replaceChildren();

        rows.forEach(([label, value]) => {

            const row = document.createElement('div');

            const text = document.createElement('span');
            const bold = document.createElement('b');

            text.textContent = label;
            bold.textContent = value;

            row.append(text, bold);

            parent.append(row);

        });

    }


    /* SAFE HTML */

    function escapeHTML(value) {

        return String(value ?? '').replace(/[&<>"']/g, (character) => ({
            '&': '&amp;',
            '<': '&lt;',
            '>': '&gt;',
            '"': '&quot;',
            "'": '&#39;'
        }[character]));

    }


    /* PROFESSIONAL PRINT CONFIRMATION */

    function printBookingConfirmation() {

        const booking = readCookieRecord(BOOKING_COOKIE);

        if (!booking) {
            notify('No booking confirmation is available to print.');
            return;
        }

        const logoURL = new URL(
            'assets/logo.svg',
            window.location.href
        ).href;

        const printWindow = window.open(
            '',
            '_blank',
            'width=900,height=700'
        );

        if (!printWindow) {
            notify('Please allow pop-ups to print your confirmation.');
            return;
        }


        /* BOOKING INFORMATION */

        const rows = [

            ['Booking Reference', booking.reference],
            ['Guest Name', booking.name],
            ['Email Address', booking.email],

            ['Package', booking.packageName],

            ['Check-in', booking.checkIn],
            ['Check-out', booking.checkOut],

            ['Number of Nights', booking.nights],
            ['Number of Rooms', booking.rooms],
            ['Number of Guests', booking.guests],

            ['Preferred Floor', booking.floor || 'No preference'],
            ['Floor Charge', formatMoney(booking.floorCharge || 0)],

            ['Room View', booking.view || 'No View'],
            ['View Charge', formatMoney(booking.viewCharge || 0)]

        ];


        const detailRows = rows.map(([label, value]) => `

            <div class="detail-row">
                <span>${escapeHTML(label)}</span>
                <strong>${escapeHTML(value)}</strong>
            </div>

        `).join('');


        const requestRow = booking.requests
            ? `
                <div class="detail-row">
                    <span>Special Requests</span>
                    <strong>${escapeHTML(booking.requests)}</strong>
                </div>
            `
            : '';


        /* PRINT DOCUMENT */

        printWindow.document.open();

        printWindow.document.write(`

            <!DOCTYPE html>

            <html lang="en">

            <head>

                <meta charset="UTF-8">

                <meta name="viewport"
                      content="width=device-width, initial-scale=1.0">

                <title>Lunara Hotel - Booking Confirmation</title>


                <style>

                    * {
                        box-sizing: border-box;
                    }

                    body {
                        margin: 0;
                        padding: 35px;
                        color: #252525;
                        font-family: Arial, Helvetica, sans-serif;
                        background: #f4f1eb;
                    }

                    .document {
                        max-width: 760px;
                        margin: 0 auto;
                        padding: 42px 48px;
                        background: #fff;
                        border: 1px solid #ded7ca;
                    }

                    .header {
                        text-align: center;
                        padding-bottom: 25px;
                        border-bottom: 2px solid #b99a62;
                    }

                    .logo {
                        display: block;
                        width: 175px;
                        max-height: 85px;
                        object-fit: contain;
                        margin: 0 auto 12px;
                    }

                    .stars {
                        color: #b99a62;
                        font-size: 22px;
                        letter-spacing: 7px;
                        margin: 5px 0 12px;
                    }

                    .hotel-name {
                        margin: 0;
                        color: #252525;
                        font-size: 25px;
                        letter-spacing: 3px;
                    }

                    .hotel-location {
                        margin: 8px 0 0;
                        color: #777;
                        font-size: 12px;
                        letter-spacing: 1px;
                    }

                    h1 {
                        margin: 30px 0 8px;
                        text-align: center;
                        font-family: Georgia, serif;
                        font-size: 27px;
                        font-weight: 400;
                    }

                    .subtitle {
                        margin: 0 0 25px;
                        text-align: center;
                        color: #777;
                        font-size: 13px;
                    }

                    .reference {
                        margin: 0 0 22px;
                        padding: 13px;
                        text-align: center;
                        background: #f7f4ee;
                        border: 1px solid #e8dfd0;
                        font-size: 13px;
                    }

                    .reference strong {
                        color: #987b48;
                        letter-spacing: 1px;
                    }

                    .details {
                        border-top: 1px solid #e7e2d9;
                    }

                    .detail-row {
                        display: flex;
                        justify-content: space-between;
                        gap: 20px;
                        padding: 12px 5px;
                        border-bottom: 1px solid #e7e2d9;
                        font-size: 13px;
                    }

                    .detail-row span {
                        color: #666;
                    }

                    .detail-row strong {
                        max-width: 58%;
                        text-align: right;
                        overflow-wrap: anywhere;
                    }

                    .total {
                        display: flex;
                        justify-content: space-between;
                        margin-top: 22px;
                        padding: 18px;
                        color: #fff;
                        background: #292929;
                        font-size: 16px;
                    }

                    .total strong {
                        color: #e0c18b;
                    }

                    .footer {
                        margin-top: 30px;
                        padding-top: 18px;
                        border-top: 1px solid #e7e2d9;
                        text-align: center;
                        color: #777;
                        font-size: 11px;
                        line-height: 1.7;
                    }

                    .demo-label {
                        margin-top: 14px;
                        padding: 10px;
                        color: #765d32;
                        background: #faf5e9;
                        border: 1px solid #e9ddc5;
                        font-size: 11px;
                        line-height: 1.5;
                    }

                    @page {
                        size: A4;
                        margin: 12mm;
                    }

                    @media print {

                        body {
                            padding: 0;
                            background: #fff;
                        }

                        .document {
                            max-width: none;
                            border: 0;
                            padding: 15px 20px;
                        }

                    }

                </style>

            </head>


            <body>

                <main class="document">


                    <header class="header">

                        <img
                            class="logo"
                            src="${escapeHTML(logoURL)}"
                            alt="Lunara Hotel Logo"
                        >

                        <div class="stars">
                            ★★★★★
                        </div>

                        <h2 class="hotel-name">
                            LUNARA HOTEL
                        </h2>

                        <p class="hotel-location">
                            AQABA, JORDAN
                        </p>

                    </header>


                    <h1>
                        Booking Confirmation
                    </h1>

                    <p class="subtitle">
                        Thank you for choosing Lunara Hotel.
                    </p>


                    <p class="reference">

                        REFERENCE NUMBER

                        <br>

                        <strong>
                            ${escapeHTML(booking.reference)}
                        </strong>

                    </p>


                    <section class="details">

                        ${detailRows}

                        ${requestRow}

                    </section>


                    <div class="total">

                        <span>
                            Estimated Total
                        </span>

                        <strong>
                            ${escapeHTML(formatMoney(booking.total))}
                        </strong>

                    </div>


                    <footer class="footer">

                        <strong>LUNARA HOTEL</strong>

                        <br>

                        Aqaba, Jordan

                        <br>

                        Generated on
                        ${escapeHTML(new Date().toLocaleString('en-GB'))}


                        <div class="demo-label">

                            Educational demonstration only.
                            This document is a sample booking confirmation
                            and is not a valid hotel reservation,
                            payment receipt, or proof of confirmed
                            room availability.

                        </div>

                    </footer>


                </main>


                <script>

                    window.addEventListener('load', function () {

                        const logo = document.querySelector('.logo');

                        if (!logo || logo.complete) {

                            window.print();

                        } else {

                            logo.addEventListener(
                                'load',
                                () => window.print(),
                                { once: true }
                            );

                            logo.addEventListener(
                                'error',
                                () => window.print(),
                                { once: true }
                            );

                        }

                    });

                <\\/script>

            </body>

            </html>

        `);

        printWindow.document.close();

    }


    /* CHANGE ACCOUNT */

    $('#change-account').addEventListener('click', () => {

        if (!window.confirm(
            'Remove your locally saved registration details and start with a new account?'
        )) return;

        deleteCookie(USER_COOKIE);

        setStep(0);

    });


    /* NEW BOOKING */

    $('#new-booking').addEventListener('click', () => {

        $('#booking-form').reset();

        initializeDates();

        enterBooking();

    });


    /* PRINT BUTTON */

    $('#print-booking').addEventListener(
        'click',
        printBookingConfirmation
    );


    enterBooking();

}


/* INITIALIZE WEBSITE */

document.addEventListener('DOMContentLoaded', () => {

    setupGlobal();

    setupBooking();

});
