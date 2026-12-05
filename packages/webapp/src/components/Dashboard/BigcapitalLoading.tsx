import classNames from 'classnames';
import React from 'react';
import { PulseArrLogo } from '@/components/Icons/PulseArrLogo';
import { useIsDarkMode } from '@/hooks/useDarkMode';

import '@/style/components/BigcapitalLoading.scss';

interface BigcapitalLoadingProps {
  className?: string;
}

/**
 * PulseARR logo loading.
 */
export default function BigcapitalLoading({
  className,
}: BigcapitalLoadingProps) {
  const isDarkmode = useIsDarkMode();

  return (
    <div className={classNames('bigcapital-loading', className)}>
      <div className="center">
        <PulseArrLogo onDark={isDarkmode} height={37} />
      </div>
    </div>
  );
}
