import records from '../data/reviews.json';
import type { PortfolioImage } from './portfolio';

export const reviewsPath = '/otzyvy.html';

export interface Review {
  id: string;
  publishedAt: string | null;
  text: string;
  platform: string;
  originalUrl?: string;
  relatedBuild?: string;
  copyUrl?: string;
  profileUrl?: string;
  sourceNote?: string;
  excerpt?: boolean;
  rating?: number;
  photos: { image: PortfolioImage; small: PortfolioImage }[];
}

export const reviews: Review[] = [...records].sort((a, b) =>
  (Date.parse(b.publishedAt ?? '') || 0) - (Date.parse(a.publishedAt ?? '') || 0),
);

export const homeReviews = reviews.filter(review => review.publishedAt && review.originalUrl).slice(0, 10);
