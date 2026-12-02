// CSS modules
declare module '*.css' {
  const styles: Record<string, string>;
  export default styles;
}

// Side-effect CSS imports (like globals.css)
declare module '*/globals.css';
