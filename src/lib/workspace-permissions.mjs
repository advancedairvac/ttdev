export function canManageWorkspace(user) {
  return user?.role === "ADMIN" || user?.role === "DEVELOPER";
}
