import { Box } from '@mui/material';
import type { BoxProps } from '@mui/material';
import { animationClassNames } from '../styles/animations';
import type { AnimationName } from '../styles/animations';

interface AnimatedBoxProps extends BoxProps {
  animation?: AnimationName;
  delay?: number;
}

const AnimatedBox = ({
  animation = 'fadeIn',
  delay = 0,
  sx,
  className,
  children,
  ...rest
}: AnimatedBoxProps) => {
  return (
    <Box
      className={[animationClassNames[animation], className].filter(Boolean).join(' ')}
      sx={{ ...sx, animationDelay: `${delay}s` }}
      {...rest}
    >
      {children}
    </Box>
  );
};

export default AnimatedBox;
