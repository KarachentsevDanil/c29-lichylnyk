import tseslint from "typescript-eslint";

export default [
  { ignores: ["**/node_modules/", "**/dist/", "coverage/", "handouts/"] },
  ...tseslint.configs.recommended,
];
