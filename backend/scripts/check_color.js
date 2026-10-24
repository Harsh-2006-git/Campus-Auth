import Jimp from 'jimp';
import path from 'path';

async function main() {
  const imgPath = 'c:/Users/DELL/OneDrive/Desktop/Desktop/CampusAuthMits/dbb901a0-4f0f-4379-b926-7bde76aae3c5.png';
  const image = await Jimp.read(imgPath);
  const color = image.getPixelColor(0, 0);
  const rgba = Jimp.intToRGBA(color);
  console.log('Corner pixel color (RGBA):', rgba);
}

main().catch(console.error);
