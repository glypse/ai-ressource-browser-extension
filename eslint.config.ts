import js from "@eslint/js";
import globals from "globals";
import tseslint from "typescript-eslint";
import config from "eslint-config-prettier";
import { defineConfig } from "eslint/config";

export default defineConfig([
	{ ignores: ["dist/**"] },
	{
		files: ["**/*.{js,mjs,cjs,ts,mts,cts}"],
		...js.configs.recommended,
		rules: {
			"func-style": ["warn", "declaration"],
			"require-atomic-updates": "error",
			"arrow-body-style": ["warn", "always"]
		},
		languageOptions: { globals: globals.browser }
	},
	{
		files: ["**/*.{ts,mts,cts}"],
		extends: [...tseslint.configs.strictTypeChecked, ...tseslint.configs.stylisticTypeChecked],
		rules: {
			"@typescript-eslint/consistent-type-definitions": ["warn", "type"],
			"no-restricted-syntax": [
				"warn",
				{
					selector: ":matches(PropertyDefinition, MethodDefinition) > PrivateIdentifier.key",
					message: "Use `private` instead"
				}
			],
			"@typescript-eslint/no-unused-vars": "warn"
		},
		languageOptions: {
			parser: tseslint.parser,
			parserOptions: {
				project: true
			}
		}
	},
	{
		...config
	}
]);
