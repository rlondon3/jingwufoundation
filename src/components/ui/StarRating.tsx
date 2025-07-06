import React, { useState } from 'react';
import { Star } from 'lucide-react';

interface StarRatingProps {
  rating: number;
  onRatingChange?: (rating: number) => void;
  interactive?: boolean;
  size?: 'sm' | 'md' | 'lg';
  showValue?: boolean;
}

const StarRating: React.FC<StarRatingProps> = ({
  rating,
  onRatingChange,
  interactive = false,
  size = 'md',
  showValue = true
}) => {
  const [hoveredStar, setHoveredStar] = useState<number | null>(null);

  const sizeClasses = {
    sm: 'w-4 h-4',
    md: 'w-5 h-5',
    lg: 'w-6 h-6'
  };

  const handleStarClick = (starValue: number) => {
    if (interactive && onRatingChange) {
      onRatingChange(starValue);
    }
  };

  const handleStarHover = (starValue: number) => {
    if (interactive) {
      setHoveredStar(starValue);
    }
  };

  const handleMouseLeave = () => {
    if (interactive) {
      setHoveredStar(null);
    }
  };

  const getStarFill = (starIndex: number) => {
    const currentRating = hoveredStar !== null ? hoveredStar : rating;
    
    if (starIndex <= currentRating) {
      return 'text-yellow-400 fill-current';
    } else if (starIndex - 0.5 <= currentRating) {
      // For half stars (if needed in future)
      return 'text-yellow-400 fill-current opacity-50';
    } else {
      return 'text-gray-300';
    }
  };

  return (
    <div className="flex items-center gap-1">
      <div 
        className="flex items-center gap-1"
        onMouseLeave={handleMouseLeave}
      >
        {[1, 2, 3, 4, 5].map((starValue) => (
          <Star
            key={starValue}
            className={`${sizeClasses[size]} ${getStarFill(starValue)} ${
              interactive ? 'cursor-pointer hover:scale-110 transition-transform' : ''
            }`}
            onClick={() => handleStarClick(starValue)}
            onMouseEnter={() => handleStarHover(starValue)}
          />
        ))}
      </div>
      {showValue && (
        <span className="text-sm font-medium ml-1">
          {rating > 0 ? Number(rating).toFixed(1) : 'No rating'}
        </span>
      )}
    </div>
  );
};

export default StarRating;