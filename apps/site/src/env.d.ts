// Starlight serves its own components from virtual modules it doesn't type.
declare module 'virtual:starlight/components/Search' {
  const Search: () => unknown;
  export default Search;
}
