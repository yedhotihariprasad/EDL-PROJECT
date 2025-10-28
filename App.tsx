import React, { useState, useCallback } from 'react';
import { ImageUploader } from './components/ImageUploader';
import { Spinner } from './components/Spinner';
import { compareImages } from './services/geminiService';
import { ComparisonResult } from './types';

const App: React.FC = () => {
  const [image1, setImage1] = useState<File | null>(null);
  const [image2, setImage2] = useState<File | null>(null);
  const [image1Preview, setImage1Preview] = useState<string | null>(null);
  const [image2Preview, setImage2Preview] = useState<string | null>(null);
  const [result, setResult] = useState<ComparisonResult | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const handleImageUpload = (
    file: File,
    setImage: React.Dispatch<React.SetStateAction<File | null>>,
    setPreview: React.Dispatch<React.SetStateAction<string | null>>
  ) => {
    setImage(file);
    const reader = new FileReader();
    reader.onloadend = () => {
      setPreview(reader.result as string);
    };
    reader.readAsDataURL(file);
    setResult(null); 
    setError(null);
  };

  const handleCompare = useCallback(async () => {
    if (!image1 || !image2) {
      setError("Please upload two images to compare.");
      return;
    }

    setIsLoading(true);
    setError(null);
    setResult(null);

    try {
      // Use a timeout to allow the UI to update to the loading state
      // before the potentially blocking canvas work begins.
      await new Promise(resolve => setTimeout(resolve, 50)); 
      const comparisonResult = await compareImages(image1, image2);
      setResult(comparisonResult);
    } catch (err) {
      console.error(err);
      const message = err instanceof Error ? err.message : "An unexpected error occurred.";
      setError(message);
    } finally {
      setIsLoading(false);
    }
  }, [image1, image2]);

  return (
    <div className="min-h-screen bg-gray-900 text-gray-100 font-sans">
      <main className="container mx-auto p-4 md:p-8">
        <header className="text-center mb-8">
          <h1 className="text-4xl md:text-5xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500">
            Image Similarity Analyzer
          </h1>
          <p className="mt-2 text-lg text-gray-400">
            Upload two images to compare them directly in your browser.
          </p>
        </header>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-8">
          <ImageUploader
            id="image1-uploader"
            label="Upload First Image"
            onImageUpload={(file) => handleImageUpload(file, setImage1, setImage1Preview)}
            previewUrl={image1Preview}
          />
          <ImageUploader
            id="image2-uploader"
            label="Upload Second Image"
            onImageUpload={(file) => handleImageUpload(file, setImage2, setImage2Preview)}
            previewUrl={image2Preview}
          />
        </div>
        
        <div className="text-center mb-8">
          <button
            onClick={handleCompare}
            disabled={!image1 || !image2 || isLoading}
            className="inline-flex items-center justify-center px-8 py-4 font-semibold text-white bg-indigo-600 rounded-lg shadow-lg hover:bg-indigo-700 disabled:bg-indigo-400 disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 transition-all duration-300 ease-in-out transform hover:scale-105"
          >
            {isLoading && <Spinner />}
            {isLoading ? 'Analyzing...' : 'Compare Images'}
          </button>
        </div>

        {error && (
          <div className="text-center p-4 mb-4 text-sm text-red-700 bg-red-100 rounded-lg dark:bg-red-200 dark:text-red-800" role="alert">
            <span className="font-medium">Error:</span> {error}
          </div>
        )}

        {result && (
          <div className="bg-gray-800 p-8 rounded-2xl shadow-2xl animate-fade-in">
            <h2 className="text-3xl font-bold text-center mb-8">Analysis Results</h2>
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
              <div className="lg:col-span-1 flex flex-col items-center text-center">
                <h3 className="text-xl font-semibold mb-4">Similarity Score</h3>
                <div className="relative w-40 h-40">
                   <svg className="w-full h-full" viewBox="0 0 36 36">
                    <path className="text-gray-700"
                      d="M18 2.0845
                        a 15.9155 15.9155 0 0 1 0 31.831
                        a 15.9155 15.9155 0 0 1 0 -31.831"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="3"
                    />
                    <path className="text-indigo-500"
                      d="M18 2.0845
                        a 15.9155 15.9155 0 0 1 0 31.831
                        a 15.9155 15.9155 0 0 1 0 -31.831"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="3"
                      strokeDasharray={`${result.score}, 100`}
                      strokeDashoffset="0"
                    />
                  </svg>
                  <div className="absolute inset-0 flex items-center justify-center">
                    <span className="text-4xl font-bold text-indigo-400">{result.score}%</span>
                  </div>
                </div>
                 <p className="mt-6 text-gray-400">{result.analysis}</p>
              </div>
              <div className="lg:col-span-2">
                <h3 className="text-xl font-semibold mb-4 text-center">Visual Comparison</h3>
                 <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    {image1Preview && <img src={image1Preview} alt="First input" className="w-full h-auto object-contain rounded-lg shadow-md" />}
                    {result.heatmap && <img src={result.heatmap} alt="Difference map" className="w-full h-auto object-contain rounded-lg shadow-md bg-white" />}
                    {image2Preview && <img src={image2Preview} alt="Second input" className="w-full h-auto object-contain rounded-lg shadow-md" />}
                 </div>
                 <p className="text-sm text-center mt-2 text-gray-400">Originals vs. Difference Map (Brighter areas indicate greater difference)</p>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};

export default App;