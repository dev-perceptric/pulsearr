import intl from 'react-intl-universal';

// PulseARR change: PulseARR links. "Source code" points to the public repo, as AGPL-3.0 asks for a hosted copy.
export const getFooterLinks = (): Array<{ title: string; link: string }> => [
  {
    title: intl.get('support'),
    link: 'mailto:hello@pulsearr.com',
  },
  {
    title: 'Source code',
    link: 'https://github.com/dev-perceptric/pulsearr',
  },
  {
    title: 'PulseARR',
    link: 'https://pulsearr.com',
  },
];
