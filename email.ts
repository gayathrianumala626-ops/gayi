import emailjs from "@emailjs/browser";

// EmailJS expects public key at initialization time
const PUBLIC_KEY = import.meta.env.VITE_EMAILJS_PUBLIC_KEY as string | undefined;
const SERVICE_ID = import.meta.env.VITE_EMAILJS_SERVICE_ID as string | undefined;
const TEMPLATE_PASSENGER_ID = import.meta.env.VITE_EMAILJS_TEMPLATE_PASSENGER_ID as string | undefined;
const TEMPLATE_DRIVER_ID = import.meta.env.VITE_EMAILJS_TEMPLATE_DRIVER_ID as string | undefined;
const TEMPLATE_OTP_ID = import.meta.env.VITE_EMAILJS_TEMPLATE_OTP_ID as string | undefined;

let initialized = false;
function ensureInitialized() {
  if (!initialized) {
    if (!PUBLIC_KEY) {
      // Do not throw hard; allow caller to catch and show a toast
      throw new Error("Missing VITE_EMAILJS_PUBLIC_KEY. Set up EmailJS env variables.");
    }
    emailjs.init(PUBLIC_KEY);
    initialized = true;
  }
}

export type RideBookingContext = {
  rideId: number;
  driverName: string;
  passengerName: string;
  from: string;
  to: string;
  departure?: string;
  fare?: number;
};

export async function sendPassengerConfirmation(params: {
  passengerEmail: string;
  context: RideBookingContext;
}) {
  ensureInitialized();
  if (!SERVICE_ID || !TEMPLATE_PASSENGER_ID) {
    throw new Error("Missing EmailJS SERVICE or PASSENGER TEMPLATE env.");
  }
  const { passengerEmail, context } = params;
  const templateParams = {
    // original fields used by current template
    to_email: passengerEmail,
    passenger_name: context.passengerName,
    driver_name: context.driverName,
    ride_id: String(context.rideId),
    from_city: context.from,
    to_city: context.to,
    departure: context.departure || "",
    fare: context.fare != null ? `₹${context.fare}` : "",

    // additional fields to support user's existing template
    passenger_email: passengerEmail,
    driver_email: undefined,
    passenger_phone: "",
    date: "",
    time: "",
    seats: "1",
  } as Record<string, any>;
  return emailjs.send(SERVICE_ID, TEMPLATE_PASSENGER_ID, templateParams);
}

export async function sendDriverNotification(params: {
  driverEmail: string;
  context: RideBookingContext;
}) {
  ensureInitialized();
  if (!SERVICE_ID || !TEMPLATE_DRIVER_ID) {
    throw new Error("Missing EmailJS SERVICE or DRIVER TEMPLATE env.");
  }
  const { driverEmail, context } = params;
  const templateParams = {
    // original fields used by current template
    to_email: driverEmail,
    driver_name: context.driverName,
    passenger_name: context.passengerName,
    ride_id: String(context.rideId),
    from_city: context.from,
    to_city: context.to,
    departure: context.departure || "",
    fare: context.fare != null ? `₹${context.fare}` : "",

    // additional fields to support user's existing template
    driver_email: driverEmail,
    passenger_email: undefined,
    driver_phone: "",
    date: "",
    time: "",
    seats: "1",
  } as Record<string, any>;
  return emailjs.send(SERVICE_ID, TEMPLATE_DRIVER_ID, templateParams);
}

export async function sendOtpEmail(toEmail: string, code: string) {
  ensureInitialized();
  if (!SERVICE_ID || !TEMPLATE_OTP_ID) {
    throw new Error("Missing EmailJS SERVICE or OTP TEMPLATE env.");
  }
  const templateParams = {
    to_email: toEmail,
    otp: code,
    code,
  } as Record<string, any>;
  return emailjs.send(SERVICE_ID, TEMPLATE_OTP_ID, templateParams);
}
