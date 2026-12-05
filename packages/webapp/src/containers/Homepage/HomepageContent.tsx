import React from 'react';
import { AccountsPayableSection } from './AccountsPayableSection';
import { AccountsReceivableSection } from './AccountsReceivableSection';
import { FinancialAccountingSection } from './FinancialAccountingSection';
import { ProductsServicesSection } from './ProductsServicesSection';
// PulseARR change: B7 the latest "what changed" note.
import { HomepageNote } from '@/containers/PulseAnalyst/HomepageNote';
// PulseARR change: SaaS metrics, cash, burn and runway at the top.
import { HomepageMetrics } from '@/containers/PulseMetrics/HomepageMetrics';
import '@/style/pages/HomePage/HomePage.scss';

export function HomepageContent() {
  return (
    <>
      <HomepageMetrics />
      <HomepageNote />
      <div className="financial-reports">
        <AccountsReceivableSection />
        <AccountsPayableSection />
        <FinancialAccountingSection />
        <ProductsServicesSection />
      </div>
    </>
  );
}
