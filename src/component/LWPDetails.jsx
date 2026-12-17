import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import LWP from "../wwimages/LWP.webp";
import { useCart } from "../context/CartContext";
import { API_BASE_URL } from "../services/api"; 
import {
  FaHeart,
  FaFire,
  FaBrain,
  FaLeaf,
  FaSeedling,
  FaShieldAlt,
  FaShoppingCart,
  FaBolt,
  FaCookie,
  FaIceCream,
  FaTimes,
} from "react-icons/fa";
import { useNavigate } from "react-router-dom";

const LWPDetails = ({ onClose }) => {
    const [isImageZoomed, setIsImageZoomed] = useState(false);
 const [product, setProduct] = useState({
    id: 7,
    name: "LWP Cashews", 
    image: LWP,
    category: "Pieces",
    description: "Lightly Broken, Fully Flavorful - Same great taste in convenient pieces",
    sizes: [],
    stock: 85,
    rating: 4.2,
  });

  const [quantity, setQuantity] = useState(1);
  const [selectedSizeId, setSelectedSizeId] = useState("");
  const [activeTab, setActiveTab] = useState("features");
  const { addToCart } = useCart();
    const navigate = useNavigate();

 const selectedSize =
    product.sizes.find((size) => size.id === selectedSizeId) ||
    product.sizes[0] ||
    { id: "", label: "", price: 0 };

useEffect(() => {
    const fetchProduct = async () => {
      try {
        const response = await fetch(`${API_BASE_URL}/export-premium-cashews`);
        const data = await response.json();
        if (data.success && Array.isArray(data.data)) {
          const found = data.data.find(p => p.name === product.name);
          if (found) {
            setProduct(prev => ({
              ...prev,
              sizes: found.sizes.map((s) => ({
                id: s.id,
                label: s.size,
                price: s.price,
              })),
            }));
          }
        }
      } catch (err) {
        console.error("Failed to fetch LWP product:", err);
      }
    };
    fetchProduct();
  }, []);


  useEffect(() => {
    if (product?.sizes?.length > 0 && !selectedSizeId) {
      setSelectedSizeId(product.sizes[0].id);
    }
  }, [product, selectedSizeId]);

 const handleAddToCart = () => {
    if (!selectedSize || !selectedSize.id) {
      alert("Please select a size before adding to cart");
      return;
    }
    const cartItem = {
      id: selectedSize.id,
      name: `${product.name} - ${selectedSize.label}`,
      image: product.image,
      price: Number(selectedSize.price),
      size: selectedSize.label,
      quantity: quantity,
    };
    addToCart(cartItem);
    const notification = document.getElementById("cart-notification");
    if (notification) {
      notification.classList.remove("hidden");
      setTimeout(() => notification.classList.add("hidden"), 2000);
    }
  };


const handleBuyNow = () => {
    onClose();
    navigate("/productdetails", {
  state: {
    product: {
      id: selectedSize.id,
      name: product.name,
      description: product.description,
      image: product.image,
      image_url: product.image,
      category: product.category,
      stock: product.stock,
      sizes: product.sizes.map((s) => ({
        size: s.label,
        price: s.price,
      })),
    },
  },
});
  };

  const tabContent = {
    features: (
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.3 }}
        className="grid grid-cols-1 sm:grid-cols-2 gap-3"
      >
        {[
          { icon: "🧩", text: "Form: Large broken pieces (not powder)" },
          { icon: "💰", text: "Value: Most economical cashew option" },
          { icon: "👅", text: "Flavor: Same as whole cashews" },
          { icon: "🍽️", text: "Perfect for: Cooking and baking" },
          { icon: "🌿", text: "Quality: Handpicked, 100% natural" },
          { icon: "⏳", text: "Shelf Life: 6-9 months when stored properly" },
        ].map((item, index) => (
          <motion.div
            key={index}
            whileHover={{ scale: 1.02 }}
            className="bg-[#FAF9F6] p-3 rounded-lg flex items-start gap-2"
          >
            <span className="text-xl">{item.icon}</span>
            <p className="text-sm sm:text-base">{item.text}</p>
          </motion.div>
        ))}
      </motion.div>
    ),
    benefits: (
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="grid grid-cols-1 sm:grid-cols-2 gap-3"
      >
        {[
          {
            icon: <FaHeart className="text-red-500 text-xl" />,
            text: "High in healthy monounsaturated fats for heart health",
          },
          {
            icon: <FaFire className="text-orange-500 text-xl" />,
            text: "Packed with plant-based protein for muscle repair",
          },
          {
            icon: <FaSeedling className="text-green-500 text-xl" />,
            text: "Rich in minerals like magnesium, copper, and phosphorus",
          },
          {
            icon: <FaBrain className="text-blue-500 text-xl" />,
            text: "Supports brain function and energy production",
          },
          {
            icon: <FaLeaf className="text-[#2E8B57] text-xl" />,
            text: "Naturally cholesterol-free and gluten-free",
          },
          {
            icon: <FaShieldAlt className="text-purple-500 text-xl" />,
            text: "Contains antioxidants that support immune health",
          },
        ].map((item, index) => (
          <motion.div
            key={index}
            whileHover={{ scale: 1.02 }}
            className="bg-[#FAF9F6] p-3 rounded-lg flex items-start gap-2"
          >
            <span className="mt-0.5">{item.icon}</span>
            <p className="text-sm sm:text-base">{item.text}</p>
          </motion.div>
        ))}
      </motion.div>
    ),
    usage: (
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="space-y-2"
      >
        {[
          <>
            <FaCookie className="inline mr-2 text-[#C1440E]" /> Ideal for sweets
            like barfi, halwa, and laddu
          </>,
          <>
            <FaCookie className="inline mr-2 text-[#C1440E]" /> Common in bakery
            items such as cookies, brownies, and cakes
          </>,
          <>
            <FaIceCream className="inline mr-2 text-[#C1440E]" /> Perfect for
            sprinkling over salads, yogurt, or ice cream
          </>,
          "🥄 Blends smoothly into sauces, curries, and nut butters",
          "🍛 Great for making kaju katli or cashew paste for gravies",
        ].map((item, index) => (
          <motion.div
            key={index}
            whileHover={{ x: 5 }}
            className="flex items-start"
          >
            <span className="text-lg mr-2">•</span>
            <p className="text-sm sm:text-base">{item}</p>
          </motion.div>
        ))}
      </motion.div>
    ),
  };

  return (
    <motion.div
    className="fixed inset-0 bg-black bg-opacity-70 flex items-center justify-center z-[99999] p-2 sm:p-4"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
    >
      {/* Cart Notification */}
  <div
        id="cart-notification"
        className="hidden fixed top-4 right-4 bg-[#2E8B57] text-white px-4 py-2 text-sm sm:px-6 sm:py-3 sm:text-base rounded-lg shadow-lg z-[100001]"
      >
        Added to cart successfully!
      </div> 

      <motion.div
        className="bg-white rounded-xl max-w-4xl w-full max-h-[90vh] flex flex-col relative z-[100000]"
        initial={{ scale: 0.9, y: 50 }}
        animate={{ scale: 1, y: 0 }}
        transition={{ type: "spring", stiffness: 300 }}
      >
        {/* Close button */}
        <motion.button
          onClick={onClose}
         className="absolute top-3 right-3 sm:top-4 sm:right-4 bg-white text-red-500 shadow-md hover:bg-red-500 hover:text-white rounded-full w-9 h-9 sm:w-10 sm:h-10 flex items-center justify-center z-50"

          whileHover={{ scale: 1.1 }}
          whileTap={{ scale: 0.9 }}
          aria-label="Close"
        >
          <FaTimes className="w-7 h-7" />
        </motion.button>

        {/* Scrollable content */}
        <div className="px-4 sm:px-8 pt-10 sm:pt-12 pb-32 overflow-y-auto flex-1 hide-scrollbar">
          {/* Product header */}
          <div className="mb-6">
            <h1 className="text-2xl sm:text-3xl font-bold text-[#2E8B57] mb-2">
              LWP Cashews – Lightly Broken, Fully Flavorful
            </h1>
            <p className="text-gray-600 text-sm sm:text-base">
              Same great taste in convenient pieces
            </p>
          </div>

          <div className="flex flex-col lg:flex-row gap-4 sm:gap-6">
            {/* Image section */}
            <div className="lg:w-2/5">
              <div className="relative">
                <img
                  src={LWP}
                  alt="LWP Cashews"
                  className="w-full h-auto rounded-xl shadow-lg border-4 border-[#2E8B57]/20"
                  onClick={() => setIsImageZoomed(true)}
                  style={{ cursor: "zoom-in" }}
                />
              </div>

              {/* Price display */}
            <div className="mt-3 sm:mt-4 bg-[#2E8B57]/10 p-2 sm:p-3 rounded-lg">
  <div className="flex justify-between items-center">
    <span className="font-semibold text-sm sm:text-base">Price:</span>
    <span className="text-[#2E8B57] font-bold sm:text-lg">
      {selectedSize.price
        ? `₹${selectedSize.price} / ${selectedSize.label}`
        : "Loading..."}
    </span>
  </div>
</div>

              {/* Size selection */}
              <div className="mt-4 sm:mt-6">
                <h3 className="text-lg font-semibold mb-2">Select Size:</h3>
                <div className="grid grid-cols-2 sm:flex sm:flex-wrap gap-2">
                  {product.sizes.map((size) => (
                    <motion.button
                      key={size.id}
                      onClick={() => setSelectedSizeId(size.id)}
                      className={`px-2 py-1.5 sm:px-4 sm:py-2 rounded-full text-xs sm:text-sm ${
                        selectedSizeId === size.id
                          ? "bg-[#2E8B57] text-white"
                          : "bg-gray-100 text-gray-800 hover:bg-gray-200"
                      }`}
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                    >
                      <span className="whitespace-nowrap">{size.label}</span>
                     
                       <span className="hidden sm:inline"> (₹{size.price})</span>
                      
                   
                       <span className="sm:hidden">/₹{size.price}</span>
                  
                    </motion.button>
                  ))}
                </div>
              </div>

              {/* Quantity selector */}
              <div className="mt-4 sm:mt-6">
                <h3 className="text-lg font-semibold mb-2">Quantity:</h3>
                <div className="flex items-center border border-gray-300 rounded-full w-max">
                  <motion.button
                    onClick={() => setQuantity(Math.max(1, quantity - 1))}
                    className="px-3 py-1 sm:px-4 sm:py-2 text-gray-600 hover:text-[#C1440E]"
                    whileTap={{ scale: 0.9 }}
                  >
                    -
                  </motion.button>
                  <span className="px-3 py-1 sm:px-4 sm:py-2 text-gray-800 w-8 sm:w-12 text-center">
                    {quantity}
                  </span>
                  <motion.button
                    onClick={() => setQuantity(quantity + 1)}
                    className="px-3 py-1 sm:px-4 sm:py-2 text-gray-600 hover:text-[#C1440E]"
                    whileTap={{ scale: 0.9 }}
                  >
                    +
                  </motion.button>
                </div>
              </div>
            </div>

            {/* Details section */}
            <div className="lg:w-3/5">
              {/* Description Section */}
              <div className="mb-6 bg-[#FAF9F6] p-4 rounded-lg">
                <h3 className="text-xl font-semibold mb-3 text-[#2E8B57]">
                  Description:
                </h3>
                <p className="text-gray-700">
                  LWP (Large White Pieces) cashews are broken kernels that
                  retain the same rich, buttery flavor and creamy texture as
                  whole cashews. Their convenient size makes them perfect for
                  cooking, baking, and blending.
                </p>
              </div>

              {/* Tabs - with scrollbar fix */}
              <div className="flex border-b border-gray-200 mb-6 overflow-x-auto no-scrollbar">
                {[
                  { id: "features", label: "Key Features" },
                  { id: "benefits", label: "Health Benefits" },
                  { id: "usage", label: "Usage Ideas" },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={`flex-shrink-0 px-4 py-2 text-sm font-medium ${
                      activeTab === tab.id
                        ? "text-[#2E8B57] border-b-2 border-[#2E8B57]"
                        : "text-gray-500 hover:text-[#C1440E]"
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              {/* Tab content */}
              <AnimatePresence mode="wait">
                <motion.div
                  key={activeTab}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.2 }}
                  className="min-h-[200px] sm:min-h-[300px]"
                >
                  {tabContent[activeTab]}
                </motion.div>
              </AnimatePresence>
            </div>
          </div>
        </div>

        {/* Sticky bottom bar with price and buttons */}
        <div className="sticky bottom-0 bg-white border-t border-gray-200 p-3 sm:p-4 shadow-lg">
          <div className="container mx-auto flex flex-col sm:flex-row items-center justify-between gap-3">
            {/* Total price display */}
            <div className="flex-1 w-full">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-sm sm:text-base">
                  Total:
                </span>
                <div className="text-right">
              <p className="text-lg sm:text-xl font-bold text-[#2E8B57]">
  ₹{(Number(selectedSize.price) * quantity).toFixed(2)}
</p>

<p className="text-xs sm:text-sm text-gray-500">
  {quantity} × {selectedSize.label} @ ₹{selectedSize.price}
</p>
                </div>
              </div>
            </div>

            {/* Action buttons */}
            <div className="flex flex-row gap-2 w-full sm:w-auto sm:gap-3">
              <motion.button
                onClick={handleAddToCart}
                className="bg-[#2E8B57] hover:bg-[#1a6b3a] text-white py-2 px-4 sm:py-3 sm:px-6 rounded-lg font-medium shadow-md flex items-center justify-center flex-1 text-sm sm:text-base"
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
              >
                <FaShoppingCart className="mr-2" />
                Add to Cart
              </motion.button>
              <motion.button
                onClick={handleBuyNow}
                className="bg-[#C1440E] hover:bg-[#9a360b] text-white py-2 px-4 sm:py-3 sm:px-6 rounded-lg font-medium shadow-md flex items-center justify-center flex-1 text-sm sm:text-base"
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
              >
                <FaBolt className="mr-2" />
                Buy Now
              </motion.button>
            </div>
          </div>
        </div>
      </motion.div>
      {isImageZoomed && (
        <motion.div
          className="fixed inset-0 bg-black bg-opacity-90 z-[100000] flex items-center justify-center p-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={() => setIsImageZoomed(false)}
        >
          <button
            onClick={(e) => {
              e.stopPropagation();
              setIsImageZoomed(false);
            }}
            className="absolute top-4 right-4 text-white text-2xl hover:text-gray-300"
          >
            <FaTimes />
          </button>
          <div className="max-w-4xl w-full h-full flex items-center justify-center">
            <img
              src={LWP}
              alt="Zoomed Whole White W180 Cashews"
              className="max-h-full max-w-full object-contain"
              onClick={() => setIsImageZoomed(true)}
            />
          </div>
        </motion.div>
      )}
    </motion.div>
  );
};

export default LWPDetails;
