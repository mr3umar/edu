// The root layout imports global.css for its side effect (Uniwind's styles).
declare module '*.css';

// Font files: Metro gives an asset id (expo-font's useFonts takes it).
declare module '*.ttf' {
  const asset: number;
  export default asset;
}
