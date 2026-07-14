export function createSingleFlight<Key, Result>(
  factory: (key: Key) => Promise<Result>,
): (key: Key) => { promise: Promise<Result>; started: boolean } {
  let active: { key: Key; promise: Promise<Result> } | undefined;

  return (key) => {
    if (active && Object.is(active.key, key)) {
      return { promise: active.promise, started: false };
    }

    const promise = factory(key);
    active = { key, promise };
    const release = () => {
      if (active?.promise === promise) active = undefined;
    };
    promise.then(release, release);

    return { promise, started: true };
  };
}
