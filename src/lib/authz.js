import { getSession } from "./session";

export async function authorize(roles) {
  const session = await getSession();
  if (!session) {
    return { session: null, status: 401 };
  }
  if (roles.length > 0 && !roles.includes(session.role)) {
    return { session: null, status: 403 };
  }
  return { session, status: 200 };
}

export function isAllowed(role, roles) {
  return roles.includes(role);
}