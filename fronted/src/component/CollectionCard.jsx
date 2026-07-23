import React from 'react';

const CollectionCard = ({ image, title, link = "#" }) => {
  return (
    <a
      href={link}
      className="group block w-full rounded-2xl border border-gray-200 bg-white no-underline shadow-sm transition-[border-color,box-shadow] duration-500 ease-out hover:border-gray-300 hover:shadow-md"
    >
      <div className="isolate h-44 w-full overflow-hidden rounded-xl bg-gray-100 [transform:translateZ(0)] sm:h-44 md:h-40">
        <img
          src={image}
          alt={title}
          className="h-full w-full scale-100 transform-gpu object-cover will-change-transform [backface-visibility:hidden] transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.04]"
        />
      </div>
      <div className="pt-4 pb-2 text-center">
        <span className="relative inline-block text-gray-900 group-hover:text-orange-500 font-bold text-base sm:text-lg transition-colors duration-500 after:content-[''] after:absolute after:w-full after:scale-x-0 after:h-[2px] after:bottom-0 after:left-0 after:bg-orange-500 after:origin-bottom-right group-hover:after:scale-x-100 group-hover:after:origin-bottom-left after:transition-transform after:duration-500">
          {title}
        </span>
      </div>
    </a>
  );
};

export default CollectionCard;
