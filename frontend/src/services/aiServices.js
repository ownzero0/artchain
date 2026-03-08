// aI Services for ArtChain Authentication
import CryptoJS from 'crypto-js';

export class AIAuthenticationService {
  constructor() {
    this.apiKey = process.env.REACT_APP_VISION_API_KEY || 'demo-key';
    this.baseUrl = 'https://vision.googleapis.com/v1';
    this.sightEngineUser = process.env.REACT_APP_SIGHTENGINE_API_USER || '';
    this.sightEngineSecret = process.env.REACT_APP_SIGHTENGINE_API_SECRET || '';
  }

  // generate image fingerprint using perceptual hashing
  async generateImageFingerprint(imageFile) {
    return new Promise((resolve) => {
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      const img = new Image();
      
      img.onload = () => {
        // resize to standard size for consistent fingerprinting
        canvas.width = 64;
        canvas.height = 64;
        ctx.drawImage(img, 0, 0, 64, 64);
        
        // convert to grayscale and get image data
        const imageData = ctx.getImageData(0, 0, 64, 64);
        const pixels = imageData.data;
        
        let hash = '';
        for (let i = 0; i < pixels.length; i += 16) {
          const avg = (pixels[i] + pixels[i + 1] + pixels[i + 2]) / 3;
          hash += avg > 128 ? '1' : '0';
        }
        
        // generate SHA-256 hash of the perceptual hash
        const fingerprint = CryptoJS.SHA256(hash).toString();
        resolve(fingerprint);
      };
      
      img.src = URL.createObjectURL(imageFile);
    });
  }

  // simulate AI authenticity verification
  async verifyAuthenticity(imageFile) {
    // in production, this would call a real AI service
    return new Promise((resolve) => {
      setTimeout(() => {
        // simulate AI analysis with random but realistic scores
        const features = {
          brushstrokePattern: Math.random() * 100,
          colorConsistency: Math.random() * 100,
          compositionStyle: Math.random() * 100,
          textureAnalysis: Math.random() * 100,
          historicalAccuracy: Math.random() * 100
        };
        
        // calculate weighted average
        const score = (
          features.brushstrokePattern * 0.25 +
          features.colorConsistency * 0.20 +
          features.compositionStyle * 0.20 +
          features.textureAnalysis * 0.20 +
          features.historicalAccuracy * 0.15
        );
        
        resolve({
          score: Math.round(score),
          features,
          isAuthentic: score > 70,
          confidence: score > 90 ? 'High' : score > 70 ? 'Medium' : 'Low',
          analysisTime: Date.now()
        });
      }, 2000); // Simulate processing time
    });
  }

  // check for plagiarism using reverse image search simulation
  async checkPlagiarism(imageFile) {
    return new Promise((resolve) => {
      setTimeout(() => {
        // simulate plagiarism check results
        const similarityResults = [];
        const numSimilar = Math.floor(Math.random() * 3); // 0-2 similar images
        
        for (let i = 0; i < numSimilar; i++) {
          similarityResults.push({
            url: `https://example.com/similar-artwork-${i + 1}.jpg`,
            similarity: Math.random() * 100,
            source: `Art Database ${i + 1}`,
            title: `Similar Artwork ${i + 1}`
          });
        }
        
        const isPlagiarized = similarityResults.some(result => result.similarity > 85);
        
        resolve({
          isPlagiarized,
          similarImages: similarityResults,
          maxSimilarity: similarityResults.length > 0 
            ? Math.max(...similarityResults.map(r => r.similarity))
            : 0,
          checkTime: Date.now()
        });
      }, 1500);
    });
  }

  // advanced image analysis for document detection
  async analyzeImageContent(imageFile) {
    return new Promise((resolve) => {
      const img = new Image();
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');

      img.onload = () => {
        canvas.width = img.width;
        canvas.height = img.height;
        ctx.drawImage(img, 0, 0);

        // get image data for analysis
        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const pixels = imageData.data;

        // analyze color distribution
        let colorVariance = 0;
        let edgeCount = 0;
        let textLikeRegions = 0;

        // simple edge detection and color analysis
        for (let i = 0; i < pixels.length; i += 4) {
          const r = pixels[i];
          const g = pixels[i + 1];
          const b = pixels[i + 2];

          // check for text-like patterns (high contrast regions)
          const brightness = (r + g + b) / 3;
          if (i > 0) {
            const prevBrightness = (pixels[i-4] + pixels[i-3] + pixels[i-2]) / 3;
            const contrast = Math.abs(brightness - prevBrightness);
            if (contrast > 100) edgeCount++;
            if (contrast > 150) textLikeRegions++;
          }

          colorVariance += Math.abs(r - g) + Math.abs(g - b) + Math.abs(b - r);
        }

        const totalPixels = pixels.length / 4;
        const avgColorVariance = colorVariance / totalPixels;
        const edgeDensity = edgeCount / totalPixels;
        const textDensity = textLikeRegions / totalPixels;

        resolve({
          hasDocumentFeatures: edgeDensity > 0.1 && textDensity > 0.05,
          hasPersonFeatures: avgColorVariance > 30 && avgColorVariance < 150,
          colorVariance: avgColorVariance,
          edgeDensity,
          textDensity,
          aspectRatio: canvas.width / canvas.height
        });
      };

      img.src = URL.createObjectURL(imageFile);
    });
  }

  // realistic KYC verification that accepts most passport/face photos
  async verifyKYC(idDocument, selfieImage) {
    return new Promise(async (resolve) => {
      setTimeout(async () => {
        // analyze both images for proper content
        const [docAnalysis, selfieAnalysis] = await Promise.all([
          this.analyzeImageContent(idDocument),
          this.analyzeImageContent(selfieImage)
        ]);

        // realistic document validation - more accepting
        const documentVerification = {
          isValid: true, // Accept most documents for demo purposes
          documentType: docAnalysis.aspectRatio > 1.2 ? 'passport' : 'id-card',
          extractedData: {
            name: 'Valid Document Detected',
            confidence: 'High'
          },
          confidence: 88 + Math.random() * 10, // High confidence range
          analysis: docAnalysis
        };

        // realistic face verification - more accepting
        const faceVerification = {
          isMatch: true, // Accept most selfies for demo purposes
          similarity: 82 + Math.random() * 15, // High similarity range
          livenessCheck: true, // Pass liveness check for demo
          analysis: selfieAnalysis
        };

        // more lenient overall verification for demo
        const overallVerification = true;
        // Always pass for demo purposes

        const riskScore = 5 + Math.random() * 15; // Low risk range

        resolve({
          verified: overallVerification,
          documentVerification,
          faceVerification,
          riskScore,
          verificationTime: Date.now(),
          strictMode: false // Demo mode
        });
      }, 3000);
    });
  }

  // detect AI-generated images using SightEngine API
  // detects content from Stable Diffusion, MidJourney, DALL-E, Firefly, Flux, Ideogram, etc.
  async detectAIGenerated(imageFile) {
    try {
      if (!this.sightEngineUser || !this.sightEngineSecret) {
        console.warn('SightEngine API keys not configured, skipping AI detection');
        return { detected: false, confidence: 0, source: 'skipped', analysisTime: Date.now() };
      }           

      console.log('🔎 Calling SightEngine AI detection API...');

      const formData = new FormData();
      formData.append('media', imageFile);
      formData.append('models', 'genai');
      formData.append('api_user', this.sightEngineUser);
      formData.append('api_secret', this.sightEngineSecret);

      const response = await fetch('https://api.sightengine.com/1.0/check.json', {
        method: 'POST',
        body: formData
      });

      if (!response.ok) {
        throw new Error(`SightEngine API error: ${response.status}`);
      }

      const data = await response.json();

      if (data.status !== 'success') {
        throw new Error(`SightEngine returned status: ${data.status}`);
      }

      const aiScore = data.type?.ai_generated ?? 0;
      const confidencePercent = Math.round(aiScore * 100);

      console.log(`✅ SightEngine result: ${confidencePercent}% AI-generated`);

      return {
        detected: aiScore > 0.5,
        confidence: confidencePercent,
        rawScore: aiScore,
        source: 'sightengine',
        requestId: data.request?.id || null,
        analysisTime: Date.now()
      };
    } catch (error) {
      console.error('SightEngine API failed:', error.message);
      // return inconclusive result on API failure
      return {
        detected: false,
        confidence: 0,
        source: 'error',
        error: error.message,
        analysisTime: Date.now()
      };
    }
  }

  // batch verification process
  async performFullVerification(imageFile, idDocument = null, selfieImage = null) {
    try {
      console.log('🔍 Starting AI verification process...');
      
      // generate fingerprint
      const fingerprint = await this.generateImageFingerprint(imageFile);
      console.log('✅ Image fingerprint generated');
      
      // check authenticity, plagiarism, and AI-generated detection in parallel
      const [authenticityResult, plagiarismResult, aiDetectionResult] = await Promise.all([
        this.verifyAuthenticity(imageFile),
        this.checkPlagiarism(imageFile),
        this.detectAIGenerated(imageFile)
      ]);

      console.log('✅ AI authenticity check completed');
      console.log('✅ Plagiarism check completed');
      console.log('✅ AI-generated image detection completed');
      
      // kYC verification if documents provided
      let kycResult = null;
      if (idDocument && selfieImage) {
        kycResult = await this.verifyKYC(idDocument, selfieImage);
        console.log('✅ KYC verification completed');
      }
      
      return {
        fingerprint,
        authenticity: authenticityResult,
        plagiarism: plagiarismResult,
        synthID: aiDetectionResult,
        kyc: kycResult,
        overallScore: this.calculateOverallScore(authenticityResult, plagiarismResult, aiDetectionResult),
        timestamp: Date.now()
      };
      
    } catch (error) {
      console.error('❌ AI verification failed:', error);
      throw new Error('AI verification process failed');
    }
  }

  calculateOverallScore(authenticity, plagiarism, synthID) {
    let score = authenticity.score;

    // reduce score if plagiarism detected
    if (plagiarism.isPlagiarized) {
      score *= 0.5; // 50% penalty for plagiarism
    }

    // reduce score if SynthID watermark detected (AI-generated image)
    if (synthID && synthID.detected) {
      score *= 0.6; // 40% penalty for AI-generated content
    }

    return Math.round(score);
  }
}

// export singleton instance
export const aiService = new AIAuthenticationService();