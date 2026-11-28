import { useDeferredValue } from "react";

// The search input of a list/timeline: defer the value, then compare in lower
// case without surrounding spaces.
export function useDeferredSearch(value: string) {
  return useDeferredValue(value).trim().toLocaleLowerCase();
}
