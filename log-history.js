function isInternalStateReply(message) {
  const body = message
    .replace(/\x1b\[[0-?]*[ -/]*[@-~]/gu, "")
    .replace(/^>\.{4}\r(?=\[)/u, "")
    .replace(/^\[(?:\d{4}-\d{2}-\d{2} )?\d{2}:\d{2}:\d{2}(?::\d+)? INFO\]:?\s*/u, "")
    .trim();
  return (
    /^(?:Daytime is|The time is) \d+$/u.test(body) ||
    /^There are \d+\/\d+ players online:?$/u.test(body) ||
    /^There are \d+ of a max of \d+ players online(?::(?:\s*\w+(?:,\s*\w+)*)?)?$/u.test(body)
  );
}

function splitLogLine(line) {
  const separator = line.indexOf(" ");
  return {
    at: separator > 0 ? line.slice(0, separator) : "",
    message: separator > 0 ? line.slice(separator + 1) : line,
  };
}

// State observation is intentionally absent from the client transcript, but
// its replies still exist in Docker's raw log and can crowd useful history out
// of a small `docker logs --tail` window. Read a larger raw window, discard
// that noise, and only forward the requested number of meaningful lines.
function trimVisibleLogHistory(data, limit, { includeRoutine = false } = {}) {
  if (limit <= 0) return "";
  const visible = data.split(/\r?\n/u).filter((line) => {
    const { message } = splitLogLine(line);
    return message && !isInternalStateReply(message) && (includeRoutine ||
      !/^(?:>\.{4}\r\x1b\[K)?\[\d{2}:\d{2}:\d{2} INFO\]: Thread RCON Client \/\S+ (?:started|shutting down)$/u.test(message.trim()));
  });
  return visible.slice(-limit).join("\n");
}

module.exports = {
  isInternalStateReply,
  splitLogLine,
  trimVisibleLogHistory,
};
