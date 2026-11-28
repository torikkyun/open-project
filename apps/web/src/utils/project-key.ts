export function projectKeyPrefix(projectKey: string) {
  return projectKey.match(/^[a-z]{1,3}\d*/i)?.[0] ?? projectKey.slice(0, 3);
}
