export type AnimationName =
  | 'fadeIn'
  | 'slideInUp'
  | 'slideInRight'
  | 'slideInLeft'
  | 'scaleIn';

export const animationClassNames: Record<AnimationName, string> = {
  fadeIn: 'mh-fade-in',
  slideInUp: 'mh-slide-in-up',
  slideInRight: 'mh-slide-in-right',
  slideInLeft: 'mh-slide-in-left',
  scaleIn: 'mh-scale-in',
};

export const animationsCss = `
@keyframes mh-fade-in {
  from { opacity: 0; }
  to { opacity: 1; }
}

@keyframes mh-slide-in-up {
  from { opacity: 0; transform: translateY(20px); }
  to { opacity: 1; transform: translateY(0); }
}

@keyframes mh-slide-in-right {
  from { opacity: 0; transform: translateX(20px); }
  to { opacity: 1; transform: translateX(0); }
}

@keyframes mh-slide-in-left {
  from { opacity: 0; transform: translateX(-20px); }
  to { opacity: 1; transform: translateX(0); }
}

@keyframes mh-scale-in {
  from { opacity: 0; transform: scale(0.95); }
  to { opacity: 1; transform: scale(1); }
}

@keyframes mh-pulse {
  0% { transform: scale(1); }
  50% { transform: scale(1.05); }
  100% { transform: scale(1); }
}

.mh-fade-in {
  animation: mh-fade-in 0.3s ease-out both;
}

.mh-slide-in-up {
  animation: mh-slide-in-up 0.4s ease-out both;
}

.mh-slide-in-right {
  animation: mh-slide-in-right 0.4s ease-out both;
}

.mh-slide-in-left {
  animation: mh-slide-in-left 0.4s ease-out both;
}

.mh-scale-in {
  animation: mh-scale-in 0.3s ease-out both;
}

.mh-pulse {
  animation: mh-pulse 1.5s ease-in-out;
}
`;
