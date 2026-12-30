import type { FulfillmentMethod } from "@/lib/order";

/**
 * Remember-on-device checkout details.
 *
 * No accounts, no passwords: after a completed order, the customer's
 * contact and address details are kept in their own browser so the next
 * checkout starts prefilled. Details are stashed in sessionStorage while
 * payment completes and only promoted to localStorage on the confirmation
 * page once the order actually went through, so an abandoned or declined
 * checkout never overwrites a good saved address.
 */
export type RememberedCustomer = {
  name: string;
  email: string;
  phone: string;
  line1: string;
  line2: string;
  city: string;
  state: string;
  zip: string;
  method: FulfillmentMethod;
};

const PENDING_KEY = "lpc-pending-customer";
const SAVED_KEY = "lpc-remembered-customer";

export function stashCustomerDetails(details: RememberedCustomer) {
  try {
    sessionStorage.setItem(PENDING_KEY, JSON.stringify(details));
  } catch {
    // Storage unavailable (private mode): prefill simply won't happen.
  }
}

export function promoteStashedCustomer() {
  try {
    const raw = sessionStorage.getItem(PENDING_KEY);
    if (!raw) return;
    localStorage.setItem(SAVED_KEY, raw);
    sessionStorage.removeItem(PENDING_KEY);
  } catch {
    // Ignore: remembering is a convenience, never a blocker.
  }
}

export function discardStashedCustomer() {
  try {
    sessionStorage.removeItem(PENDING_KEY);
  } catch {
    // Ignore.
  }
}

export function loadRememberedCustomer(): RememberedCustomer | null {
  try {
    return JSON.parse(localStorage.getItem(SAVED_KEY) ?? "null");
  } catch {
    return null;
  }
}

export function clearRememberedCustomer() {
  try {
    localStorage.removeItem(SAVED_KEY);
  } catch {
    // Ignore.
  }
}
