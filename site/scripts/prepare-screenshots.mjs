// Turns the registration-page screenshots into the images the Extension page shows.
//
//   node scripts/prepare-screenshots.mjs "/mnt/c/Users/you/Downloads/REGISTRATION PAGES"
//
// It covers the signed-in student's name in Banner's header, trims each set of three to the same
// height so the page doesn't jump when you flip between them, and saves them as WebP in
// public/extension/. The source folder also holds saved copies of the registration pages, which
// have personal details in them. This script never reads those: only the six .jpg files below.
import { mkdir } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

const sourceFolder = process.argv[2];
if (!sourceFolder) {
  console.error('Say where the screenshots are:  node scripts/prepare-screenshots.mjs "<folder>"');
  process.exit(1);
}

const outputFolder = path.resolve(import.meta.dirname, "../public/extension");

// Banner's header shows who is signed in at its right end. This much of it gets painted over.
// Both are in pixels and fit the six screenshots below. New screenshots at another size or zoom
// need them measured again: look at the images this makes to be sure the name is covered.
const NAME_WIDTH = 165;
const HEADER_HEIGHT = 48;

// The two sets of three. "file" is the screenshot's exact name, odd spaces and dots included.
const SETS = [
  [
    {
      file: "Schedule Planner Without RowdySearch.jpg",
      output: "planner-without.webp",
      coversName: false,
    },
    {
      file: "Schedule planner with RowdySearch. .jpg",
      output: "planner-with.webp",
      coversName: false,
    },
    {
      file: "Schedule planner with RowdySearch tab open .jpg",
      output: "planner-open.webp",
      coversName: false,
    },
  ],
  [
    {
      file: "Registration Page without RowdySearch.jpg",
      output: "banner-without.webp",
      coversName: true,
    },
    {
      file: "Registration Page with RowdySearch.jpg",
      output: "banner-with.webp",
      coversName: true,
    },
    {
      file: "Registration Page with RowdySearch tab open.jpg",
      output: "banner-open.webp",
      coversName: false, // the open sidebar already covers the name in this one
    },
  ],
];

// The header's own color, read from one pixel in the middle of the header, where it is blank.
async function headerColorOf(screenshot, width) {
  const pixel = await sharp(screenshot)
    .extract({
      left: Math.round(width / 2),
      top: Math.round(HEADER_HEIGHT / 2),
      width: 1,
      height: 1,
    })
    .raw() // the pixel as three numbers: red, green, blue
    .toBuffer({ resolveWithObject: true });
  return { r: pixel.data[0], g: pixel.data[1], b: pixel.data[2] };
}

// A plain rectangle of one color (3 channels: red, green, blue), the size of the name. It's made
// as a PNG image because an image is what composite() pastes on.
async function nameCover(color) {
  const rectangle = { width: NAME_WIDTH, height: HEADER_HEIGHT, channels: 3, background: color };
  return sharp({ create: rectangle }).png().toBuffer();
}

await mkdir(outputFolder, { recursive: true });

for (const shots of SETS) {
  // The smallest width and height of the three, so that all three can be trimmed to it.
  const sizes = await Promise.all(
    shots.map((shot) => sharp(path.join(sourceFolder, shot.file)).metadata()),
  );
  const width = Math.min(...sizes.map((size) => size.width));
  const height = Math.min(...sizes.map((size) => size.height));

  for (const shot of shots) {
    const screenshot = path.join(sourceFolder, shot.file);
    let image = sharp(screenshot).extract({ left: 0, top: 0, width, height });

    if (shot.coversName) {
      const cover = await nameCover(await headerColorOf(screenshot, width));
      image = image.composite([{ input: cover, left: width - NAME_WIDTH, top: 0 }]);
    }

    // Quality is out of 100. 80 is sharp's own default for WebP.
    await image.webp({ quality: 80 }).toFile(path.join(outputFolder, shot.output));
    console.log(`${shot.output}  ${width}×${height}`);
  }
}
