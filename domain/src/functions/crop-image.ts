import sharp from "sharp";

interface CropRegion {
    left: number;
    top: number;
    width: number;
    height: number;
}

export async function cropImage(
    image: Buffer,
    region: CropRegion
): Promise<Buffer> {
    return sharp(image)
        .extract({
            left: Math.round(region.left),
            top: Math.round(region.top),
            width: Math.round(region.width),
            height: Math.round(region.height),
        })
        .png()
        .toBuffer();
}