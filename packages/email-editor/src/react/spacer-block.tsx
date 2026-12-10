"use client";

import type { SpacerBlock } from "../types";
import { useEditorDictionary } from "./editor-dictionary";

type SpacerBlockEditorProps = {
	block: SpacerBlock;
	selected: boolean;
	onSelect: () => void;
};

export function SpacerBlockEditor({
	block,
	selected,
	onSelect,
}: SpacerBlockEditorProps) {
	const editorText = useEditorDictionary();
	const height = Math.max(4, block.height);

	return (
		<div
			className="flex items-center justify-center text-xs text-muted-foreground"
			style={{
				height,
				backgroundColor: selected
					? "rgba(59, 130, 246, 0.08)"
					: "rgba(15, 23, 42, 0.025)",
				boxShadow: selected
					? "inset 0 0 0 2px rgba(59, 130, 246, 0.65)"
					: "none",
			}}
			onClick={onSelect}
		>
			{selected &&
				(editorText?.editorSpacerHeight ?? "Spacer · {height}px").replace(
					"{height}",
					String(height),
				)}
		</div>
	);
}
