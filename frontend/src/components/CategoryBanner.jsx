import React from 'react';
import Slider from "react-slick"; // Import Slider

// Import slick-carousel CSS
import "slick-carousel/slick/slick.css";
import "slick-carousel/slick/slick-theme.css";

// Assuming you might have specific styles
// import './CategoryBanner.css'; 

const categories = [
  { name: 'Frutas e Legumes', image: '/images/frutas.png' },
  { name: 'Comidas e Doces', image: '/images/comidas.png' },
  { name: 'Laticínios', image: '/images/laticinios.png' },
  { name: 'Artesanato', image: '/images/artesanato.png' },
  { name: 'Carnes e Ovos', image: '/images/carnes.png' },
  { name: 'Farinhas e Temperos', image: '/images/farinhas.png' },
  // Add more categories if needed
];

function CategoryBanner({ onCategorySelect }) {

  // Carousel Settings
  const settings = {
    dots: false,          // Hide navigation dots
    infinite: false,        // Don't loop infinitely
    speed: 500,           // Animation speed
    slidesToShow: 6,      // Default items visible (large screens)
    slidesToScroll: 2,    // How many to scroll at once
    arrows: true,         // Show navigation arrows on desktop
    responsive: [
      {
        breakpoint: 1200, // Large tablets/small laptops
        settings: {
          slidesToShow: 5,
          slidesToScroll: 2,
        }
      },
      {
        breakpoint: 992, // Tablets
        settings: {
          slidesToShow: 4,
          slidesToScroll: 2,
          arrows: false, // Hide arrows on smaller screens
        }
      },
      {
        breakpoint: 768, // Large phones
        settings: {
          slidesToShow: 3,
          slidesToScroll: 1,
          arrows: false,
        }
      },
       {
        breakpoint: 576, // Small phones
        settings: {
          slidesToShow: 2,
          slidesToScroll: 1,
          arrows: false,
        }
      }
    ]
  };

  return (
    // Main banner container
    <div className="category-banner-container main-content"> {/* Added main-content for consistent width */}
      {/* Use the Slider component */}
      <Slider {...settings}>
        {categories.map((category) => (
          // Each slide item needs padding for spacing
          <div key={category.name} className="category-slide-item"> 
            <div 
              className="category-item" // Your existing class for the card itself
              onClick={() => onCategorySelect(category.name)}
              style={{ cursor: 'pointer' }} 
              title={category.name} // Add title for accessibility
            >
              <img src={category.image} alt={category.name} className="category-image" />
              {/* Optional: Add text overlay if image doesn't contain text */}
              {/* <span className="category-name">{category.name}</span> */}
            </div>
          </div>
        ))}
      </Slider>
    </div>
  );
}

export default CategoryBanner;