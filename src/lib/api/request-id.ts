import { randomUUID } from "node:crypto";

export const requestIdHeader = "x-request-id";

const safeRequestIdPattern = /^[A-Za-z0-9][A-Za-z0-9._:-]{0,127}$/;

export function getRequestId(request: Pick<Request, "headers">): string {
  const incomingRequestId = request.headers.get(requestIdHeader);

  if (incomingRequestId && safeRequestIdPattern.test(incomingRequestId)) {
    return incomingRequestId;
  }

  return randomUUID();
}
