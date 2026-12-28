// Stops a request with a message that the person may read.
export function refuse(status, message, field) {
  throw Object.assign(new Error(message), { status, field });
}
