# Trip B Varakala Billing

Trip B Billing is a React PWA for creating, viewing, and sharing customer bills. The app starts in device mode and saves bills in the current browser. Dashboard totals reflect saved bills.

## Run locally

```sh
npm ci
npm run build
npm run preview
```

Open [http://127.0.0.1:4173](http://127.0.0.1:4173). Use the production preview for the install and offline features. For development with live updates, run `npm run dev` and use the port it prints. An HTTPS host or local loopback address is required for the service worker.

## Create a bill

Choose **Add bill**, enter the customer's name and phone number, and add their services. Email is optional. Enter the agreed INR rate for each line. Rooms use rooms × nights, surfing, kayaking, and yoga use people, and rentals use people × days, with one vehicle per person. The rate is multiplied by the corresponding quantity and duration. Search bills by customer, bill reference, or service. Use the sidebar to browse by service category.

Open the bill to download the branded PDF. Select **WhatsApp** to share the PDF and summary, then choose WhatsApp and the customer in your device's share menu. If the browser cannot share files, download the PDF and use **Open WhatsApp chat** to open the customer's chat with the summary filled in. Attach the downloaded PDF before sending. Phone numbers with ten digits and no international prefix are treated as Indian numbers. Enter other numbers with their international country code.

## Set up the Google Pay QR code

Set `VITE_GOOGLE_PAY_UPI_ID` to your merchant UPI ID in `.env.local` and rebuild the app. Set `VITE_GOOGLE_PAY_NAME` if your registered payee name differs from Trip B Varakala. Bills with a balance then show a UPI QR with the bill total prefilled. In the app, tap the QR to open Google Pay. In the downloaded PDF, tap it to open the hosted payment page, then choose **Open Google Pay**. You can also scan either QR from a UPI app. Download PDFs from the hosted app before sharing so the payment page is reachable by recipients. The sample bill uses a temporary QR.

## Enable Supabase

1. Copy `.env.example` to `.env.local` if the local configuration is missing. Set the project URL and browser publishable key, then rebuild the app. The workspace already has a local configuration for the supplied project.
2. Run [the bills migration](supabase/migrations/202612100001_create_trip_b_bills.sql) in the Supabase SQL editor or apply it through the Supabase CLI. This project leaves the hosted database setup to you.
3. Select **Sign in** in the workspace header and enter the email and password for your existing Supabase staff account. Each account can access its own bills through Row Level Security.
4. To bring existing browser bills into the account, choose **Import device bills**. Repeating an import skips previously imported bills.

Device mode supports offline billing after the app has loaded and cached its assets. Bills on this device are scoped to the browser profile and site address. Cloud writes require a connection. Device bills remain available when signed out, and signed-in cloud bills load from Supabase.
