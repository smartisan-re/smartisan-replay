import sharp from "sharp";

export async function parseNinePatchImage(filePath: string) {
	const metadata = await sharp(filePath).metadata();
	return { width: metadata.width!, height: metadata.height! };
}
