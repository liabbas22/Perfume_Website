export const overlayEase = [0.65, 0, 0.35, 1];

export const overlayMotion = {
  backdrop: {
    duration: 0.5,
    ease: "easeOut",
  },
  close: {
    duration: 0.68,
    ease: overlayEase,
  },
  open: {
    duration: 0.78,
    ease: overlayEase,
  },
};

const createDrawerVariants = (closedX) => ({
  closed: {
    opacity: 0.9,
    transition: overlayMotion.close,
    x: closedX,
  },
  open: {
    opacity: 1,
    transition: overlayMotion.open,
    x: 0,
  },
});

export const leftDrawerVariants = createDrawerVariants("-100%");
export const rightDrawerVariants = createDrawerVariants("100%");

