import { Box } from '@mui/material';
import type { BoxProps } from '@mui/material';
import { animationClassNames } from '../styles/animations';
import type { AnimationName } from '../styles/animations';
import { GLASS_STYLE } from '../theme';

interface AnimatedBoxProps extends BoxProps {
  animation?: AnimationName;
  delay?: number;
  glass?: boolean;
}

const AnimatedBox = ({
  animation = 'fadeIn',
  delay = 0,
  glass = false,
  sx,
  className,
  children,
  ...rest
}: AnimatedBoxProps) => {
  return (
    <Box
      className={[animationClassNames[animation], className].filter(Boolean).join(' ')}
      sx={{ ...(glass ? GLASS_STYLE : {}), ...sx, animationDelay: `${delay}s` }}
      {...rest}
    >
      {children}
    </Box>
  );
};

export default AnimatedBox;
