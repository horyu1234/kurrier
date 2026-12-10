"use client";

import { createContext, useContext } from "react";

export type EditorDictionary = Partial<Record<string, string>>;

/**
 * Translated editor labels. EmailEditor provides its `dictionary` prop here so
 * nested inspectors and blocks can read labels without prop drilling.
 */
export const EditorDictionaryContext = createContext<
	EditorDictionary | undefined
>(undefined);

export function useEditorDictionary() {
	return useContext(EditorDictionaryContext);
}
