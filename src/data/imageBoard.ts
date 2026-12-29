// Image board entries live in image-board/*.json. Images live in
// src/assets/images/image_board/. The Super App writes both in one commit.

import type { ImageMetadata } from "astro";

export type ImageBoardEntry = {
	/** File name inside `src/assets/images/image_board/`, e.g. "my-photo.png". */
	file: string;
	label: string;
	description: string;
	/** Date of creation, written manually as YYYY-MM-DD. */
	date: string;
	/** Optional: where it came from — a URL, or just a note like "Shot on my phone". */
	source?: string;
};

// One JSON document per board entry allows phone publishing without rewriting code.
const entries = import.meta.glob<{ default: ImageBoardEntry }>("./image-board/*.json", { eager: true });
export const IMAGE_BOARD: ImageBoardEntry[] = Object.values(entries).map(entry => entry.default);

const files = import.meta.glob<{ default: ImageMetadata }>("../assets/images/image_board/*.{png,jpg,jpeg,webp,gif,avif,svg}", {
	eager: true,
});

/** File name -> image metadata, for every image in the board folder. */
const imagesByFile = new Map<string, ImageMetadata>(
	Object.entries(files).map(([path, mod]) => [path.split("/").pop() as string, mod.default]),
);

export type ImageBoardItem = ImageBoardEntry & { src: ImageMetadata };

export const SORTED_IMAGE_BOARD: ImageBoardItem[] = [...IMAGE_BOARD]
	.sort((a, b) => new Date(b.date).valueOf() - new Date(a.date).valueOf())
	.map((entry) => {
		const src = imagesByFile.get(entry.file);
		if (!src) {
			throw new Error(
				`Image board: no file named "${entry.file}" in src/assets/images/image_board/. ` +
					`Found: ${[...imagesByFile.keys()].join(", ") || "(none)"}`,
			);
		}
		return { ...entry, src };
	});
