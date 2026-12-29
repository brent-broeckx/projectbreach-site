declare module "virtual:game" {
  /** The newest zip in download/, or null when the folder is empty. */
  const game: { url: string; file: string; bytes: number; date: string } | null;
  export default game;
}
