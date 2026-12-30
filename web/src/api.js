// Asks our server. An answer that is not OK becomes an error, with the message for the screen.
export async function ask(path, method = 'GET', body) {
  const response = await fetch(`/api${path}`, {
    method,
    headers: body && { 'content-type': 'application/json' },
    body: body && JSON.stringify(body),
    signal: AbortSignal.timeout(15000),
  });
  const answer = await response.json();
  if (!response.ok) throw Object.assign(new Error(answer.message), { status: response.status, field: answer.field });
  return answer;
}

// Without an answer from the server, or when it broke, the page says what did not work.
export const problemOf = (error, otherwise) => ({
  message: error.status && error.status !== 500 ? error.message : otherwise,
  field: error.field,
});
