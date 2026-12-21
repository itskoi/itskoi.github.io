// `?unlock=all` opens every brush for one visit, on the dev server only: Vite turns
// import.meta.env.DEV into false in a build, so production ignores it.
export const unlocksAll = (search: string, dev: boolean = import.meta.env.DEV) =>
  dev && new URLSearchParams(search).get('unlock') === 'all'
