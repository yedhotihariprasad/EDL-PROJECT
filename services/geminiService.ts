import type { ComparisonResult } from "../types";

const COMPARISON_WIDTH = 256;
const COMPARISON_HEIGHT = 256;

/**
 * Loads a File object into an HTMLImageElement.
 */
const loadImage = (file: File): Promise<HTMLImageElement> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = reject;
      img.src = e.target?.result as string;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
};

/**
 * Compares two images locally using a canvas for pixel-by-pixel analysis.
 * It returns a similarity score and a visual "difference map".
 */
export const compareImages = async (image1: File, image2: File): Promise<ComparisonResult> => {
  const [img1, img2] = await Promise.all([loadImage(image1), loadImage(image2)]);

  const canvas1 = document.createElement('canvas');
  const canvas2 = document.createElement('canvas');
  const diffCanvas = document.createElement('canvas');
  
  canvas1.width = canvas2.width = diffCanvas.width = COMPARISON_WIDTH;
  canvas1.height = canvas2.height = diffCanvas.height = COMPARISON_HEIGHT;

  const ctx1 = canvas1.getContext('2d', { willReadFrequently: true });
  const ctx2 = canvas2.getContext('2d', { willReadFrequently: true });
  const diffCtx = diffCanvas.getContext('2d');

  if (!ctx1 || !ctx2 || !diffCtx) {
    throw new Error("Could not create canvas contexts for comparison.");
  }

  // Draw images scaled onto the canvases
  ctx1.drawImage(img1, 0, 0, COMPARISON_WIDTH, COMPARISON_HEIGHT);
  ctx2.drawImage(img2, 0, 0, COMPARISON_WIDTH, COMPARISON_HEIGHT);

  const imgData1 = ctx1.getImageData(0, 0, COMPARISON_WIDTH, COMPARISON_HEIGHT);
  const imgData2 = ctx2.getImageData(0, 0, COMPARISON_WIDTH, COMPARISON_HEIGHT);
  const diffData = diffCtx.createImageData(COMPARISON_WIDTH, COMPARISON_HEIGHT);

  let totalDifference = 0;
  const numPixels = imgData1.data.length;

  for (let i = 0; i < numPixels; i += 4) {
    const r1 = imgData1.data[i];
    const g1 = imgData1.data[i + 1];
    const b1 = imgData1.data[i + 2];
    
    const r2 = imgData2.data[i];
    const g2 = imgData2.data[i + 1];
    const b2 = imgData2.data[i + 2];

    const diffR = Math.abs(r1 - r2);
    const diffG = Math.abs(g1 - g2);
    const diffB = Math.abs(b1 - b2);
    
    // Sum of differences for this pixel
    const pixelDifference = diffR + diffG + diffB;
    totalDifference += pixelDifference;

    // Set the difference map pixel (grayscale)
    const diffValue = pixelDifference / 3; // Average difference
    diffData.data[i] = diffValue;
    diffData.data[i + 1] = diffValue;
    diffData.data[i + 2] = diffValue;
    diffData.data[i + 3] = 255; // Alpha
  }

  const maxDifference = COMPARISON_WIDTH * COMPARISON_HEIGHT * 255 * 3;
  const similarity = (1 - (totalDifference / maxDifference)) * 100;
  const score = Math.round(similarity);

  diffCtx.putImageData(diffData, 0, 0);
  const heatmap = diffCanvas.toDataURL();

  const analysis = `The images are ${score}% similar based on a direct pixel-by-pixel comparison. The difference map highlights differing areas in grayscale.`;

  return { score, analysis, heatmap };
};
